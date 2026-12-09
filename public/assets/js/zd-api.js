/**
 * window.ZD — the only thing the views use to talk to PHP.
 *
 *   ZD.get('/api/dashboard', { range: 'month' })      → data (the `data` field, unwrapped)
 *   ZD.post('/api/postings/12/approve')               → data
 *   ZD.money(12400)                                   → "₦12,400"
 *   ZD.queue.add(posting) / ZD.queue.flush()          → offline postings for the collector app
 *
 * Writes carry the CSRF token from GET /api/session. Failed calls throw an Error whose
 * message is the plain-English one PHP sent, so a view can show it as it is.
 *
 * A call that never reached PHP at all (the server restarting, a dead keep-alive socket,
 * no network) throws one too, with `status: 0` and a plain-English message of our own —
 * never the browser's bare "Failed to fetch". Those are replayed once automatically when
 * replaying is safe: every GET, and POST /api/sync, which the server keys on the
 * device-generated reference. A write like POST /api/staff is never replayed, because a
 * request that did reach PHP before the socket died would create the staff member twice.
 */
(function () {
  'use strict';

  var csrf = null;
  var sessionPromise = null;

  function url(path, params) {
    if (!params) return path;
    var qs = Object.keys(params)
      .filter(function (k) { return params[k] !== null && params[k] !== undefined && params[k] !== ''; })
      .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); })
      .join('&');
    return qs ? path + '?' + qs : path;
  }

  /**
   * Read a response body as JSON without ever throwing. PHP can answer with an HTML
   * error page or an empty body; that must surface as the message below, not as a
   * SyntaxError the operator cannot act on.
   */
  function readJson(response) {
    return response.text().then(function (text) {
      if (!text) return {};
      try { return JSON.parse(text); } catch (e) { return {}; }
    });
  }

  /** fetch() rejects with a TypeError when no response was ever received. */
  function isNetworkError(e) {
    return e instanceof TypeError || (e && e.name === 'TypeError');
  }

  /** The plain-English stand-in for the browser's bare "Failed to fetch". */
  function unreachable() {
    var offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    var error = new Error(offline
      ? 'No network right now. Check the connection and try again.'
      : 'Could not reach the office server. It may be restarting \u2014 try again in a moment.');
    error.status = 0;
    error.network = true;
    return error;
  }

  /** The documented contract: PHP's own message, with the status attached. */
  function failed(response, payload) {
    var error = new Error(payload.error || 'Something went wrong. Please try again.');
    error.status = response.status;
    return error;
  }

  /**
   * The CSRF token and who is signed in. Pass `true` to force a refetch.
   *
   * A rejection is never cached: the old version kept the failed promise forever, so one
   * blocked /api/session meant every write in the tab failed with the same stale error
   * until a full page reload. Now a failure clears the cache and the next call retries.
   */
  function session(force) {
    if (force) sessionPromise = null;
    if (!sessionPromise) {
      var ask = function () {
        return fetch('/api/session', {
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        });
      };
      var pending = ask()
        // A keep-alive socket the server already closed (routine here: the app container
        // is restarted whenever PHP changes). Idempotent, so just ask again.
        .catch(function (e) { if (!isNetworkError(e)) throw e; return ask(); })
        .then(function (response) {
          return readJson(response).then(function (payload) {
            if (!response.ok || !payload.ok) throw failed(response, payload);
            csrf = (payload.data && payload.data.csrf) || null;
            return payload.data;
          });
        })
        .catch(function (e) {
          if (sessionPromise === pending) sessionPromise = null;
          throw isNetworkError(e) ? unreachable() : e;
        });
      sessionPromise = pending;
    }
    return sessionPromise;
  }

  /** `tried` lets each recovery fire at most once, so a loop is impossible. */
  function send(method, path, body, params, tried) {
    tried = tried || {};
    var options = {
      method: method,
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    };
    if (body !== undefined && body !== null) {
      if (typeof FormData !== 'undefined' && body instanceof FormData) {
        options.body = body; // browser sets the multipart Content-Type/boundary itself
      } else {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
      }
    }
    if (method !== 'GET' && csrf) options.headers['X-CSRF-Token'] = csrf;

    return fetch(url(path, params), options).then(function (response) {
      return readJson(response).then(function (payload) {
        if (response.ok && payload.ok) return payload.data;

        // The token rotated under this tab — a second tab signed in, or PHP lost the
        // session. Fetch the new one and replay once rather than making the operator
        // reload and retype the form. Keyed on payload.code, not the status: the server
        // answers 403 because Apache rewrites the conventional 419 to 500 (HttpException::csrf).
        if (payload.code === 'csrf' && !tried.csrf) {
          var stale = csrf;
          return session(true).then(function () {
            // No new token means the rotation is not the problem; report what PHP said.
            if (!csrf || csrf === stale) throw failed(response, payload);
            return send(method, path, body, params, { csrf: true, net: tried.net });
          });
        }

        // A session that timed out: take the user back to the right sign-in page.
        // A failed login attempt is also a 401, but it's bad credentials, not an
        // expired session, so it must not trigger this redirect.
        if (response.status === 401 && path.indexOf('/api/login/') !== 0) {
          // Each page says where its own visitors sign in (see View.php).
          var login = document.body.dataset.login || '/staff/login';
          if (location.pathname !== login) location.href = login;
        }
        throw failed(response, payload);
      });
    }, function (e) {
      if (!isNetworkError(e)) throw e;
      // Nothing came back, so we cannot know whether PHP ran the request. Replay only
      // what is safe to run twice: a GET, and /api/sync, which the server keys on the
      // reference the device generated. Anything else surfaces as unreachable().
      var replayable = method === 'GET' || path === '/api/sync';
      if (replayable && !tried.net) {
        return send(method, path, body, params, { csrf: tried.csrf, net: true });
      }
      throw unreachable();
    });
  }

  function withSession(method, path, body, params) {
    if (method === 'GET' || csrf) return send(method, path, body, params);
    return session().then(function () { return send(method, path, body, params); });
  }

  var ZD = {
    session: session,

    get: function (path, params) { return withSession('GET', path, null, params); },
    post: function (path, body) { return withSession('POST', path, body || {}); },
    /** POST a FormData body (e.g. a photo upload) — skips JSON encoding. */
    postForm: function (path, formData) { return withSession('POST', path, formData); },
    patch: function (path, body) { return withSession('PATCH', path, body || {}); },
    del: function (path) { return withSession('DELETE', path, null); },

    login: function (kind, body) {
      return session().then(function () {
        return send('POST', '/api/login/' + kind, body).then(function (data) {
          // Auth::signIn rotates the token. Adopt the new one and drop the cached
          // pre-rotation payload, or the next session() would hand back a dead token.
          csrf = (data && data.csrf) || csrf;
          sessionPromise = null;
          return data;
        });
      });
    },

    logout: function () {
      return ZD.post('/api/logout').then(function (data) {
        csrf = null;
        sessionPromise = null;
        location.href = data.redirect;
      });
    },

    /** ₦12,400 — money is whole naira everywhere. */
    money: function (naira) {
      return '₦' + Math.round(Number(naira) || 0).toLocaleString('en-NG');
    },

    /** ₦1.2m / ₦94k — for chart labels and tight cards. */
    shortMoney: function (naira) {
      var n = Number(naira) || 0;
      if (Math.abs(n) >= 1000000) return '₦' + (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'm';
      if (Math.abs(n) >= 1000) return '₦' + Math.round(n / 1000) + 'k';
      return '₦' + n;
    },

    /** 29 Oct 2026 */
    date: function (value) {
      if (!value) return '';
      var d = new Date(String(value).replace(' ', 'T'));
      if (isNaN(d)) return String(value);
      var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
    },

    initials: function (name) {
      return String(name || '').split(/\s+/).filter(Boolean).slice(0, 2)
        .map(function (word) { return word[0].toUpperCase(); }).join('');
    },

    today: function () {
      var d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    },

    /** Nigeria's 36 states + FCT and their local governments. Static — no external API. */
    geo: (function () {
      var lgasByState = {
        'Abia': ['Aba North', 'Aba South', 'Arochukwu', 'Bende', 'Ikwuano', 'Isiala Ngwa North', 'Isiala Ngwa South', 'Isuikwuato', 'Umu Nneochi', 'Obi Ngwa', 'Ohafia', 'Osisioma', 'Ugwunagbo', 'Ukwa East', 'Ukwa West', 'Umuahia North', 'Umuahia South'],
        'Adamawa': ['Demsa', 'Fufure', 'Ganye', 'Gayuk', 'Gombi', 'Grie', 'Hong', 'Jada', 'Lamurde', 'Madagali', 'Maiha', 'Mayo-Belwa', 'Michika', 'Mubi North', 'Mubi South', 'Numan', 'Shelleng', 'Song', 'Toungo', 'Yola North', 'Yola South'],
        'Akwa Ibom': ['Abak', 'Eastern Obolo', 'Eket', 'Esit Eket', 'Essien Udim', 'Etim Ekpo', 'Etinan', 'Ibeno', 'Ibesikpo Asutan', 'Ibiono-Ibom', 'Ika', 'Ikono', 'Ikot Abasi', 'Ikot Ekpene', 'Ini', 'Itu', 'Mbo', 'Mkpat-Enin', 'Nsit-Atai', 'Nsit-Ibom', 'Nsit-Ubium', 'Obot Akara', 'Okobo', 'Onna', 'Oron', 'Oruk Anam', 'Udung-Uko', 'Ukanafun', 'Uruan', 'Urue-Offong/Oruko', 'Uyo'],
        'Anambra': ['Aguata', 'Anambra East', 'Anambra West', 'Anaocha', 'Awka North', 'Awka South', 'Ayamelum', 'Dunukofia', 'Ekwusigo', 'Idemili North', 'Idemili South', 'Ihiala', 'Njikoka', 'Nnewi North', 'Nnewi South', 'Ogbaru', 'Onitsha North', 'Onitsha South', 'Orumba North', 'Orumba South', 'Oyi'],
        'Bauchi': ['Alkaleri', 'Bauchi', 'Bogoro', 'Damban', 'Darazo', 'Dass', 'Gamawa', 'Ganjuwa', 'Giade', "Itas/Gadau", "Jama'are", 'Katagum', 'Kirfi', 'Misau', 'Ningi', 'Shira', 'Tafawa Balewa', 'Toro', 'Warji', 'Zaki'],
        'Bayelsa': ['Brass', 'Ekeremor', 'Kolokuma/Opokuma', 'Nembe', 'Ogbia', 'Sagbama', 'Southern Ijaw', 'Yenagoa'],
        'Benue': ['Ado', 'Agatu', 'Apa', 'Buruku', 'Gboko', 'Guma', 'Gwer East', 'Gwer West', 'Katsina-Ala', 'Konshisha', 'Kwande', 'Logo', 'Makurdi', 'Obi', 'Ogbadibo', 'Ohimini', 'Oju', 'Okpokwu', 'Otukpo', 'Tarka', 'Ukum', 'Ushongo', 'Vandeikya'],
        'Borno': ['Abadam', 'Askira/Uba', 'Bama', 'Bayo', 'Biu', 'Chibok', 'Damboa', 'Dikwa', 'Gubio', 'Guzamala', 'Gwoza', 'Hawul', 'Jere', 'Kaga', 'Kala/Balge', 'Konduga', 'Kukawa', 'Kwaya Kusar', 'Mafa', 'Magumeri', 'Maiduguri', 'Marte', 'Mobbar', 'Monguno', 'Ngala', 'Nganzai', 'Shani'],
        'Cross River': ['Abi', 'Akamkpa', 'Akpabuyo', 'Bakassi', 'Bekwarra', 'Biase', 'Boki', 'Calabar Municipal', 'Calabar South', 'Etung', 'Ikom', 'Obanliku', 'Obubra', 'Obudu', 'Odukpani', 'Ogoja', 'Yakuur', 'Yala'],
        'Delta': ['Aniocha North', 'Aniocha South', 'Bomadi', 'Burutu', 'Ethiope East', 'Ethiope West', 'Ika North East', 'Ika South', 'Isoko North', 'Isoko South', 'Ndokwa East', 'Ndokwa West', 'Okpe', 'Oshimili North', 'Oshimili South', 'Patani', 'Sapele', 'Udu', 'Ughelli North', 'Ughelli South', 'Ukwuani', 'Uvwie', 'Warri North', 'Warri South', 'Warri South West'],
        'Ebonyi': ['Abakaliki', 'Afikpo North', 'Afikpo South', 'Ebonyi', 'Ezza North', 'Ezza South', 'Ikwo', 'Ishielu', 'Ivo', 'Izzi', 'Ohaozara', 'Ohaukwu', 'Onicha'],
        'Edo': ['Akoko-Edo', 'Egor', 'Esan Central', 'Esan North-East', 'Esan South-East', 'Esan West', 'Etsako Central', 'Etsako East', 'Etsako West', 'Igueben', 'Ikpoba-Okha', 'Orhionmwon', 'Oredo', 'Ovia North-East', 'Ovia South-West', 'Owan East', 'Owan West', 'Uhunmwonde'],
        'Ekiti': ['Ado Ekiti', 'Efon', 'Ekiti East', 'Ekiti South-West', 'Ekiti West', 'Emure', 'Gbonyin', 'Ido Osi', 'Ijero', 'Ikere', 'Ikole', 'Ilejemeje', 'Irepodun/Ifelodun', 'Ise/Orun', 'Moba', 'Oye'],
        'Enugu': ['Aninri', 'Awgu', 'Enugu East', 'Enugu North', 'Enugu South', 'Ezeagu', 'Igbo Etiti', 'Igbo Eze North', 'Igbo Eze South', 'Isi Uzo', 'Nkanu East', 'Nkanu West', 'Nsukka', 'Oji River', 'Udenu', 'Udi', 'Uzo Uwani'],
        'Federal Capital Territory': ['Abaji', 'Abuja Municipal', 'Bwari', 'Gwagwalada', 'Kuje', 'Kwali'],
        'Gombe': ['Akko', 'Balanga', 'Billiri', 'Dukku', 'Funakaye', 'Gombe', 'Kaltungo', 'Kwami', 'Nafada', 'Shongom', 'Yamaltu/Deba'],
        'Imo': ['Aboh Mbaise', 'Ahiazu Mbaise', 'Ehime Mbano', 'Ezinihitte', 'Ideato North', 'Ideato South', 'Ihitte/Uboma', 'Ikeduru', 'Isiala Mbano', 'Isu', 'Mbaitoli', 'Ngor Okpala', 'Njaba', 'Nkwerre', 'Nwangele', 'Obowo', 'Oguta', 'Ohaji/Egbema', 'Okigwe', 'Orlu', 'Orsu', 'Oru East', 'Oru West', 'Owerri Municipal', 'Owerri North', 'Owerri West', 'Unuimo'],
        'Jigawa': ['Auyo', 'Babura', 'Biriniwa', 'Birnin Kudu', 'Buji', 'Dutse', 'Gagarawa', 'Garki', 'Gumel', 'Guri', 'Gwaram', 'Gwiwa', 'Hadejia', 'Jahun', 'Kafin Hausa', 'Kaugama', 'Kazaure', 'Kiri Kasama', 'Kiyawa', 'Maigatari', 'Malam Madori', 'Miga', 'Ringim', 'Roni', 'Sule Tankarkar', 'Taura', 'Yankwashi'],
        'Kaduna': ['Birnin Gwari', 'Chikun', 'Giwa', 'Igabi', 'Ikara', 'Jaba', "Jema'a", 'Kachia', 'Kaduna North', 'Kaduna South', 'Kagarko', 'Kajuru', 'Kaura', 'Kauru', 'Kubau', 'Kudan', 'Lere', 'Makarfi', 'Sabon Gari', 'Sanga', 'Soba', 'Zangon Kataf', 'Zaria'],
        'Kano': ['Ajingi', 'Albasu', 'Bagwai', 'Bebeji', 'Bichi', 'Bunkure', 'Dala', 'Dambatta', 'Dawakin Kudu', 'Dawakin Tofa', 'Doguwa', 'Fagge', 'Gabasawa', 'Garko', 'Garun Mallam', 'Gaya', 'Gezawa', 'Gwale', 'Gwarzo', 'Kabo', 'Kano Municipal', 'Karaye', 'Kibiya', 'Kiru', 'Kumbotso', 'Kunchi', 'Kura', 'Madobi', 'Makoda', 'Minjibir', 'Nasarawa', 'Rano', 'Rimin Gado', 'Rogo', 'Shanono', 'Sumaila', 'Takai', 'Tarauni', 'Tofa', 'Tsanyawa', 'Tudun Wada', 'Ungogo', 'Warawa', 'Wudil'],
        'Katsina': ['Bakori', 'Batagarawa', 'Batsari', 'Baure', 'Bindawa', 'Charanchi', 'Dan Musa', 'Dandume', 'Danja', 'Daura', 'Dutsi', "Dutsin-Ma", 'Faskari', 'Funtua', 'Ingawa', 'Jibia', 'Kafur', 'Kaita', 'Kankara', 'Kankia', 'Katsina', 'Kurfi', 'Kusada', "Mai'Adua", 'Malumfashi', 'Mani', 'Mashi', 'Matazu', 'Musawa', 'Rimi', 'Sabuwa', 'Safana', 'Sandamu', 'Zango'],
        'Kebbi': ['Aleiro', 'Arewa Dandi', 'Argungu', 'Augie', 'Bagudo', 'Birnin Kebbi', 'Bunza', 'Dandi', 'Fakai', 'Gwandu', 'Jega', 'Kalgo', 'Koko/Besse', 'Maiyama', 'Ngaski', 'Sakaba', 'Shanga', 'Suru', 'Wasagu/Danko', 'Yauri', 'Zuru'],
        'Kogi': ['Adavi', 'Ajaokuta', 'Ankpa', 'Bassa', 'Dekina', 'Ibaji', 'Idah', 'Igalamela Odolu', 'Ijumu', 'Kabba/Bunu', 'Kogi', 'Lokoja', 'Mopa Muro', 'Ofu', 'Ogori/Magongo', 'Okehi', 'Okene', 'Olamaboro', 'Omala', 'Yagba East', 'Yagba West'],
        'Kwara': ['Asa', 'Baruten', 'Edu', 'Ekiti', 'Ifelodun', 'Ilorin East', 'Ilorin South', 'Ilorin West', 'Irepodun', 'Isin', 'Kaiama', 'Moro', 'Offa', 'Oke Ero', 'Oyun', 'Pategi'],
        'Lagos': ['Agege', 'Ajeromi-Ifelodun', 'Alimosho', 'Amuwo-Odofin', 'Apapa', 'Badagry', 'Epe', 'Eti Osa', 'Ibeju-Lekki', 'Ifako-Ijaiye', 'Ikeja', 'Ikorodu', 'Kosofe', 'Lagos Island', 'Lagos Mainland', 'Mushin', 'Ojo', 'Oshodi-Isolo', 'Shomolu', 'Surulere'],
        'Nasarawa': ['Akwanga', 'Awe', 'Doma', 'Karu', 'Keana', 'Keffi', 'Kokona', 'Lafia', 'Nasarawa', 'Nasarawa Egon', 'Obi', 'Toto', 'Wamba'],
        'Niger': ['Agaie', 'Agwara', 'Bida', 'Borgu', 'Bosso', 'Chanchaga', 'Edati', 'Gbako', 'Gurara', 'Katcha', 'Kontagora', 'Lapai', 'Lavun', 'Magama', 'Mariga', 'Mashegu', 'Mokwa', 'Munya', 'Paikoro', 'Rafi', 'Rijau', 'Shiroro', 'Suleja', 'Tafa', 'Wushishi'],
        'Ogun': ['Abeokuta North', 'Abeokuta South', 'Ado-Odo/Ota', 'Yewa North', 'Yewa South', 'Ewekoro', 'Ifo', 'Ijebu East', 'Ijebu North', 'Ijebu North East', 'Ijebu Ode', 'Ikenne', 'Imeko Afon', 'Ipokia', 'Obafemi Owode', 'Odeda', 'Odogbolu', 'Ogun Waterside', 'Remo North', 'Shagamu'],
        'Ondo': ['Akoko North-East', 'Akoko North-West', 'Akoko South-West', 'Akoko South-East', 'Akure North', 'Akure South', 'Ese Odo', 'Idanre', 'Ifedore', 'Ilaje', 'Ile Oluji/Okeigbo', 'Irele', 'Odigbo', 'Okitipupa', 'Ondo East', 'Ondo West', 'Ose', 'Owo'],
        'Osun': ['Atakunmosa East', 'Atakunmosa West', 'Aiyedaade', 'Aiyedire', 'Boluwaduro', 'Boripe', 'Ede North', 'Ede South', 'Egbedore', 'Ejigbo', 'Ife Central', 'Ife East', 'Ife North', 'Ife South', 'Ifedayo', 'Ifelodun', 'Ila', 'Ilesa East', 'Ilesa West', 'Irepodun', 'Irewole', 'Isokan', 'Iwo', 'Obokun', 'Odo Otin', 'Ola Oluwa', 'Olorunda', 'Oriade', 'Orolu', 'Osogbo'],
        'Oyo': ['Afijio', 'Akinyele', 'Atiba', 'Atisbo', 'Egbeda', 'Ibadan North', 'Ibadan North-East', 'Ibadan North-West', 'Ibadan South-East', 'Ibadan South-West', 'Ibarapa Central', 'Ibarapa East', 'Ibarapa North', 'Ido', 'Irepo', 'Iseyin', 'Itesiwaju', 'Iwajowa', 'Kajola', 'Lagelu', 'Ogbomosho North', 'Ogbomosho South', 'Ogo Oluwa', 'Olorunsogo', 'Oluyole', 'Ona Ara', 'Orelope', 'Ori Ire', 'Oyo East', 'Oyo West', 'Saki East', 'Saki West', 'Surulere'],
        'Plateau': ['Bokkos', 'Barkin Ladi', 'Bassa', 'Jos East', 'Jos North', 'Jos South', 'Kanam', 'Kanke', 'Langtang North', 'Langtang South', 'Mangu', 'Mikang', 'Pankshin', "Qua'an Pan", 'Riyom', 'Shendam', 'Wase'],
        'Rivers': ['Abua/Odual', 'Ahoada East', 'Ahoada West', 'Akuku-Toru', 'Andoni', 'Asari-Toru', 'Bonny', 'Degema', 'Emuoha', 'Eleme', 'Etche', 'Gokana', 'Ikwerre', 'Khana', 'Obio/Akpor', 'Ogba/Egbema/Ndoni', 'Ogu/Bolo', 'Okrika', 'Omuma', 'Opobo/Nkoro', 'Oyigbo', 'Port Harcourt', 'Tai'],
        'Sokoto': ['Binji', 'Bodinga', 'Dange Shuni', 'Gada', 'Goronyo', 'Gudu', 'Gwadabawa', 'Illela', 'Isa', 'Kebbe', 'Kware', 'Rabah', 'Sabon Birni', 'Shagari', 'Silame', 'Sokoto North', 'Sokoto South', 'Tambuwal', 'Tangaza', 'Tureta', 'Wamako', 'Wurno', 'Yabo'],
        'Taraba': ['Ardo Kola', 'Bali', 'Donga', 'Gashaka', 'Gassol', 'Ibi', 'Jalingo', 'Karim Lamido', 'Kurmi', 'Lau', 'Sardauna', 'Takum', 'Ussa', 'Wukari', 'Yorro', 'Zing'],
        'Yobe': ['Bade', 'Bursari', 'Damaturu', 'Fika', 'Fune', 'Geidam', 'Gujba', 'Gulani', 'Jakusko', 'Karasuwa', 'Machina', 'Nangere', 'Nguru', 'Potiskum', 'Tarmuwa', 'Yunusari', 'Yusufari'],
        'Zamfara': ['Anka', 'Bakura', 'Birnin Magaji/Kiyaw', 'Bukkuyum', 'Bungudu', 'Gummi', 'Gusau', 'Kaura Namoda', 'Maradun', 'Maru', 'Shinkafi', 'Talata Mafara', 'Tsafe', 'Zurmi'],
      };
      var ZONES = { 'North Central': ['Benue', 'Federal Capital Territory', 'Kogi', 'Kwara', 'Nasarawa', 'Niger', 'Plateau'], 'North East': ['Adamawa', 'Bauchi', 'Borno', 'Gombe', 'Taraba', 'Yobe'], 'North West': ['Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Sokoto', 'Zamfara'], 'South East': ['Abia', 'Anambra', 'Ebonyi', 'Enugu', 'Imo'], 'South South': ['Akwa Ibom', 'Bayelsa', 'Cross River', 'Delta', 'Edo', 'Rivers'], 'South West': ['Ekiti', 'Lagos', 'Ogun', 'Ondo', 'Osun', 'Oyo'] };
      var states = [];
      Object.keys(ZONES).forEach(function (zone) { ZONES[zone].forEach(function (name) { states.push({ name: name, zone: zone }); }); });
      states.sort(function (a, b) { return a.name === 'Lagos' ? -1 : b.name === 'Lagos' ? 1 : a.name.localeCompare(b.name); });
      return { states: states, lgasByState: lgasByState };
    })(),
  };

  // ---------------------------------------------------------------- offline queue
  //
  // The collector app must work with no network: a collection is written to IndexedDB
  // with a reference generated on the device, then pushed to POST /api/sync later.
  // The server keys on that reference, so sending a batch twice is harmless.

  // Bumped for the account-based posting shape: a queued row from before the eight-
  // product rework carries customer_id/days_covered, not account_id, and would only
  // fail at sync with a confusing error. Starting a fresh store means old queued
  // devices simply stop reading it (their data is abandoned, not corrupted or synced
  // wrongly) rather than resurrecting stale rows the server can no longer make sense of.
  var DB_NAME = 'zion-delight-v2';
  var STORE = 'postings';
  var dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error('no-indexeddb'));
        return;
      }
      var request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = function () {
        request.result.createObjectStore(STORE, { keyPath: 'reference' });
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    }).catch(function (e) {
      dbPromise = null;
      throw e;
    });
    return dbPromise;
  }

  function tx(mode, run) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var transaction = db.transaction(STORE, mode);
        var result = run(transaction.objectStore(STORE));
        transaction.oncomplete = function () { resolve(result && result.result !== undefined ? result.result : result); };
        transaction.onerror = function () { reject(transaction.error); };
      });
    }).catch(function () {
      // A browser with IndexedDB blocked still needs to collect: fall back to localStorage.
      return null;
    });
  }

  function localRows() {
    try {
      return JSON.parse(localStorage.getItem('zd-queue-v2') || '[]');
    } catch (e) {
      return [];
    }
  }

  function saveLocalRows(rows) {
    try {
      localStorage.setItem('zd-queue-v2', JSON.stringify(rows));
    } catch (e) { /* private mode: the queue only lives for this page */ }
  }

  /** SAV-261026-YQEVV2SB, generated on the device so a repeated sync is idempotent. */
  function reference(prefix) {
    var now = new Date();
    var day = String(now.getFullYear()).slice(2)
      + String(now.getMonth() + 1).padStart(2, '0')
      + String(now.getDate()).padStart(2, '0');
    var alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    var bytes = new Uint8Array(8);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var b = 0; b < 8; b++) bytes[b] = Math.floor(Math.random() * 256);
    }
    var random = '';
    for (var i = 0; i < 8; i++) random += alphabet[bytes[i] % alphabet.length];
    return prefix + '-' + day + '-' + random;
  }

  ZD.reference = reference;

  ZD.queue = {
    /** Write a collection down. Returns the posting, with the reference it was given. */
    add: function (posting) {
      var row = Object.assign({}, posting, {
        reference: posting.reference || reference('SAV'),
        posted_at: posting.posted_at || new Date().toISOString().slice(0, 19).replace('T', ' '),
        queued_at: Date.now(),
      });
      return tx('readwrite', function (store) { store.put(row); }).then(function (result) {
        if (result === null) {
          var rows = localRows();
          rows.push(row);
          saveLocalRows(rows);
        }
        return row;
      });
    },

    all: function () {
      return tx('readonly', function (store) { return store.getAll(); }).then(function (rows) {
        return rows === null ? localRows() : (rows || []);
      });
    },

    count: function () {
      return ZD.queue.all().then(function (rows) { return rows.length; });
    },

    remove: function (references) {
      return tx('readwrite', function (store) {
        references.forEach(function (ref) { store.delete(ref); });
      }).then(function (result) {
        if (result === null) {
          saveLocalRows(localRows().filter(function (row) {
            return references.indexOf(row.reference) === -1;
          }));
        }
      });
    },

    /** Push everything queued. Accepted and duplicate references leave the queue. */
    flush: function () {
      if (!navigator.onLine) return Promise.resolve({ offline: true, synced: 0, failed: 0 });
      return ZD.queue.all().then(function (rows) {
        if (!rows.length) return { synced: 0, failed: 0, pending: 0 };
        return ZD.post('/api/sync', { postings: rows.slice(0, 200) }).then(function (data) {
          var done = data.accepted.map(function (a) { return a.reference; }).concat(data.duplicates);
          return ZD.queue.remove(done).then(function () {
            return {
              synced: done.length,
              failed: data.failed.length,
              failures: data.failed,
              round: data.round,
              pending: Math.max(0, rows.length - done.length),
            };
          });
        });
      });
    },
  };

  window.ZD = ZD;
})();

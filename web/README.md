# Business Growers — Next.js app

The application. See the repo root for the docs (`../README.md`, `../project_guide.md`) and `../list.md` for what is still open.

## Run it locally

```bash
npm install
cp .env.example .env.local     # then set SESSION_SECRET
npm run emulator               # Firestore in Docker (Docker Desktop must be running)
npm run seed                   # demo staff (sign-ins are in ../README.md)
npm run dev                    # http://localhost:3000, health at /health
```

## Checks

```bash
npm run typecheck
npm run lint
npm test                       # unit tests
npm run test:emulator          # tests that need the emulator running
npm run build
```

## Connect the real Firebase project (`business-growers`)

1. In the Firebase console, create the Firestore database (Native mode, production mode). The
   location cannot be changed later.
2. Project settings → Service accounts → **Generate new private key**.
3. `npm run firebase:connect -- "C:\path\to\the-downloaded-key.json"`, then delete that file.
4. `npm run firebase:check`
5. `npm run firebase:rules` publishes rules that refuse all browser access.

`npm run dev` and the tests keep using the emulator. The browser config from the console
(`apiKey`, `appId` and so on) is not needed: the browser never talks to Firebase.

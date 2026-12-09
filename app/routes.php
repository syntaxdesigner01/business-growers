<?php
/**
 * Every page the app serves. Key = URL path, value = view file in /views (without .dc.html) plus metadata.
 *   mobile  true  → the board is designed at 390px wide; on a desktop it is shown centred in a phone-width column.
 *   twin          → the matching page for the other device size. Phones that open a desktop page are redirected to it.
 *   guard         → roles allowed on the page. Anyone else is sent to `login`.
 *   login         → where to send a visitor who is not signed in.
 */
return [
    '/'               => ['view' => 'Main'],
    '/about'          => ['view' => 'About'],
    '/contact'        => ['view' => 'Contact'],
    '/privacy'        => ['view' => 'Privacy'],


    // Signing in, split by who is signing in rather than by device.
    '/staff/login'     => ['view' => 'AdminLogin',     'guest' => true],
    '/collector/login' => ['view' => 'CollectorLogin', 'guest' => true],

    '/admin'          => ['view' => 'Admin',
                          'guard' => ['admin', 'super_admin'], 'login' => '/staff/login'],
    '/collector'      => ['view' => 'Collector',
                          'guard' => ['collector'],            'login' => '/collector/login'],
];

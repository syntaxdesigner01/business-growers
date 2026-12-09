<?php
declare(strict_types=1);

namespace App;

use RuntimeException;

/**
 * Turns a /views/*.html design file into a normal HTML page.
 *
 * A design file holds three things:
 *   1. <helmet>…</helmet>             fonts + page CSS        → printed into <head>
 *   2. the rest of <x-dc>…</x-dc>     markup with {{holes}}   → <script type="text/x-dc-template" id="dc-template">
 *   3. <script type="text/x-dc">      class Component         → <script type="text/x-dc-logic" id="dc-logic">
 * public/assets/js/dc-lite.js reads 2 + 3 in the browser and renders into <div id="app">.
 *
 * Links between design files (Main.html, Admin.html …) are rewritten to app routes,
 * and canvas image ids (/_blob/<id>) to files in /public/assets/img.
 */
final class View
{
    /** canvas image id → file in public/assets/img */
    private const IMAGES = [
        '6a82613e' => 'logo.png',
        'a80357e9' => 'market-woman-stall.jpg',
        '63a0bad1' => 'fruit-seller-naira.jpg',
        'b9d305d1' => 'pepper-seller.jpg',
        '89a2bd95' => 'calabash-woman.jpg',
        'f519be06' => 'plantain-seller.jpg',
        '1ec07524' => 'food-seller-grill.jpg',
        '81b8bd67' => 'wheelbarrow.jpg',
        'b60b8d18' => 'mother-daughter-shop.jpg',
        'fcfb5318' => 'tailor.jpg',
    ];

    public function __construct(private string $viewsDir, private array $routes, private string $cacheDir)
    {
    }

    public function render(string $path, array $route): string
    {
        $file = $this->viewsDir . '/' . $route['view'] . '.html';
        if (!is_file($file)) {
            throw new RuntimeException("View not found: {$route['view']}");
        }

        // Parsed pieces are cached per file modification time, so editing a view shows up on refresh.
        // (A partial's own mtime isn't part of the key — touch the view, or clear storage/cache, after
        // editing a partial.)
        $parts = $this->cached($file, fn () => $this->split($this->resolveIncludes((string) file_get_contents($file))));

        $title    = htmlspecialchars($parts['title'], ENT_QUOTES);
        $helmet   = $parts['helmet'];
        $template = str_replace('</script', '<\/script', $parts['template']);
        $logic    = str_replace('</script', '<\/script', $parts['logic']);
        $props    = htmlspecialchars($parts['props'], ENT_QUOTES);
        // Where a signed-out visitor should be sent, read by zd-api.js when a call returns 401.
        $login    = htmlspecialchars($route['login'] ?? '/staff/login', ENT_QUOTES);
        $v        = $this->assetVersion();
        $pageCss  = $this->pageStylesheet($route['view']);

        return <<<HTML
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1C8236">
<title>{$title}</title>
<link rel="icon" href="/assets/img/logo.png">
<link rel="stylesheet" href="/assets/css/app.css?v={$v}">
<link rel="stylesheet" href="/assets/css/base.css?v={$v}">
{$pageCss}
{$helmet}
</head>
<body data-login="{$login}">
<div id="app"></div>
<noscript><p style="padding:24px;font-family:sans-serif">Please turn on JavaScript to use Business Growers.</p></noscript>
<script type="text/x-dc-template" id="dc-template">{$template}</script>
<script type="text/x-dc-logic" id="dc-logic" data-props="{$props}">{$logic}</script>
<script src="/assets/js/zd-api.js?v={$v}"></script>
<script src="/assets/js/zd-charts.js?v={$v}"></script>
<script src="/assets/js/dc-lite.js?v={$v}"></script>
</body>
</html>
HTML;
    }

    /** @return array{title:string,helmet:string,template:string,logic:string,props:string,width:int} */
    private function split(string $src): array
    {
        preg_match('~<title>(.*?)</title>~s', $src, $m);
        $title = html_entity_decode($m[1] ?? "Business Growers", ENT_QUOTES);

        preg_match('~<x-dc>(.*)</x-dc>~s', $src, $m);
        $body = $m[1] ?? '';

        $helmet = '';
        if (preg_match('~<helmet>(.*?)</helmet>~s', $body, $h)) {
            $helmet = trim($h[1]);
            $body = str_replace($h[0], '', $body);
        }

        preg_match('~<script type="text/x-dc"[^>]*data-props=\'([^\']*)\'[^>]*>(.*?)</script>~s', $src, $s);
        $props = $s[1] ?? '{}';
        $logic = $s[2] ?? 'class Component extends DCLogic { renderVals(){ return {}; } }';

        $preview = json_decode($props, true)['$preview'] ?? [];

        return [
            'title'    => $title,
            'helmet'   => $this->rewrite($helmet),
            'template' => $this->rewrite(trim($body)),
            'logic'    => $this->rewrite($logic),
            'props'    => $props,
            'width'    => (int) ($preview['width'] ?? 1440),
        ];
    }

    /**
     * Splices in shared markup fragments ("PHP components"): a view writes
     * `<!--include:footer-->` or, with parameters, `<!--include:footer {"calculatorHref":"Main.html"}-->`,
     * and that comment is replaced with the matching file's contents from views/partials/.
     * A parameter is filled in wherever the partial writes `{{partial:name}}`.
     */
    private function resolveIncludes(string $src): string
    {
        return preg_replace_callback(
            '~<!--include:(\w+)(?:\s+(\{.*?\}))?-->~',
            function (array $m): string {
                $partial = $this->viewsDir . '/partials/' . $m[1] . '.html';
                if (!is_file($partial)) {
                    throw new RuntimeException("Partial not found: {$m[1]}");
                }
                $html = (string) file_get_contents($partial);
                $params = $m[2] !== '' ? (json_decode($m[2], true) ?? []) : [];
                foreach ($params as $key => $value) {
                    $html = str_replace('{{partial:' . $key . '}}', (string) $value, $html);
                }
                return $html;
            },
            $src
        );
    }

    /** Point design-file links at routes and canvas images at /assets/img. */
    private function rewrite(string $s): string
    {
        $map = [];
        foreach ($this->routes as $path => $r) {
            $map[$r['view'] . '.html'] ??= $path; // first route for a view wins
        }
        // Only names that belong to a route are rewritten; anything else is left alone.
        $s = preg_replace_callback('~(?:\./)?([A-Za-z]+)\.html~', fn ($m) => $map[$m[1] . '.html'] ?? $m[0], $s);

        return preg_replace_callback('~/_blob/([0-9a-f]{8})[0-9a-f-]*~', function ($m) {
            return isset(self::IMAGES[$m[1]]) ? '/assets/img/' . self::IMAGES[$m[1]] : $m[0];
        }, $s);
    }

    private function cached(string $file, callable $make): array
    {
        // A live-mounted folder may not be writable by the web user: fall back to the system temp dir.
        if (!is_writable($this->cacheDir)) {
            $this->cacheDir = sys_get_temp_dir() . '/zion-views';
        }
        $key = $this->cacheDir . '/' . basename($file) . '.' . filemtime($file) . '.php';
        if (is_file($key)) {
            return require $key;
        }
        $data = $make();
        if (is_dir($this->cacheDir) || @mkdir($this->cacheDir, 0775, true)) {
            foreach (glob($this->cacheDir . '/' . basename($file) . '.*.php') ?: [] as $old) {
                @unlink($old);
            }
            @file_put_contents($key, '<?php return ' . var_export($data, true) . ';', LOCK_EX);
        }
        return $data;
    }

    /** The view's own stylesheet (<web root>/assets/css/pages/<View>.css), if it has one. */
    private function pageStylesheet(string $view): string
    {
        $file = $this->webRoot() . "/assets/css/pages/{$view}.css";
        if (!is_file($file)) {
            return '';
        }
        $v = substr(md5((string) @filemtime($file)), 0, 8);
        return '<link rel="stylesheet" href="/assets/css/pages/' . rawurlencode($view) . ".css?v={$v}\">";
    }

    private function assetVersion(): string
    {
        $assets = ['js/dc-lite.js', 'js/zd-api.js', 'js/zd-charts.js', 'css/app.css', 'css/base.css'];
        $stamp = '';
        foreach ($assets as $asset) {
            $stamp .= (string) @filemtime($this->webRoot() . '/assets/' . $asset);
        }
        return substr(md5($stamp), 0, 8);
    }

    /**
     * The folder Apache/LiteSpeed actually serves (/public in Docker, often
     * public_html on shared hosts where app/ and views/ sit outside the web
     * root). Falls back to the Docker-style sibling "public" directory when
     * DOCUMENT_ROOT isn't set (e.g. CLI).
     */
    private function webRoot(): string
    {
        return $_SERVER['DOCUMENT_ROOT'] ?? (dirname(__DIR__) . '/public');
    }
}

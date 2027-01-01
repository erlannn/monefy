<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="dark bg-white dark:bg-dark-bg">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="theme-color" content="#141518">

        <script>
            (function () {
                try {
                    var theme = localStorage.getItem('monefy_theme');
                    var root = document.documentElement;
                    var meta = document.querySelector('meta[name="theme-color"]');
                    if (theme === 'light') {
                        root.classList.remove('dark');
                        if (meta) meta.setAttribute('content', '#ffffff');
                    } else {
                        root.classList.add('dark');
                        if (meta) meta.setAttribute('content', '#141518');
                    }
                } catch (e) {
                    document.documentElement.classList.add('dark');
                }
            })();
        </script>

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Monefy') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased bg-white text-slate-800 dark:bg-dark-bg dark:text-slate-100">
        <x-inertia::app />
    </body>
</html>

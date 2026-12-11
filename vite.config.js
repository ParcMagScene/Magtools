import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';

export default defineConfig({
    plugins: [
        laravel({
            input: [
                'resources/css/app.css',
                'resources/js/app.js',
                'resources/js/tools/video/ratio-calculator/ui.js',
                'resources/js/tools/sound/rack-builder/ui.js',
                'resources/js/tools/light/truss-spacing/ui.js',
                'resources/js/tools/light/dmx-patch/ui.js',
                'resources/js/tools/light/bloc/ui.js',
                'resources/js/tools/prep-lists/editor.js',
                'resources/js/tools/video/projection/ui.js',
                'resources/js/tools/video/signal-bandwidth/ui.js',
            ],
            refresh: true,
        }),
    ],
});

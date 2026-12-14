import { defineNuxtConfig } from 'nuxt/config'
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
    compatibilityDate: '2025-07-15',
    srcDir: 'src/',
    ssr: false,
    devtools: { enabled: false },
    modules: ['@pinia/nuxt'],
    components: false,
    css: [
        '@fontsource/be-vietnam-pro/400.css',
        '@fontsource/be-vietnam-pro/500.css',
        '@fontsource/be-vietnam-pro/600.css',
        '~/assets/css/tailwind.css',
        '~/assets/css/editor.css',
    ],
    app: {
        head: {
            title: 'Jun Illustrator',
            htmlAttrs: { lang: 'vi' },
            // Apply the palette before the editor and its canvas load.
            script: [{
                innerHTML: "document.documentElement.classList.toggle('dark', localStorage.getItem('jun-theme-choice') !== 'light')",
            }],
            link: [{ rel: 'icon', href: '/jun.svg' }],
        },
    },
    vite: {
        plugins: [tailwindcss()],
        server: { strictPort: true, watch: { ignored: ['**/src-tauri/**'] } },
        optimizeDeps: { include: ['fabric', 'dompurify', 'idb-keyval', 'vue-sonner', 'reka-ui'] },
    },
})

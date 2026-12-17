// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
    // If the page lives in a subfolder (e.g. example.com/links/), set BASE_PATH=/links/
    // as a repository variable in GitHub. Leave it unset for a site root.
    base: process.env.BASE_PATH || '/',
    build: {
        // Keep CSS and JS in their own files so the Content-Security-Policy
        // can forbid inline styles and scripts.
        inlineStylesheets: 'never',
        assetsInlineLimit: 0,
    },
    devToolbar: { enabled: false },
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
   plugins: [react(), tailwindcss()],

    server: {
        host: "0.0.0.0",

        watch: {
            usePolling: true
        },

        proxy: {
            "/api": {
                target: "http://notion-backend-dev:8000",
                changeOrigin: true,
                rewrite: path => path.replace(/^\/api/, "")
            }
        }
    }
});
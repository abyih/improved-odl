import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import mkcert from "vite-plugin-mkcert";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
	plugins: [react(), mkcert(), tailwindcss()],
	server: {
		https: true,
		proxy: {
			"/api/rests": {
				target: "http://127.0.0.1:8181",
				changeOrigin: true,
				rewrite: (path) => path.replace(/^\/api/, ""),
				timeout: 5000,
				proxyTimeout: 5000,
			},
			// Legacy ODL (Carbon/Nitrogen/Oxygen) uses /restconf/operational/
			"/api/restconf": {
				target: "http://127.0.0.1:8181",
				changeOrigin: true,
				rewrite: (path) => path.replace(/^\/api/, ""),
				timeout: 5000,
				proxyTimeout: 5000,
			},
			// OpenStack Cloud backend (Node.js proxy on port 5000)
			"/api/openstack": {
				target: "http://127.0.0.1:5000",
				changeOrigin: true,
				timeout: 15000,
				proxyTimeout: 15000,
			},
			// Auth backend (Node.js proxy on port 5000)
			"/api/auth": {
				target: "http://127.0.0.1:5000",
				changeOrigin: true,
				timeout: 5000,
				proxyTimeout: 5000,
			},
		},
	},
});

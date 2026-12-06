import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// on my computer the backend runs on port 3000 and React on port 5173.
// the proxy sends /api and /socket.io from 5173 to 3000, so the browser sees one site
// (same as Vercel does on the live site, see vercel.json)
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:3000",
      "/socket.io": { target: "http://localhost:3000", ws: true },
    },
  },
});

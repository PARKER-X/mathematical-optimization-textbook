import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// While you work, Vite serves the React code and passes everything under /api on to FastAPI
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
});

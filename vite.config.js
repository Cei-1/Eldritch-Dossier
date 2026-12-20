import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Rutas relativas: funciona en eldritchdossier.com y en cei-1.github.io/Eldritch-Dossier
  base: "./",
  plugins: [react()],
  build: {
    // "assets/" ya es la carpeta de audio, iconos y capturas (public/assets)
    assetsDir: "app",
  },
});

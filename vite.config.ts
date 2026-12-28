import {defineConfig} from "vitest/config";
import type {Plugin} from "vite";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

/* =====================================================================
   Service worker : on garde le sw.js écrit à la main (règles v18), et la construction
   y injecte la liste des fichiers de l'app + un numéro de version unique.
   ===================================================================== */
function serviceWorker(): Plugin {
  return {
    name: "phono-sw",
    apply: "build",
    generateBundle(_opts, bundle) {
      /* + les polices de l'interface en alphabet latin (les autres alphabets ne se chargent que si besoin) : l'app garde son allure hors ligne */
      /* les salles du musée (un récit par genre) : pas à l'installation, trente genres pèseraient plus lourd que l'app ; chacune est gardée sur le téléphone dès qu'elle est ouverte */
      const room = (f: string) => { const c = bundle[f], ids = c.type === "chunk" ? c.moduleIds : []; return ids.length > 0 && ids.every(m => /[\\/]data[\\/]musee[\\/][a-z]+[\\/]|node_modules[\\/]@cap|app[\\/]native-start/.test(m)); };
      const built = Object.keys(bundle).filter(f => (/\.(js|css)$/.test(f) && !room(f)) || /(inter-tight|jetbrains-mono)-latin(-ext)?-wght-normal-.*\.woff2$/.test(f));
      const shell = ["./", "index.html", ...built, "manifest.webmanifest", "icon-192.png", "apple-touch-icon.png", "favicon.svg",
        "tex/earth-day.jpg", "tex/earth-night.jpg", "tex/earth-ocean.png", "geo/countries-110m.json"];
      const build = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
      const tpl = readFileSync(new URL("./src/sw.js", import.meta.url), "utf8");
      if (!tpl.includes("= __SHELL__, BUILD = __BUILD__;")) throw new Error("sw.js : marqueurs __SHELL__ / __BUILD__ introuvables");
      const code = tpl.replace("= __SHELL__, BUILD = __BUILD__;", `= ${JSON.stringify(shell)}, BUILD = ${JSON.stringify(build)};`);
      this.emitFile({type: "asset", fileName: "sw.js", source: code});
    }
  };
}

/* =====================================================================
   TUNEAWAY+ : version d'essai (site) ou appli iPhone (APPLI=1).
   Site : mémoire à part (isolate.js, avant tout autre script), pas de référencement, nom distinct sur l'écran d'accueil.
   Appli : sa propre mémoire de toute façon, donc ni isolement ni service worker.
   ===================================================================== */
const APPLI = process.env.APPLI === "1";
function plus(): Plugin {
  return {
    name: "tuneaway-plus",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        if (APPLI) return html;
        const iso = readFileSync(new URL("./src/app/isolate.js", import.meta.url), "utf8");
        if (!html.includes('<meta charset="utf-8">')) throw new Error("index.html : repère introuvable");
        return html.replace('<meta charset="utf-8">', () => '<meta charset="utf-8">\n<meta name="robots" content="noindex">\n<script>\n' + iso + "</script>")
          .replace('apple-mobile-web-app-title" content="Tuneaway"', 'apple-mobile-web-app-title" content="Tuneaway+"').replace("<title>Tuneaway", "<title>Tuneaway+");
      }
    }
  };
}

export default defineConfig({
  base: "./",                    // chemins relatifs : marche sur /vinyle/ comme sur /vinyle/next/
  build: {target: "es2020", outDir: APPLI ? "dist-app" : "dist", emptyOutDir: true, assetsInlineLimit: 0,
    /* le catalogue (artistes, liens, pays) à part : il change rarement, donc une mise à jour de l'app ne le retélécharge pas (moitié du poids) */
    rolldownOptions: {output: {codeSplitting: {groups: [{name: "artistes", test: /src[\\/]data[\\/]mondial-(artistes|liens|popularite)/}, {name: "catalogue", test: /src[\\/]data[\\/](mondial-|countries)|node_modules[\\/]d3-/}]}}}},
  plugins: APPLI && !process.env.AVEC_SW ? [plus()] : [serviceWorker(), plus()],
  test: {
    alias: [{find: /^.*\/data\/artistes$/, replacement: fileURLToPath(new URL("./tests/fixtures/artistes-sync.ts", import.meta.url))}],
    environment: "happy-dom",
    environmentOptions: {happyDOM: {url: "https://tuneaway.github.io/"}},
    include: ["tests/**/*.test.ts"],
    restoreMocks: true
  }
});

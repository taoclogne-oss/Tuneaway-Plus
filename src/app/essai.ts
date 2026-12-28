/* =====================================================================
   ESSAI AUTOMATIQUE DANS L'APPLI IPHONE (VITE_ESSAI=1, .github/workflows/iphone.yml) — jamais dans la version livrée.
   Rejoue les gestes importants dans le vrai emballage et écrit ce qu'il trouve dans les fichiers de l'appli (essai.json). Ne crée aucun compte, ne publie rien.
   ===================================================================== */
import {Directory, Encoding, Filesystem} from "@capacitor/filesystem";
import {PontPlayer} from "./pont";
import {NATIVE} from "./native";
import {followIcon, keepCopy, share} from "./native-start";
import {setLogo} from "../core/logo";
import {signIn} from "../features/account/account";
import {mountCaptcha} from "../features/account/captcha";
import {RELAY_FN} from "../services/discogs";
import {openPlus} from "../features/plus/ui-plus";

type App = {P: {state: string; al?: {t: string; a: string}; tracks: {yt?: string | null}[]}; go: (v: string) => void; SET: Record<string, unknown>};
const W = (ms: number) => new Promise(r => setTimeout(r, ms)), $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q);
const out: Record<string, unknown>[] = [], t0 = Date.now(), base = {path: "essai.json", directory: Directory.Documents, encoding: Encoding.UTF8};
const save = (done = false) => ((window as unknown as {__essai: unknown}).__essai = out, NATIVE ? Filesystem.writeFile({...base, data: JSON.stringify({done, out}, null, 1)}) : Promise.resolve(console.log(JSON.stringify(out)))).catch(() => {});
const until = async (f: () => unknown, ms: number) => { const a = Date.now(); while (Date.now() - a < ms) { if (f()) return Date.now() - a; await W(100); } return -1; };
async function step(name: string, f: () => Promise<unknown>) {
  const at = Math.round((Date.now() - t0) / 1000); out.push({name, at, r: "en cours"}); await save();
  let r: unknown; try { r = await Promise.race([f(), W(75000).then(() => "TROP LONG")]); } catch (e) { r = "ERREUR " + ((e as Error)?.message || e); } out[out.length - 1].r = r; await save();
}
/** la machine prend une photo de l'écran avant qu'on continue (elle répond en écrivant ok.txt) */
let nb = 0;
async function photo(name: string) {
  const id = String(++nb).padStart(2, "0") + "-" + name; if (!NATIVE) return; await Filesystem.writeFile({...base, path: "photo.txt", data: id}).catch(() => {});
  const a = Date.now(); while (Date.now() - a < 25000) { const r = await Filesystem.readFile({...base, path: "ok.txt"}).catch(() => null); if (r && String(r.data).trim() === id) return; await W(400); }
}
const tap = (q: string, txt?: string) => { const b = [...document.querySelectorAll<HTMLElement>(q)].find(x => x.offsetWidth > 0 && (!txt || (x.textContent || "").includes(txt))); if (!b) throw new Error("absent : " + q + " " + (txt || "")); b.click(); };

export async function essai() {
  const A = (window as unknown as {__app: App}).__app, bugs: string[] = []; window.addEventListener("error", e => bugs.push(e.message)); window.addEventListener("unhandledrejection", e => bugs.push(String((e.reason as Error)?.message || e.reason)));
  if (!localStorage.getItem("ph17:onboarding")) {      // premier passage : l'accueil, puis on repart comme une personne déjà installée, en français
    await W(3000); await photo("accueil"); localStorage.setItem("ph17:onboarding", JSON.stringify({seen: true, at: 1, install: "later", tour: "skipped"})); localStorage.setItem("ph17:lang", '"fr"'); location.reload(); return;
  }
  await W(2500);
  await step("appareil", async () => { const g = document.createElement("canvas").getContext("webgl2"), s = getComputedStyle(document.documentElement);
    return {adresse: location.href, sur: isSecureContext, ios: navigator.userAgent, ecran: innerWidth + "x" + innerHeight, haut: s.getPropertyValue("--st"), webgl: !!g, camera: !!navigator.mediaDevices?.getUserMedia, presse: !!navigator.clipboard, police: document.fonts.check('16px "Inter Tight Variable"'), partage: navigator.share === share}; });
  await W(4000);
  await step("atlas", async () => ({globe: !!$("#v-atlas canvas"), langue: document.documentElement.lang}));
  await photo("atlas");
  await step("bac (Apple)", async () => { tap("#tabs button", "Bac"); const ms = await until(() => document.querySelectorAll("#v-bac .bin img").length >= 3, 25000); await W(2500); await photo("bac"); return {pochettes: document.querySelectorAll("#v-bac .bin img").length, ms}; });
  await step("platine : extrait Apple", async () => { tap(".crow .big", "Sortir"); await until(() => A.P.tracks?.length && A.P.state === "ready", 15000); await W(600); tap(".pp"); const ms = await until(() => A.P.state === "playing", 25000), au = [...document.querySelectorAll("audio")]; await W(3500); await photo("platine"); return {ms, etat: A.P.state, disque: A.P.al?.a + " · " + A.P.al?.t, temps: $(".tt")?.textContent, barre: $("#v-deck")?.textContent?.match(/0:\d\d/)?.[0], audio: au.map(x => x.currentTime)}; });
  await step("shop : recherche + Discogs", async () => { tap("#tabs button", "Shop"); await W(700); const i = $<HTMLInputElement>("#v-shop input")!; i.value = "daft punk discovery"; i.dispatchEvent(new Event("input", {bubbles: true})); const ms = await until(() => document.querySelector("#v-shop .lrow"), 15000); await W(1500);
    const r = await fetch(RELAY_FN + "/releases/249504").then(async x => x.status + " " + (await x.text()).slice(0, 60)).catch(e => "bloqué : " + e.message); await photo("shop"); return {resultats: document.querySelectorAll("#v-shop .lrow").length, ms, discogs: r}; });
  await step("autres sources", async () => Object.fromEntries(await Promise.all(([["wikipedia", "https://fr.wikipedia.org/api/rest_v1/page/summary/Jazz"], ["musicbrainz", "https://musicbrainz.org/ws/2/release-group?query=discovery&limit=1&fmt=json"], ["wikidata", "https://www.wikidata.org/w/api.php?action=wbsearchentities&search=jazz&language=fr&format=json&origin=*"]] as const).map(async ([n, u]) => [n, await fetch(u).then(r => r.status).catch(e => "bloqué : " + e.message)]))));
  await step("YouTube", async () => {
    const box = document.createElement("div"); box.style.cssText = "position:fixed;left:20px;top:140px;width:320px;height:200px;z-index:99;background:#000"; box.appendChild(document.createElement("div")); document.body.appendChild(box);
    const seen: unknown[] = []; let ready = false; const p = new PontPlayer(box.firstElementChild as HTMLElement, {playerVars: {controls: 0, rel: 0}, events: {onReady: () => { ready = true; }, onStateChange: e => seen.push(e.data), onError: e => seen.push("erreur " + e.data), onAutoplayBlocked: () => seen.push("bloqué")}});
    const a = await until(() => ready, 15000); const videos: Record<string, unknown> = {}; let b = -1;
    for (const v of ["M7lc1UVf-VE", "jNQXAC9IVRw", "aqz-KE-bpKQ", "FGBhQbmPwH8"]) { seen.length = 0; p.loadVideoById({videoId: v}); b = await until(() => p.getCurrentTime() > 2 || seen.some(x => String(x).startsWith("erreur")), 12000); videos[v] = p.getCurrentTime() > 2 ? "joue" : seen.slice(); if (videos[v] === "joue") break; }
    await photo("youtube"); const r = {pret: a, son: b, videos, temps: p.getCurrentTime(), duree: p.getDuration(), etats: seen}; p.destroy(); box.remove(); return r; });
  await step("compte : anti-robot + Supabase", async () => {
    const box = document.createElement("div"); document.body.appendChild(box); const codes: unknown[] = []; window.addEventListener("message", e => { if (e.data?.pont === "robot" && e.data.k !== "size") codes.push(e.data.k + (e.data.code ? " " + e.data.code : "")); }); const c = mountCaptcha(box), tok = await c.token(), r = await signIn("essai@example.com", "mot-de-passe-faux", tok); box.remove(); return {jeton: tok ? tok.length : null, codes, reponse: r}; });
  await step("musée", async () => { tap("#tabs button", "Atlas"); await W(600); tap(".dock-musee"); const ms = await until(() => document.querySelectorAll(".mu-card").length > 40, 12000); await W(3500); await photo("musee"); return {ms, cartes: document.querySelectorAll(".mu-card").length, plus: document.querySelectorAll(".mu-card .plusb").length, images: [...document.querySelectorAll<HTMLImageElement>(".mu-card img")].filter(i => i.naturalWidth > 0).length}; });
  await step("page Tuneaway+", async () => { openPlus(); await W(1500); await photo("plus"); const n = document.querySelectorAll(".plus-plan").length; tap(".plus-x"); return {formules: n}; });
  await step("copie de secours", async () => { await keepCopy(); const {data} = await Filesystem.readFile({path: "tuneaway-secours.json", directory: Directory.Library, encoding: Encoding.UTF8}); return {taille: String(data).length}; });
  await step("icône de l'écran d'accueil", async () => { setLogo("noir-nuance"); void followIcon(); await W(2500); await photo("icone"); return "voir l'image"; });
  await step("partage", async () => { void share({title: "Tuneaway", text: "Essai", url: "https://tuneaway.github.io/"}).catch(e => bugs.push("partage : " + e.message)); await W(2500); await photo("partage"); return "voir l'image"; });
  out.push({name: "erreurs de la page", r: bugs}); await save(true);
}

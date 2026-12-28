/* =====================================================================
   APPLI IPHONE : ce que le site ne peut pas faire tout seul dans l'emballage. Chargé seulement dans l'appli (main.ts).
   · Partager : la feuille de partage d'iOS, avec les images.  · Icône de l'écran d'accueil : elle suit le logo choisi.
   · Copie de secours : iOS peut vider la mémoire d'une page ; tes données sont aussi rangées dans les fichiers de l'appli (sauvegardés par iCloud).
   · Retour de Discogs : « tuneaway:// » rouvre l'appli.
   ===================================================================== */
import {registerPlugin} from "@capacitor/core";
import {App} from "@capacitor/app";
import {Share} from "@capacitor/share";
import {Directory, Encoding, Filesystem} from "@capacitor/filesystem";
import {SET, crates, exportData, importData} from "../core/store";
import {currentLogo} from "../core/logo";
import {LOGO_DEFAULT} from "../design/logo-art";

const Icone = registerPlugin<{set(o: {name: string}): Promise<void>; get(): Promise<{name: string}>}>("Icone");
const FILE = "tuneaway-secours.json", at = {path: FILE, directory: Directory.Library};
const b64 = (b: Blob) => new Promise<string>((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => ko(r.error); r.readAsDataURL(b); });

/** navigator.share de l'appli : mêmes règles que celui du navigateur (AbortError si la personne ferme la feuille) */
export async function share(d: ShareData = {}) {
  const files: string[] = [];
  for (const f of d.files || []) files.push((await Filesystem.writeFile({path: f.name.replace(/[^\w.-]+/g, "-"), directory: Directory.Cache, data: await b64(f)})).uri);
  try { await Share.share({...(d.title ? {title: d.title} : {}), ...(d.text ? {text: d.text} : {}), ...(d.url ? {url: d.url} : {}), ...(files.length ? {files} : {})}); }
  catch (e) { throw /cancel/i.test(String((e as Error)?.message || e)) ? new DOMException("fermé", "AbortError") : e; }
}
let last = "";
export async function keepCopy() { try { const s = JSON.stringify(exportData()); if (s === last) return; await Filesystem.writeFile({...at, data: s, encoding: Encoding.UTF8}); last = s; } catch (e) { /* plus de place : la mémoire normale reste */ } }
/** mémoire vidée par iOS (aucune donnée) alors qu'une copie existe : on la remet */
async function rescue(): Promise<boolean> {
  if (localStorage.getItem("ph17:onboarding") || crates().length || Object.keys(SET).length > 0) return false;
  try { const {data} = await Filesystem.readFile({...at, encoding: Encoding.UTF8}); return importData(JSON.parse(String(data))) > 0; } catch (e) { return false; }
}
let icon = "";
/** l'icône de l'écran d'accueil : iOS prévient lui-même la personne du changement */
export async function followIcon() { const id = currentLogo(); if (id === icon) return; icon = id; try { const want = id === LOGO_DEFAULT ? "" : id; if ((await Icone.get()).name !== want) await Icone.set({name: want}); } catch (e) { /* ancien iPad… */ } }

export async function startNative() {
  try { Object.defineProperty(navigator, "share", {configurable: true, value: share}); Object.defineProperty(navigator, "canShare", {configurable: true, value: () => true}); } catch (e) { /* */ }
  if (await rescue()) { location.reload(); return; }
  document.documentElement.classList.add("appli");
  void App.addListener("pause", () => { void keepCopy(); });
  document.addEventListener("tuneaway-logo", () => void followIcon());
  setTimeout(() => void keepCopy(), 20000);
}

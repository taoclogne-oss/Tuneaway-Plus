/* =====================================================================
   TUNEAWAY+ : le droit de cette personne, gardé sur l'appareil.
   · Clé « ph17auth:plus » : hors des clés « ph17: », donc jamais dans une sauvegarde exportée ni dans la copie du compte
     (sinon il suffirait d'envoyer son fichier à un ami).
   · Dans l'appli iPhone, Apple dit à chaque ouverture ce qui est payé (till.ts) : cette copie ne sert qu'hors ligne.
   ===================================================================== */
import {SET, crates, saveSet} from "../../core/store";
import {LOGO_DEFAULT} from "../../design/logo-art";
import {applyLogo} from "../../core/logo";
import {VINYL_DEFAULT, applyVinyl, loadVinyl, saveVinyl} from "../platine/vinyl-style";
import {keepLook, lookFor, ttModel} from "../platine/models";
import {active, allowed, cleanRight, type Right, type Want} from "./rules";

export const KEY = "ph17auth:plus";
const read = (): Right | null => { try { return cleanRight(JSON.parse(localStorage.getItem(KEY) || "null")); } catch (e) { return null; } };
let mine: Right | null = read();
const subs = new Set<() => void>();
/** prévenu quand on passe à Plus, ou qu'on le quitte */
export const onPlus = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export const right = () => mine;
export const isPlus = () => active(mine);
export const isFounder = () => isPlus() && mine!.kind === "fondateur";
export const can = (w: Want) => allowed(w, mine);
export const canCrate = () => can({t: "crate", n: crates().length});

export function setRight(r: Right | null) {
  const was = isPlus(), had = !!mine; mine = r ? cleanRight(r) : null;
  try { if (mine) localStorage.setItem(KEY, JSON.stringify(mine)); else localStorage.removeItem(KEY); } catch (e) { /* mémoire pleine : le droit vaut jusqu'à la fermeture */ }
  if ((was || had) && !isPlus()) backToFree();
  subs.forEach(f => { try { f(); } catch (e) { /* */ } });
}
/** fin de Plus : les apparences réservées reviennent à celles d'origine. Rien n'est effacé : playlists, lectures et collection restent. */
export function backToFree() {
  if (!can({t: "deck", id: ttModel(SET)})) delete SET.ttModel;
  const l = lookFor(SET); if (!can({t: "mat", id: l.mat})) keepLook(SET, ttModel(SET), {color: l.color === "noyer" ? "noir" : l.color, mat: "mat"});
  for (const k of ["logo", "logoNext"]) if (typeof SET[k] === "string" && !can({t: "logo", id: SET[k] as string})) SET[k] = LOGO_DEFAULT;
  saveSet(); applyLogo();
  if (!can({t: "vinyl", id: loadVinyl().finish})) { saveVinyl({...VINYL_DEFAULT}); applyVinyl(); }
}
/** à l'ouverture : un abonnement arrivé à sa fin pendant que l'appli était fermée */
export function checkEnd() { if (mine && !isPlus()) setRight(null); }

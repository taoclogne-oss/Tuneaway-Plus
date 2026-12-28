/* =====================================================================
   TUNEAWAY+ : le droit de cette personne, gardé sur l'appareil.
   · Clé « ph17auth:plus » : hors des clés « ph17: », donc jamais dans une sauvegarde exportée ni dans la copie du compte
     (sinon il suffirait d'envoyer son fichier à un ami).
   · Dans l'appli iPhone, Apple dit à chaque ouverture ce qui est payé (till.ts) : cette copie ne sert qu'hors ligne.
   ===================================================================== */
import {crates} from "../../core/store";
import {setGuard} from "../../core/guard";
import {applyLogo} from "../../core/logo";
import {applyVinyl} from "../platine/vinyl-style";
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
setGuard((t, id) => can({t, id}));     // ce qui est réservé ne se porte pas sans le droit (core/guard.ts)
export const canCrate = () => can({t: "crate", n: crates().length});

export function setRight(r: Right | null) {
  mine = r ? cleanRight(r) : null;
  try { if (mine) localStorage.setItem(KEY, JSON.stringify(mine)); else localStorage.removeItem(KEY); } catch (e) { /* mémoire pleine : le droit vaut jusqu'à la fermeture */ }
  applyLogo(); applyVinyl();
  subs.forEach(f => { try { f(); } catch (e) { /* */ } });
}
/* Fin de Plus : rien n'est effacé. Playlists et collection restent ; les apparences réservées ne s'affichent plus, et reviennent si la personne reprend Plus. */
/** à l'ouverture : un abonnement arrivé à sa fin pendant que l'appli était fermée ; l'achat pour de faux de la version d'essai, lui, ne dure que jusqu'à la fermeture (sinon on teste débloqué sans le savoir) */
export function checkEnd() { if (mine && (mine.test || !isPlus())) setRight(null); }

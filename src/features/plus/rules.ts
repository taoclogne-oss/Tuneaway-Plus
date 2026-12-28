/* =====================================================================
   TUNEAWAY+ : ce qui est gratuit, ce qui est dans Plus (choix de Tao, 28/12/2026). Calcul pur, testé (tests/plus.test.ts).
   Principe : toutes les fonctions marchent pour tout le monde, seule la QUANTITÉ change. Une liste fixe, pas de compteur par mois.
   JAMAIS limité, parce que les règles des services l'interdisent : le Shop, le scanner, les prix et l'import (Discogs), les extraits (Apple),
   les morceaux entiers (YouTube). Donc ni l'Atlas, ni le Bac, ni le Défi, ni l'Avion, ni la Découverte ne passent par ici.
   Tout ce qui sera ajouté plus tard (platine, matière, genre du musée) est dans Plus tant qu'on ne l'écrit pas ici.
   ===================================================================== */
import type {Worn} from "../../core/guard";

export const FREE_TOURS: readonly string[] = ["rock", "hiphop", "jazz", "reggae", "electro"];
export const FREE_BRIEFS: readonly string[] = [
  "trapmusic", "thrash", "ska", "bachata", "rockabilly", "mariachi", "emo", "dancehall", "bebop", "merengue",
  "progressiverock", "britpop", "triphop", "trance", "dubstep", "eurodance", "glamrock", "italodisco", "yeye",
  "kizomba", "kuduro", "coupedecale", "morna", "mbalax",
  "qawwali", "bhangra", "cantopop", "enka", "trot", "gamelan"
];
export const FREE_DECKS: readonly string[] = ["ref", "dj"];
/** l'aluminium est dans Plus (Tao, 28/12) : sans Plus, l'Audiophile, d'origine en aluminium graphite, se montre en graphite mat (models.ts, lookFor) */
export const FREE_MATS: readonly string[] = ["mat", "laque"];
export const FREE_VINYLS: readonly string[] = ["classic", "opaque", "split"];
export const FREE_LOGO_COLORS: readonly string[] = ["orange", "noir", "blanc"];
export const FREE_LOGO_STYLES: readonly string[] = ["uni", "nuance"];
/** couleur de l'appli : l'orange, et lui seul (choix de Tao, 28/12) */
export const FREE_ACCENTS: readonly string[] = ["orange"];
export const FREE_CRATES = 5;
/** le disque réservé aux Fondateurs */
export const FOUNDER_VINYL = "sun";

export type Kind = "mois" | "an" | "fondateur";
/** le droit acheté ; end = fin de la période payée (absent : à vie) ; test = achat pour de faux de la version d'essai */
export interface Right { kind: Kind; at: number; end?: number | null; test?: boolean }

export function cleanRight(x: unknown): Right | null {
  const o = (x && typeof x === "object" ? x : {}) as Partial<Right>;
  if (o.kind !== "mois" && o.kind !== "an" && o.kind !== "fondateur" || typeof o.at !== "number" || !isFinite(o.at)) return null;
  const end = o.kind === "fondateur" ? null : typeof o.end === "number" && isFinite(o.end) ? o.end : 0;   // un abonnement sans date de fin ne vaut rien
  return {kind: o.kind, at: o.at, end, ...(o.test ? {test: true} : {})};
}
export const active = (r: Right | null, now = Date.now()) => !!r && (r.kind === "fondateur" || (r.end || 0) > now);

/** ce qu'on veut utiliser */
export type Want = {t: "tour" | "brief" | Worn; id: string} | {t: "crate"; n: number};
/** gratuit ? Ce qui porte l'étiquette « Plus » est fermé en entier : pas de premier chapitre offert, et ce qui a été lu avec Plus se referme avec lui (Tao, 28/12). */
export function isFree(w: Want): boolean {
  switch (w.t) {
    case "tour": return FREE_TOURS.includes(w.id);
    case "brief": return FREE_BRIEFS.includes(w.id);
    case "accent": return FREE_ACCENTS.includes(w.id);
    case "deck": return FREE_DECKS.includes(w.id);
    case "mat": return FREE_MATS.includes(w.id);
    case "vinyl": return FREE_VINYLS.includes(w.id);
    case "logo": { const [c, s] = w.id.split("-"); return FREE_LOGO_COLORS.includes(c) && FREE_LOGO_STYLES.includes(s); }
    case "crate": return w.n < FREE_CRATES;
  }
}
/** permis avec ce droit ? Le disque des Fondateurs n'est qu'à eux. */
export const allowed = (w: Want, r: Right | null, now = Date.now()) => w.t === "vinyl" && w.id === FOUNDER_VINYL ? active(r, now) && r!.kind === "fondateur" : isFree(w) || active(r, now);

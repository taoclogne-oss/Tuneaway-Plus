/* =====================================================================
   TUNEAWAY+ : la page de l'offre, l'étiquette « Plus » et la ligne des Réglages.
   · La page ne s'ouvre QUE si la personne touche quelque chose de réservé, ou la ligne des Réglages. Jamais toute seule à l'ouverture.
   · Écran à part, au-dessus de tout : la fiche ou la salle du musée d'où l'on vient reste en place dessous.
   · Obligatoire chez Apple (règle 3.1.2) et dans la loi française : prix, durée, renouvellement, prix après l'essai, résiliation, conditions, confidentialité, restaurer.
   ===================================================================== */
import "./plus.css";
import {el, btn, svgBtn, ICON, toast} from "../../core/dom";
import {fmtDate, fmtEur, nb, t as T, tk} from "../../i18n/i18n";
import {CARDS} from "../../data/musee";
import {BRIEFS} from "../../data/musee/courts/liste";
import {LOGO_IDS} from "../../design/logo-art";
import {ACCENTS} from "../../design/accents";
import {TT_MODELS} from "../platine/models";
import {TT_MATS} from "../platine/finish";
import {FINISHES} from "../platine/vinyl-style";
import {FOUNDER_VINYL, FREE_ACCENTS, FREE_BRIEFS, FREE_CRATES, FREE_DECKS, FREE_LOGO_COLORS, FREE_LOGO_STYLES, FREE_MATS, FREE_TOURS, FREE_VINYLS, type Kind, type Want} from "./rules";
import {can, isFounder, isPlus, onPlus, right, setRight} from "./plus";
import {PRICES, till, type Offer} from "./till";

const wants = new WeakMap<HTMLElement, Want>();
/** l'étiquette posée sur ce qui est réservé ; rien si la personne y a droit. Elle suit le droit toute seule : jamais « Plus » sur quelque chose d'ouvert. */
export function tag(w: Want, host: HTMLElement): HTMLElement {
  wants.set(host, w); host.classList.add("plusw"); host.querySelector(":scope>.plusb")?.remove();
  if (can(w)) return host;
  const founder = w.t === "vinyl" && w.id === FOUNDER_VINYL, x = el("em", "plusb" + (founder ? " f" : ""), founder ? T("Fondateur") : "Plus"); host.classList.add("plusl"); host.appendChild(x); return host;
}
onPlus(() => document.querySelectorAll<HTMLElement>(".plusw").forEach(h => { const w = wants.get(h); if (w) tag(w, h); }));
/** permis : go() tout de suite ; réservé : la page Tuneaway+, puis go() si la personne la prend */
export function gate(w: Want, go: () => void, look?: () => {name: string; pic?: HTMLElement | null}) {
  if (can(w)) { go(); return; }
  openPlus({look: look?.(), founder: w.t === "vinyl" && w.id === FOUNDER_VINYL, then: () => { if (can(w)) go(); }});
}

/** [titre, gratuit, avec Plus] */
const GAINS = (): [string, number, number | null][] => [
  [T("Grands parcours du Musée"), FREE_TOURS.length, CARDS.length],
  [T("Histoires courtes"), FREE_BRIEFS.length, BRIEFS.length],
  [T("Platines"), FREE_DECKS.length, TT_MODELS.length],
  [T("Matériaux"), FREE_MATS.length, TT_MATS.length],
  [T("Styles de disque"), FREE_VINYLS.length, FINISHES.filter(f => f[0] !== FOUNDER_VINYL).length],
  [T("Logos"), FREE_LOGO_COLORS.length * FREE_LOGO_STYLES.length, LOGO_IDS.length],
  [T("Couleurs de l'appli"), FREE_ACCENTS.length, ACCENTS.length],
  [T("Playlists"), FREE_CRATES, null]
];
const NAMES: Record<Kind, string> = {an: tk("Un an"), mois: tk("Un mois"), fondateur: tk("Fondateur")};
const priceOf = (o: Offer) => o.price || fmtEur(PRICES[o.kind]);
const under = (o: Offer) => o.kind === "fondateur" ? T("Une seule fois, à vie") : o.trial ? T("{0} jours gratuits, puis {1} par an", {0: o.trial, 1: priceOf(o)}) : o.kind === "an" ? T("Renouvelé chaque année") : T("Renouvelé chaque mois");

let layer: HTMLElement | null = null;
export const plusOpen = () => !!layer;
export function openPlus(o: {look?: {name: string; pic?: HTMLElement | null}; founder?: boolean; then?: () => void} = {}) {
  if (layer) return;
  const w = el("section", "plusp"), body = el("div", "plus-body"), foot = el("div", "plus-foot"), before = document.activeElement as HTMLElement | null; layer = w;
  w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "Tuneaway+");
  const host = document.getElementById("app") || document.body, under2 = [...host.children].filter((n): n is HTMLElement => n instanceof HTMLElement && !n.inert && n.id !== "toast"); under2.forEach(n => { n.inert = true; });
  const close = () => { if (layer !== w) return; layer = null; w.remove(); under2.forEach(n => { n.inert = false; }); window.removeEventListener("keydown", key, true); before?.focus?.({preventScroll: true}); };
  const key = (e: KeyboardEvent) => { if (e.key !== "Escape") return; e.preventDefault(); e.stopImmediatePropagation(); close(); };
  window.addEventListener("keydown", key, true);        // window : passe avant tous les écrans du dessous, même pour le bouton « Retour » d'Android
  const top = el("header", "plus-top"); top.append(svgBtn("ib plus-x", ICON.x, T("Fermer"), close)); w.append(top, body, foot);

  const t = till();
  if (o.look) { const d = el("div", "plus-look"); if (o.look.pic) { const p = el("div", "plus-pic"); p.setAttribute("aria-hidden", "true"); p.appendChild(o.look.pic); d.appendChild(p); } d.appendChild(el("b", "", o.look.name)); body.appendChild(d); }
  const h = el("h1", "", "Tuneaway+"); h.tabIndex = -1; body.appendChild(h);
  const gains = el("div", "plus-gains"); gains.setAttribute("role", "table"); gains.setAttribute("aria-label", "Tuneaway+");
  const line = (cls: string, a: string, b: string, c: string, head = false) => { const r = el("div", cls); r.setAttribute("role", "row"); [a, b, c].forEach((x, i) => { const s = el(i === 2 ? "b" : "span", "", x); s.setAttribute("role", head ? "columnheader" : i ? "cell" : "rowheader"); r.appendChild(s); }); gains.appendChild(r); };
  line("plus-gh", "", T("Gratuit"), "Plus", true); GAINS().forEach(([n, a, b]) => line("", n, String(a), b === null ? T("Sans limite") : String(b)));
  body.appendChild(gains);

  let pick: Kind = o.founder ? "fondateur" : "an", offers: Offer[] = [], busy = false;
  const plans = el("div", "plus-plans"), extra = el("div", "plus-extra"), small = el("p", "plus-small"), go = btn("big cop", "", () => void buy()); plans.setAttribute("role", "radiogroup"); plans.setAttribute("aria-label", T("Formule"));
  const draw = () => {
    plans.replaceChildren(...offers.map(x => { const on = x.kind === pick, b = btn("plus-plan" + (on ? " on" : ""), null, () => { pick = x.kind; draw(); plans.querySelector<HTMLElement>(".on")?.focus({preventScroll: true}); }), d = el("span"); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(on)); d.append(el("b", "", T(NAMES[x.kind])), el("i", "", nb(under(x)))); b.append(d, el("strong", "", priceOf(x))); return b; }));
    const x = offers.find(y => y.kind === pick); go.disabled = !x || busy; if (!x) return;
    extra.replaceChildren(...(pick === "fondateur" ? [el("span", "", T("Tout Tuneaway+, à vie")), el("span", "", T("Le badge Fondateur sur ton profil")), el("span", "", T("Le disque Fondateur, réservé aux Fondateurs"))] : [])); extra.hidden = pick !== "fondateur";
    /* la loi demande un bouton qui dit clairement qu'on paie */
    go.textContent = x.trial ? T("Commencer l'essai gratuit") : pick === "fondateur" ? T("Acheter pour {0}", {0: priceOf(x)}) : T("S'abonner pour {0}", {0: priceOf(x)});
    small.textContent = nb(t.test ? T("Version d'essai : aucun paiement, aucune carte demandée.") : pick === "fondateur" ? T("Payé une seule fois, avec ton compte Apple.")
      : (x.trial ? T("Gratuit {0} jours, puis {1} par an.", {0: x.trial, 1: priceOf(x)}) + " " : "") + T("Payé avec ton compte Apple. Renouvelé tout seul, sauf si tu arrêtes au moins 24 heures avant la fin. Tu arrêtes quand tu veux dans les réglages de ton iPhone."));
  };
  const done = (r: Parameters<typeof setRight>[0]) => { setRight(r); if (!isPlus()) return false; toast(r?.kind === "fondateur" ? T("Bienvenue parmi les Fondateurs") : T("Tuneaway+ est à toi")); close(); o.then?.(); return true; };
  const buy = async () => { if (busy) return; busy = true; go.disabled = true; try { const r = await t.buy(pick); if (r) done(r); } catch (e) { toast(T("L'achat n'a pas marché. Rien n'a été payé.")); } busy = false; if (layer === w) draw(); };
  const back = btn("lnk", T("Restaurer mes achats"), async () => { try { const r = await t.restore(true); if (!r || !done(r)) toast(T("Aucun achat trouvé")); } catch (e) { toast(T("Ça n'a pas marché. Réessaie.")); } });
  const legal = (page: "terms" | "privacy", name: string) => btn("lnk", name, () => { close(); void import("../legal/legal").then(m => m.openLegal(page)); });
  const links = el("div", "plus-links"); links.append(back, legal("terms", T("Conditions")), legal("privacy", T("Confidentialité")));
  body.append(plans, extra, small, links); foot.appendChild(go); go.disabled = true;
  host.appendChild(w); h.focus({preventScroll: true});
  void t.offers().then(x => { offers = x; if (!offers.some(y => y.kind === pick) && offers[0]) pick = offers[0].kind; if (!offers.length) throw new Error("vide"); draw(); }).catch(() => { small.textContent = T("Les prix n'arrivent pas : vérifie ta connexion."); });
}

/** badge du profil */
export const founderBadge = () => (isFounder() ? el("span", "plusb f", T("Fondateur")) : null);

/** Réglages : une ligne, tout en haut ; elle suit le droit même s'il change ailleurs dans la page (un cadenas touché plus bas) */
export function drawPlus(b: HTMLElement, redraw: () => void) {
  const d = el("button", "plus-row"), sub = el("i"), act = el("strong"), t = el("span"); d.type = "button";
  t.append(el("b", "", "Tuneaway+"), sub); d.append(t, act);
  const paint = () => {
    const r = isPlus() ? right() : null;
    sub.textContent = !r ? T("Tout le Musée, toutes les platines, tous les disques") : r.test ? T("Essai : jusqu'à la fermeture") : r.kind === "fondateur" ? T("Fondateur, à vie") : T("Jusqu'au {0}", {0: fmtDate(new Date(r.end!), {day: "numeric", month: "long", year: "numeric"})});
    act.textContent = !r ? T("Découvrir") : r.test ? T("Repasser en gratuit") : r.kind === "fondateur" ? T("Merci") : T("Gérer");
  };
  d.addEventListener("click", () => {
    const r = isPlus() ? right() : null;
    if (!r) openPlus({then: redraw});
    else if (r.test) { setRight(null); toast(T("Retour au gratuit")); redraw(); }
    else if (r.kind !== "fondateur") void till().manage();
  });
  const off = onPlus(() => { if (d.isConnected) paint(); else off(); });
  paint(); b.appendChild(d);
}
export {onPlus};

/* =====================================================================
   LA CAISSE : où l'on paie Tuneaway+.
   · Version d'essai (site) : une caisse POUR DE FAUX. Aucun paiement, aucune carte, rien n'est envoyé nulle part.
   · Appli iPhone : l'achat intégré d'Apple (StoreKit 2, module libre @capgo/native-purchases). Obligatoire chez Apple (règle 3.1.1).
     Apple garde le moyen de paiement, gère l'essai, le renouvellement, la résiliation et le remboursement ; Tuneaway ne voit aucune carte.
   · APPLE_READY reste « false » tant que les trois produits n'existent pas dans App Store Connect (compte développeur de Tao).
   ===================================================================== */
import {NATIVE} from "../../app/native";
import {setRight} from "./plus";
import {active, type Kind, type Right} from "./rules";

export const APPLE_READY = false;
export const PRODUCTS: Record<Kind, string> = {mois: "tuneaway.plus.mois", an: "tuneaway.plus.an", fondateur: "tuneaway.plus.fondateur"};
/** prix en euros, montrés tant qu'Apple n'a pas donné les siens (Apple les donne dans la monnaie de chaque pays) */
export const PRICES: Record<Kind, number> = {mois: 2.49, an: 19.99, fondateur: 39.99};
export const TRIAL_DAYS = 7;
const DAY = 864e5;

export interface Offer { kind: Kind; /** prix écrit par le magasin ; absent : prix de PRICES */ price?: string; /** jours d'essai auxquels CETTE personne a droit */ trial: number }
export interface Till {
  readonly test: boolean;
  offers(): Promise<Offer[]>;
  /** null = la personne a annulé */
  buy(k: Kind): Promise<Right | null>;
  /** ce qui est déjà payé avec cet identifiant Apple */
  restore(ask: boolean): Promise<Right | null>;
  manage(): Promise<void>;
}
const OFFERS = (): Offer[] => [{kind: "an", trial: TRIAL_DAYS}, {kind: "mois", trial: 0}, {kind: "fondateur", trial: 0}];

export const testTill: Till = {
  test: true,
  offers: async () => OFFERS(),
  buy: async k => ({kind: k, at: Date.now(), end: k === "fondateur" ? null : Date.now() + (k === "an" ? 365 : 30) * DAY, test: true}),
  restore: async () => null,
  manage: async () => setRight(null)
};

/* ---------- Apple ---------- */
interface Tx { productIdentifier: string; purchaseDate: string; expirationDate?: string; revocationDate?: string; isActive?: boolean; subscriptionState?: string }
/** les achats rendus par Apple → le meilleur droit (Fondateur d'abord, sinon la fin la plus lointaine) ; remboursé ou terminé : rien */
export function bestRight(list: readonly Tx[], now = Date.now()): Right | null {
  const all = list.filter(t => !t.revocationDate).map((t): Right | null => {
    const kind = (Object.keys(PRODUCTS) as Kind[]).find(k => PRODUCTS[k] === t.productIdentifier); if (!kind) return null;
    const at = Date.parse(t.purchaseDate) || now, end = t.expirationDate ? Date.parse(t.expirationDate) : NaN;
    if (kind === "fondateur") return {kind, at, end: null};
    /* paiement refusé par la banque : Apple laisse quelques jours, l'accès aussi */
    if (t.subscriptionState === "inGracePeriod") return {kind, at, end: Math.max(end || 0, now + DAY)};
    return isFinite(end) ? {kind, at, end} : null;
  }).filter((r): r is Right => active(r, now));
  return all.find(r => r.kind === "fondateur") || all.sort((a, b) => (b.end || 0) - (a.end || 0))[0] || null;
}
const shop = () => import("@capgo/native-purchases");
export const appleTill: Till = {
  test: false,
  async offers() {
    const {NativePurchases, PURCHASE_TYPE} = await shop(), get = (ids: string[], productType: (typeof PURCHASE_TYPE)[keyof typeof PURCHASE_TYPE]) => NativePurchases.getProducts({productIdentifiers: ids, productType}).then(r => r.products);
    const L = [...await get([PRODUCTS.an, PRODUCTS.mois], PURCHASE_TYPE.SUBS), ...await get([PRODUCTS.fondateur], PURCHASE_TYPE.INAPP)];
    return OFFERS().flatMap(o => { const p = L.find(x => x.identifier === PRODUCTS[o.kind]); return p ? [{...o, price: p.priceString, trial: p.introductoryPrice && Number(p.introEligibility) !== 1 ? o.trial : 0}] : []; });
  },
  async buy(k) {
    const {NativePurchases, PURCHASE_TYPE} = await shop();
    try { return bestRight([await NativePurchases.purchaseProduct({productIdentifier: PRODUCTS[k], productType: k === "fondateur" ? PURCHASE_TYPE.INAPP : PURCHASE_TYPE.SUBS})]); }
    catch (e) { if (/cancel/i.test(String((e as Error)?.message || e))) return null; throw e; }
  },
  async restore(ask) {
    const {NativePurchases} = await shop(); if (ask) await NativePurchases.restorePurchases();
    return bestRight((await NativePurchases.getPurchases({onlyCurrentEntitlements: true})).purchases);
  },
  async manage() { await (await shop()).NativePurchases.manageSubscriptions(); }
};

export const till = (): Till => (NATIVE && APPLE_READY ? appleTill : testTill);
/** à l'ouverture de l'appli iPhone : Apple dit ce qui est payé aujourd'hui ; hors ligne, on garde le dernier droit connu */
export async function refreshRight() { const t = till(); if (t.test) return; try { setRight(await t.restore(false)); } catch (e) { /* hors ligne */ } }

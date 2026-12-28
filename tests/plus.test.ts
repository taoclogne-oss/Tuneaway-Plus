import {describe, it, expect, beforeEach, vi} from "vitest";
import {readFileSync} from "node:fs";
import {FREE_ACCENTS, FREE_BRIEFS, FREE_CRATES, FREE_DECKS, FREE_LOGO_COLORS, FREE_LOGO_STYLES, FREE_MATS, FREE_TOURS, FREE_VINYLS, active, allowed, cleanRight, isFree, type Right, type Want} from "../src/features/plus/rules";
import {CARDS} from "../src/data/musee";
import {BRIEFS} from "../src/data/musee/courts/liste";
import {LOGO_DEFAULT, LOGO_IDS} from "../src/design/logo-art";
import {TT_MODELS} from "../src/features/platine/models";
import {TT_MATS} from "../src/features/platine/finish";
import {FINISHES, VINYL_DEFAULT} from "../src/features/platine/vinyl-style";
import {PRODUCTS, bestRight} from "../src/features/plus/till";

const DAY = 864e5, NOW = Date.UTC(2027, 0, 15);
const SHELL = '<div id="app"><div id="views"></div><div id="scrim"></div><div id="sheet"><div id="sheetin"></div></div><div id="toast"></div></div>';
const fresh = async (r?: Right) => {
  vi.resetModules(); localStorage.clear(); document.documentElement.removeAttribute("style"); delete document.documentElement.dataset.vy; document.body.innerHTML = SHELL;
  if (r) localStorage.setItem("ph17auth:plus", JSON.stringify(r));
  return {plus: await import("../src/features/plus/plus"), ui: await import("../src/features/plus/ui-plus"), st: await import("../src/core/store")};
};
const page = () => document.querySelector<HTMLElement>(".plusp");
const settle = () => new Promise(r => setTimeout(r, 0));

describe("Tuneaway+ : la liste choisie par Tao", () => {
  it("5 parcours, 30 histoires, 2 platines (Audiophile, Classique), 2 matières (mat, laqué), 3 disques, 6 logos, l'orange seul, 5 playlists ; tout existe vraiment", () => {
    expect(FREE_TOURS).toHaveLength(5); expect(new Set(FREE_BRIEFS).size).toBe(30); expect(FREE_CRATES).toBe(5);
    FREE_TOURS.forEach(id => expect(CARDS.map(c => c.id)).toContain(id));
    FREE_BRIEFS.forEach(id => expect(BRIEFS.map(b => b.id)).toContain(id));
    FREE_DECKS.forEach(id => expect(TT_MODELS.map(m => m[0] as string)).toContain(id)); expect(FREE_DECKS).toEqual(["ref", "dj"]); expect(FREE_ACCENTS).toEqual(["orange"]);
    FREE_MATS.forEach(id => expect(TT_MATS.map(m => m[0] as string)).toContain(id)); expect(FREE_MATS).toEqual(["mat", "laque"]);
    FREE_VINYLS.forEach(id => expect(FINISHES.map(f => f[0] as string)).toContain(id)); expect(FREE_VINYLS).toHaveLength(3);
    const logos = LOGO_IDS.filter(id => isFree({t: "logo", id})); expect(logos).toHaveLength(FREE_LOGO_COLORS.length * FREE_LOGO_STYLES.length); expect(logos).toContain(LOGO_DEFAULT);
  });
  it("ce qui est là d'origine est gratuit : platine, matière, disque, logo", () => {
    expect(isFree({t: "deck", id: TT_MODELS[0][0]})).toBe(true); expect(isFree({t: "mat", id: "alu"})).toBe(false); expect(isFree({t: "vinyl", id: VINYL_DEFAULT.finish})).toBe(true); expect(isFree({t: "logo", id: LOGO_DEFAULT})).toBe(true);
  });
  it("musée : un parcours réservé est fermé en entier ; une 6e playlist demande Plus", () => {
    expect(isFree({t: "tour", id: "metal"})).toBe(false); expect(isFree({t: "tour", id: "rock"})).toBe(true); expect(isFree({t: "brief", id: "trapmusic"})).toBe(true); expect(isFree({t: "accent", id: "bleu"})).toBe(false);
    expect(isFree({t: "crate", n: 4})).toBe(true); expect(isFree({t: "crate", n: 5})).toBe(false);
  });
  it("le droit : fondateur à vie, abonnement jusqu'à sa date, douteux = rien ; le disque des Fondateurs n'est qu'à eux", () => {
    const f: Right = {kind: "fondateur", at: 1}, a: Right = {kind: "an", at: NOW, end: NOW + 365 * DAY}, sun: Want = {t: "vinyl", id: "sun"};
    expect(active(f, NOW)).toBe(true); expect(active(a, NOW)).toBe(true); expect(active(a, NOW + 366 * DAY)).toBe(false); expect(active(null)).toBe(false);
    expect(active(cleanRight({kind: "an", at: 1}), NOW)).toBe(false); expect(cleanRight({kind: "or", at: 1})).toBeNull(); expect(cleanRight("x")).toBeNull();
    expect(allowed(sun, a, NOW)).toBe(false); expect(allowed(sun, f, NOW)).toBe(true); expect(allowed({t: "deck", id: "retro"}, a, NOW)).toBe(true);
  });
  it("règles des services : le Shop, les prix, le scanner, l'écoute, l'Atlas, le Bac, le Défi, la Communauté et le compte ne passent jamais par Plus", () => {
    for (const f of ["features/shop/ui-shop.ts", "features/shop/scanner.ts", "features/platine/player.ts", "features/platine/youtube.ts", "features/platine/ui-deck.ts", "features/quiz/ui-quiz.ts", "features/community/ui-community.ts", "features/account/account.ts", "services/discogs-user.ts", "features/collection/ui-discogs.ts", "features/collection/import.ts"]) {
      let s = ""; try { s = readFileSync("src/" + f, "utf8"); } catch (e) { continue; }
      expect(s, f).not.toMatch(/plus\/(ui-plus|plus|rules|till)"/);
    }
  });
});

describe("Tuneaway+ : le droit gardé sur l'appareil", () => {
  beforeEach(() => { localStorage.clear(); });
  it("jamais dans la sauvegarde exportée ni dans la copie du compte", async () => {
    const {st} = await fresh({kind: "fondateur", at: 1}); expect(JSON.stringify(st.exportData())).not.toContain("fondateur");
  });
  it("fin de Plus : les apparences réservées ne se montrent plus, rien n'est effacé, et elles reviennent avec Plus", async () => {
    const {plus, st} = await fresh({kind: "an", at: Date.now(), end: Date.now() + DAY}), vy = await import("../src/features/platine/vinyl-style"), mo = await import("../src/features/platine/models");
    st.SET.ttModel = "retro"; mo.keepLook(st.SET, "ref", {color: "noyer", mat: "bois"}); st.SET.logo = "violet-lumiere"; st.SET.accent = "bleu"; const lo = await import("../src/core/logo"), ac = await import("../src/app/accent"); vy.saveVinyl(vy.withFinish(vy.VINYL_DEFAULT, "marble")); for (let i = 0; i < 8; i++) st.newCrate("P" + i);
    plus.setRight(null);
    expect(mo.ttModel(st.SET)).toBe("ref"); expect(mo.lookFor(st.SET).mat).toBe("mat"); expect(lo.currentLogo()).toBe(LOGO_DEFAULT); expect(lo.currentLogo("?logo=violet-lumiere")).toBe(LOGO_DEFAULT); expect(ac.currentAccent()).toBe("orange"); expect(document.documentElement.style.getPropertyValue("--cop")).toBe(""); expect(vy.loadVinyl().finish).toBe("classic"); expect(vy.storedVinyl().finish).toBe("marble"); expect(document.documentElement.dataset.vy).toBeUndefined(); expect(st.crates()).toHaveLength(8); expect(plus.canCrate()).toBe(false);
    plus.setRight({kind: "an", at: Date.now(), end: Date.now() + DAY}); expect(mo.ttModel(st.SET)).toBe("retro"); expect(lo.currentLogo()).toBe("violet-lumiere"); expect(ac.currentAccent()).toBe("bleu"); expect(document.documentElement.style.getPropertyValue("--cop")).not.toBe("");
  });
  it("première ouverture sans Plus : l'Audiophile en graphite mat ; avec Plus, son aluminium d'origine", async () => {
    const {plus, st} = await fresh(), mo = await import("../src/features/platine/models"); expect(mo.lookFor(st.SET)).toEqual({color: "graphite", mat: "mat"});
    plus.setRight({kind: "an", at: Date.now(), end: Date.now() + DAY}); expect(mo.lookFor(st.SET)).toEqual({color: "graphite", mat: "alu"});
  });
  it("abonnement fini pendant que l'appli était fermée : retour au gratuit à l'ouverture", async () => {
    const {plus, st} = await fresh({kind: "mois", at: 1, end: 2}); st.SET.ttModel = "mix"; plus.checkEnd(); expect((await import("../src/features/platine/models")).ttModel(st.SET)).toBe("ref"); expect(plus.right()).toBeNull(); expect(localStorage.getItem("ph17auth:plus")).toBeNull();
  });
  it("sauvegarde importée ou compte avec une apparence réservée : rangée, mais pas montrée sans Plus", async () => {
    const {plus, st} = await fresh(); st.SET.ttModel = "mix"; plus.checkEnd(); expect(st.SET.ttModel).toBe("mix"); expect((await import("../src/features/platine/models")).ttModel(st.SET)).toBe("ref");
  });
  it("l'achat pour de faux de la version d'essai ne dure que jusqu'à la fermeture", async () => {
    const {plus} = await fresh({kind: "fondateur", at: 1, test: true}); expect(plus.isPlus()).toBe(true); plus.checkEnd(); expect(plus.isPlus()).toBe(false);
  });
  it("une étiquette « Plus » ne reste jamais sur quelque chose d'ouvert : elle part et revient avec le droit", async () => {
    const {plus, ui} = await fresh(), b = ui.tag({t: "logo", id: "bleu-uni"}, document.createElement("button")); document.body.append(b);
    expect(b.textContent).toBe("Plus"); plus.setRight({kind: "an", at: Date.now(), end: Date.now() + DAY}); expect(b.textContent).toBe(""); plus.setRight(null); expect(b.textContent).toBe("Plus");
  });
  it("couleur de l'appli : tout sauf l'orange ouvre la page et ne change rien", async () => {
    const {st} = await fresh(), {accentPicker} = await import("../src/app/accent"), box = accentPicker(); document.body.append(box); const B = [...box.querySelectorAll<HTMLButtonElement>(".ttth")];
    expect(B.filter(x => !x.querySelector(".plusb")).map(x => x.dataset.k)).toEqual(["orange"]);
    B.find(x => x.dataset.k === "bleu")!.click(); expect(page()).not.toBeNull(); expect(st.SET.accent).toBeUndefined(); page()!.querySelector<HTMLButtonElement>(".plus-x")!.click();
  });
});

describe("Tuneaway+ : la page", () => {
  it("gratuit : rien ne s'ouvre ; réservé : la page, puis le choix est appliqué une fois Plus pris (caisse d'essai, aucun paiement)", async () => {
    const {ui, plus} = await fresh(), go = vi.fn(), net = vi.spyOn(globalThis, "fetch");
    ui.gate({t: "deck", id: "dj"}, go); expect(go).toHaveBeenCalledTimes(1); expect(page()).toBeNull();
    ui.gate({t: "deck", id: "retro"}, go, () => ({name: "Rétro"})); expect(go).toHaveBeenCalledTimes(1); await settle();
    const p = page()!; expect(p.querySelector(".plus-look")!.textContent).toBe("Rétro");
    expect([...p.querySelectorAll(".plus-plan strong")].map(x => x.textContent)).toEqual(["19,99 €", "2,49 €", "39,99 €"]);
    expect(p.querySelector(".plus-plan.on")!.textContent!.replace(/\u00a0/g, " ")).toContain("7 jours gratuits, puis 19,99 € par an");
    expect(p.querySelector(".plus-small")!.textContent!.replace(/\u00a0/g, " ")).toContain("aucun paiement");
    expect([...p.querySelectorAll(".plus-links button")].map(b => b.textContent)).toEqual(["Restaurer mes achats", "Conditions", "Confidentialité"]);
    (p.querySelector(".plus-foot .big") as HTMLButtonElement).click(); await settle();
    expect(plus.isPlus()).toBe(true); expect(plus.right()!.test).toBe(true); expect(go).toHaveBeenCalledTimes(2); expect(page()).toBeNull(); expect(net).not.toHaveBeenCalled();
  });
  it("le tableau dit vrai : les nombres viennent des données", async () => {
    const {ui} = await fresh(); ui.openPlus(); await settle();
    const rows = [...page()!.querySelectorAll(".plus-gains > div")].slice(1).map(r => [...r.children].map(c => c.textContent));
    expect(rows).toEqual([["Grands parcours du Musée", "5", String(CARDS.length)], ["Histoires courtes", "30", String(BRIEFS.length)], ["Platines", "2", "5"], ["Matériaux", "2", "5"], ["Styles de disque", "3", "9"], ["Logos", "6", "60"], ["Couleurs de l'appli", "1", "14"], ["Playlists", "5", "Sans limite"]]); page()!.querySelector<HTMLButtonElement>(".plus-x")!.click(); expect(page()).toBeNull();
  });
  it("Échap ferme la page sans fermer ce qu'il y a dessous ; l'écran derrière est hors d'atteinte puis revient", async () => {
    const {ui} = await fresh(), below = vi.fn(); document.addEventListener("keydown", below); ui.openPlus();
    expect(document.getElementById("views")!.inert).toBe(true); document.body.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", bubbles: true, cancelable: true}));
    expect(below).not.toHaveBeenCalled(); expect(page()).toBeNull(); expect(document.getElementById("views")!.inert).toBe(false); document.removeEventListener("keydown", below);
  });
  it("étiquette « Plus » seulement sur ce qui est réservé ; « Fondateur » sur leur disque", async () => {
    const {ui, plus} = await fresh(), b = () => document.createElement("button");
    expect(ui.tag({t: "deck", id: "ref"}, b()).textContent).toBe(""); expect(ui.tag({t: "deck", id: "mix"}, b()).textContent).toBe("Plus"); expect(ui.tag({t: "vinyl", id: "sun"}, b()).textContent).toBe("Fondateur");
    plus.setRight({kind: "an", at: Date.now(), end: Date.now() + DAY}); expect(ui.tag({t: "deck", id: "mix"}, b()).textContent).toBe(""); expect(ui.tag({t: "vinyl", id: "sun"}, b()).textContent).toBe("Fondateur");
  });
  it("logo : un style réservé ouvre la page et ne change rien", async () => {
    const {st} = await fresh(), {logoPicker} = await import("../src/features/collection/logo-picker"), box = logoPicker(); document.body.append(box);
    [...box.querySelectorAll<HTMLButtonElement>(".ttth")].find(b => b.textContent!.startsWith("Dégradé"))!.click(); expect(page()).not.toBeNull(); expect(st.SET.logo).toBeUndefined(); page()!.querySelector<HTMLButtonElement>(".plus-x")!.click();
  });
});

describe("Tuneaway+ : la caisse d'Apple", () => {
  const tx = (k: keyof typeof PRODUCTS, o: object = {}) => ({productIdentifier: PRODUCTS[k], purchaseDate: "2027-01-01T00:00:00Z", ...o});
  it("abonnement en cours, fini, remboursé, en délai de paiement ; Fondateur passe avant tout ; produit inconnu ignoré", () => {
    expect(bestRight([tx("an", {expirationDate: "2028-01-01T00:00:00Z"})], NOW)).toMatchObject({kind: "an"});
    expect(bestRight([tx("an", {expirationDate: "2027-01-02T00:00:00Z"})], NOW)).toBeNull();
    expect(bestRight([tx("an", {expirationDate: "2028-01-01T00:00:00Z", revocationDate: "2027-01-05T00:00:00Z"})], NOW)).toBeNull();
    expect(bestRight([tx("mois", {expirationDate: "2027-01-14T00:00:00Z", subscriptionState: "inGracePeriod"})], NOW)).toMatchObject({kind: "mois"});
    expect(bestRight([tx("an", {expirationDate: "2028-01-01T00:00:00Z"}), tx("fondateur")], NOW)).toMatchObject({kind: "fondateur", end: null});
    expect(bestRight([{productIdentifier: "autre", purchaseDate: "2027-01-01T00:00:00Z"}], NOW)).toBeNull(); expect(bestRight([tx("mois")], NOW)).toBeNull();
  });

  it("Réglages : la ligne suit le droit pris ailleurs, sans être redessinée", async () => {
    const {drawPlus} = await import("../src/features/plus/ui-plus"), P = await import("../src/features/plus/plus"), box = document.createElement("div"); document.body.append(box); P.setRight(null);
    drawPlus(box, () => {}); expect(box.textContent).toContain("Découvrir"); P.setRight({kind: "an", at: 1, end: Date.now() + 9e8, test: true}); expect(box.textContent).toContain("Repasser en gratuit");
    box.querySelector("button")!.click(); expect(P.isPlus()).toBe(false); expect(box.textContent).toContain("Découvrir"); box.remove();
  });
});

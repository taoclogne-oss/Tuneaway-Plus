import {describe, it, expect, vi} from "vitest";
import {readFileSync} from "node:fs";
import {PontPlayer, bridge} from "../src/app/pont";
import {PONT, SITE, shareBase} from "../src/app/native";

const page = (n: string) => readFileSync(`public/pont/${n}.html`, "utf8");
const from = (f: HTMLIFrameElement, data: object, origin = new URL(PONT).origin) => window.dispatchEvent(Object.assign(new Event("message"), {data, origin, source: f.contentWindow}) as unknown as MessageEvent);

describe("pont de l'appli iPhone", () => {
  it("les deux cadres n'obéissent qu'à Tuneaway, et ne cherchent jamais de clé secrète", () => {
    for (const n of ["youtube", "robot"]) {
      const re = new RegExp(/OK=\/(.+?)\/,who/.exec(page(n))![1]);
      for (const o of ["capacitor://localhost", "https://localhost", "http://localhost:4601", "https://tuneaway.github.io"]) expect(re.test(o), n + " " + o).toBe(true);
      for (const o of ["https://pirate.com", "capacitor://localhost.pirate.com", "https://tuneaway.github.io.pirate.com", "https://xtuneaway.github.io", "null"]) expect(re.test(o), n + " " + o).toBe(false);
      expect(page(n)).toContain("e.source!==parent"); expect(page(n)).not.toMatch(/secret/i);
    }
  });
  it("lecteur YouTube : l'officiel, sans rien par-dessus ; seuls des ordres connus passent", () => {
    expect(page("youtube")).toContain("https://www.youtube.com/iframe_api"); expect(page("youtube")).toMatch(/DO\[m\.f\]/); expect(page("youtube")).not.toMatch(/innerHTML|eval\(/);
  });
  it("les ordres attendent que le cadre soit prêt ; un message d'ailleurs est ignoré ; le temps et l'état reviennent", () => {
    const box = document.createElement("div"); box.append(document.createElement("div")); document.body.append(box);
    const st: unknown[] = [], ready = vi.fn(), p = new PontPlayer(box.firstElementChild as HTMLElement, {events: {onReady: ready, onStateChange: e => st.push(e.data)}}), f = box.querySelector("iframe")!;
    expect(f.src).toBe(PONT + "youtube.html"); const post = vi.fn(); Object.defineProperty(f, "contentWindow", {value: {postMessage: post}});
    p.loadVideoById({videoId: "abcdefghijk"}); expect(post).not.toHaveBeenCalled();
    from(f, {pont: "yt", k: "here"}, "https://pirate.com"); expect(post).not.toHaveBeenCalled();
    from(f, {pont: "yt", k: "here"}); expect(post.mock.calls.map(c => (c[0] as {k: string}).k)).toEqual(["make", "do"]); expect(post.mock.calls.every(c => c[1] === new URL(PONT).origin)).toBe(true);
    from(f, {pont: "yt", k: "ready"}); expect(ready).toHaveBeenCalledTimes(1); from(f, {pont: "yt", k: "time", t: 12, d: 200}); from(f, {pont: "yt", k: "state", data: 2}); expect(p.getCurrentTime()).toBe(12); expect(p.getDuration()).toBe(200); expect(st).toEqual([2]);
    from(f, {pont: "yt", k: "list", list: ["abcdefghijk", "<img>"]}); expect(p.getPlaylist()).toEqual(["abcdefghijk"]); p.destroy(); expect(box.querySelector("iframe")).toBeNull();
  });
  it("après la fermeture, plus rien n'est écouté", () => {
    const hear = vi.fn(), b = bridge("robot", "robot", hear); document.body.append(b.frame); const w = b.frame.contentWindow; b.off();
    window.dispatchEvent(Object.assign(new Event("message"), {data: {pont: "robot", k: "token", token: "x"}, origin: new URL(PONT).origin, source: w})); expect(hear).not.toHaveBeenCalled();
  });
  it("sur le site, les liens partagés gardent l'adresse de la page ; l'essai automatique n'est pas dans la version livrée", () => {
    expect(shareBase()).toBe("https://tuneaway.github.io/"); expect(SITE).toBe("https://tuneaway.github.io/"); expect(readFileSync("src/main.ts", "utf8")).toContain("if (import.meta.env.VITE_ESSAI)");
  });
});

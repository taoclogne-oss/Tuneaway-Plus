/* =====================================================================
   PONT : dans l'appli iPhone, l'adresse de la page est « capacitor://localhost ». YouTube et Cloudflare ne parlent qu'à une vraie adresse https.
   On les affiche donc dans un cadre servi par notre site (public/pont/), qui passe seulement des messages. Le lecteur YouTube reste l'officiel, entier et visible.
   ===================================================================== */
import {PONT} from "./native";

type Msg = {pont?: string; k?: string; [x: string]: unknown};
/** un cadre + ses messages ; to() garde les ordres donnés avant que le cadre soit prêt */
export function bridge(page: "youtube" | "robot", tag: string, hear: (m: Msg) => void, base = PONT) {
  const f = document.createElement("iframe"), home = new URL(base).origin; let ready = false; const late: object[] = [];
  f.src = base + page + ".html"; f.allow = "autoplay; encrypted-media; picture-in-picture"; f.referrerPolicy = "strict-origin-when-cross-origin"; f.title = page === "youtube" ? "YouTube" : "Cloudflare";
  const on = (e: MessageEvent) => {
    if (e.origin !== home || e.source !== f.contentWindow) return; const m = e.data as Msg; if (!m || m.pont !== tag) return;
    if (m.k === "here") { ready = true; late.splice(0).forEach(send); return; } hear(m);
  };
  const send = (m: object) => { if (ready) f.contentWindow?.postMessage({pont: tag, ...m}, home); else late.push(m); };
  window.addEventListener("message", on);
  return {frame: f, to: send, off: () => { window.removeEventListener("message", on); f.remove(); }};
}

/** même forme que YT.Player (ce que youtube.ts utilise), mais à travers le pont */
export class PontPlayer {
  private b; private st = -1; private pos = 0; private dur = 0; private seen = 0; private list: string[] | null = null;
  constructor(node: HTMLElement, o: {playerVars?: object; events?: Record<string, (e: {data?: unknown; target?: unknown}) => void>}, base?: string) {
    const ev = o.events || {}, tell = (n: string, data?: unknown) => ev[n]?.({data, target: this});
    this.b = bridge("youtube", "yt", m => {
      if (m.k === "time") { this.pos = Number(m.t) || 0; this.dur = Number(m.d) || 0; this.seen = performance.now(); }
      else if (m.k === "ready") tell("onReady"); else if (m.k === "state") { this.st = Number(m.data); tell("onStateChange", this.st); }
      else if (m.k === "error" || m.k === "fail") tell("onError", m.data); else if (m.k === "blocked") tell("onAutoplayBlocked");
      else if (m.k === "list" && Array.isArray(m.list)) this.list = m.list.filter((x): x is string => typeof x === "string" && /^[\w-]{11}$/.test(x));
    }, base);
    this.b.frame.style.cssText = "width:100%;height:100%;border:0;display:block"; node.replaceWith(this.b.frame); this.b.to({k: "make", vars: o.playerVars || {}});
  }
  private run(f: string, ...a: unknown[]) { this.b.to({k: "do", f, a}); }
  loadVideoById(o: object) { this.pos = 0; this.dur = 0; this.run("loadVideoById", o); }
  cueVideoById(o: object) { this.pos = 0; this.dur = 0; this.run("cueVideoById", o); }
  playVideo() { this.run("playVideo"); } pauseVideo() { this.run("pauseVideo"); } mute() { this.run("mute"); } unMute() { this.run("unMute"); }
  seekTo(t: number, ahead: boolean) { this.pos = t; this.seen = performance.now(); this.run("seekTo", t, ahead); }
  /** entre deux nouvelles (4 par seconde), le temps continue d'avancer */
  getCurrentTime() { const t = this.pos + (this.st === 1 && this.seen ? Math.min(1, (performance.now() - this.seen) / 1000) : 0); return this.dur ? Math.min(this.dur, t) : t; }
  getDuration() { return this.dur; } getPlaylist() { return this.list; } destroy() { this.b.off(); }
}

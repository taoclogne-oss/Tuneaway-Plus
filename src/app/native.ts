/* APPLI IPHONE (Capacitor) OU SITE ? Le même code sert aux deux ; tout ce qui change dans l'emballage passe par ici.
   Dans l'appli, l'adresse de la page est « capacitor://localhost » : un lien à partager, un test anti-robot ou une vidéo YouTube
   ont besoin d'une vraie adresse https. */
type Cap = {isNativePlatform?: () => boolean; getPlatform?: () => string};
export const NATIVE: boolean = (() => { try { return !!(globalThis as {Capacitor?: Cap}).Capacitor?.isNativePlatform?.(); } catch (e) { return false; } })();
/** l'adresse publique de Tuneaway : celle qu'on partage depuis l'appli */
export const SITE = "https://tuneaway.github.io/";
/** les deux petites pages (dossier public/pont) qui font parler l'appli avec YouTube et avec le test anti-robot */
export const PONT = "https://taoclogne-oss.github.io/Tuneaway-Plus/pont/";
/** dossier de l'appli, à mettre devant « #bac=… », « #ami=… » : jamais l'adresse interne de l'emballage */
export const shareBase = () => (NATIVE ? SITE : location.origin + location.pathname.replace(/[^/]*$/, ""));

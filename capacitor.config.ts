import type {CapacitorConfig} from "@capacitor/cli";
/* Appli iPhone : les écrans construits par « APPLI=1 npx vite build » (dossier dist-app), emballés par Capacitor. */
const config: CapacitorConfig = {
  appId: "io.github.tuneaway.app",
  appName: "Tuneaway",
  webDir: "dist-app",
  backgroundColor: "#09090B",
  ios: {contentInset: "never", backgroundColor: "#09090B", preferredContentMode: "mobile", webContentsDebuggingEnabled: false}
};
export default config;

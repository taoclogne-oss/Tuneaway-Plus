// Prépare le projet iPhone avant de le fabriquer (lancé par .github/workflows/iphone.yml, ou à la main) : icônes, écran de lancement.
//   APPLI=1 npx vite build && node tools/ios/preparer.mjs && npx cap sync ios
// Les 60 logos au choix deviennent 60 icônes d'écran d'accueil. Dessinées ici à partir de src/design/logo-art.ts : rien à garder dans le dépôt.
import sharp from "sharp"; import {mkdirSync, writeFileSync} from "node:fs"; import {join} from "node:path";
import {LOGO_DEFAULT, LOGO_IDS, logoSvg} from "../../src/design/logo-art.ts";
const A = "ios/App/App/Assets.xcassets", info = {author: "xcode", version: 1};
const png = (id, z) => sharp(Buffer.from(logoSvg(id)), {density: 96}).resize(z, z).flatten({background: "#09090B"}).removeAlpha().png({compressionLevel: 9});   // l'App Store refuse la transparence
for (const id of LOGO_IDS) {
  const own = id === LOGO_DEFAULT, dir = join(A, (own ? "AppIcon" : id) + ".appiconset"), file = own ? "AppIcon-512@2x.png" : id + ".png"; mkdirSync(dir, {recursive: true});
  await png(id, 1024).toFile(join(dir, file));
  writeFileSync(join(dir, "Contents.json"), JSON.stringify({images: [{filename: file, idiom: "universal", platform: "ios", size: "1024x1024"}], info}, null, 2));
}
const logo = await sharp(Buffer.from(logoSvg(LOGO_DEFAULT, {round: true})), {density: 96}).resize(520, 520).png().toBuffer();
const splash = await sharp({create: {width: 2732, height: 2732, channels: 3, background: "#09090B"}}).composite([{input: logo}]).png().toBuffer();
for (const n of ["", "-1", "-2"]) writeFileSync(join(A, "Splash.imageset", `splash-2732x2732${n}.png`), splash);
console.log(LOGO_IDS.length + " icônes et l'écran de lancement sont prêts");

// Réglages du projet Xcode, écrits une fois (déjà fait ; à relancer seulement après un nouveau « npx cap add ios »).
import {readFileSync, writeFileSync} from "node:fs";
const P = "ios/App/App.xcodeproj/project.pbxproj"; let s = readFileSync(P, "utf8").replace(/\r\n/g, "\n");
const put = (a, b) => { if (!s.includes(a)) throw new Error("repère absent : " + a.slice(0, 60)); s = s.replaceAll(a, b); };
if (!s.includes("PrivacyInfo.xcprivacy")) {
  put("/* End PBXBuildFile section */", '\t\tA10000000000000000000001 /* PrivacyInfo.xcprivacy in Resources */ = {isa = PBXBuildFile; fileRef = A10000000000000000000002 /* PrivacyInfo.xcprivacy */; };\n\t\tA10000000000000000000003 /* InfoPlist.xcstrings in Resources */ = {isa = PBXBuildFile; fileRef = A10000000000000000000004 /* InfoPlist.xcstrings */; };\n/* End PBXBuildFile section */');
  put("/* End PBXFileReference section */", '\t\tA10000000000000000000002 /* PrivacyInfo.xcprivacy */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; };\n\t\tA10000000000000000000004 /* InfoPlist.xcstrings */ = {isa = PBXFileReference; lastKnownFileType = text.json.xcstrings; path = InfoPlist.xcstrings; sourceTree = "<group>"; };\n/* End PBXFileReference section */');
  put("\t\t\t\t504EC3131FED79650016851F /* Info.plist */,\n", "\t\t\t\t504EC3131FED79650016851F /* Info.plist */,\n\t\t\t\tA10000000000000000000002 /* PrivacyInfo.xcprivacy */,\n\t\t\t\tA10000000000000000000004 /* InfoPlist.xcstrings */,\n");
  put("\t\t\t\t504EC30F1FED79650016851F /* Assets.xcassets in Resources */,\n", "\t\t\t\t504EC30F1FED79650016851F /* Assets.xcassets in Resources */,\n\t\t\t\tA10000000000000000000001 /* PrivacyInfo.xcprivacy in Resources */,\n\t\t\t\tA10000000000000000000003 /* InfoPlist.xcstrings in Resources */,\n");
  put("ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;", "ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;\n\t\t\t\tASSETCATALOG_COMPILER_INCLUDE_ALL_APPICON_ASSETS = YES;");
  put('TARGETED_DEVICE_FAMILY = "1,2";', "TARGETED_DEVICE_FAMILY = 1;"); put("developmentRegion = en;", "developmentRegion = fr;"); put("\t\t\t\ten,\n\t\t\t\tBase,\n", "\t\t\t\tfr,\n\t\t\t\ten,\n\t\t\t\tes,\n\t\t\t\tde,\n\t\t\t\tit,\n\t\t\t\tja,\n\t\t\t\tBase,\n");
}
writeFileSync(P, s);
const I = "ios/App/App/Info.plist"; let p = readFileSync(I, "utf8").replace(/\r\n/g, "\n");
if (!p.includes("NSCameraUsageDescription")) {
  p = p.replace("<string>en</string>", "<string>fr</string>").replace("<string>armv7</string>", "<string>arm64</string>")
    .replace(/<key>UISupportedInterfaceOrientations<\/key>[\s\S]*?<\/array>\s*<key>UISupportedInterfaceOrientations~ipad<\/key>[\s\S]*?<\/array>/, "<key>UISupportedInterfaceOrientations</key>\n\t<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>")
    .replace(/<\/dict>\n<\/plist>\s*$/, `	<key>CFBundleURLTypes</key>
	<array>
		<dict>
			<key>CFBundleURLName</key>
			<string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
			<key>CFBundleURLSchemes</key>
			<array>
				<string>tuneaway</string>
			</array>
		</dict>
	</array>
	<key>ITSAppUsesNonExemptEncryption</key>
	<false/>
	<key>NSCameraUsageDescription</key>
	<string>Tuneaway utilise l'appareil photo pour lire le code-barres d'un disque et pour ta photo de profil.</string>
	<key>NSPhotoLibraryAddUsageDescription</key>
	<string>Tuneaway enregistre dans tes photos les images que tu choisis de garder.</string>
	<key>UIBackgroundModes</key>
	<array>
		<string>audio</string>
	</array>
	<key>UIUserInterfaceStyle</key>
	<string>Dark</string>
</dict>
</plist>
`);
  writeFileSync(I, p);
}
console.log("projet réglé");

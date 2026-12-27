# WasteVerse Android Build & Native Scanner Handoff

## 1. Prerequisites
- Node.js 20+
- Android Studio (latest stable, Android SDK 34/35, JDK 17/21)
- A real Android phone (enable Developer Options -> USB Debugging)

## 2. Install Capacitor & Native Plugins
Run inside the project root:
```powershell
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/camera @capacitor/haptics @capacitor-mlkit/barcode-scanning
```

## 3. Build Web Bundle With Relative Paths
```powershell
$env:CAPACITOR_BUILD="true"
npm run build
npx cap add android
npx cap sync android
```

## 4. Android Permissions
Add inside `android/app/src/main/AndroidManifest.xml` (`<manifest>`):
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-feature android:name="android.hardware.camera" android:required="false" />
```
Add inside `<application>`:
```xml
<meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" android:value="barcode_ui" />
```

## 5. Native Scanner Upgrade (Optional)
Wrap `src/components/WebcamScanner.tsx` and `src/components/ItemPhotoCapture.tsx` with `Capacitor.isNativePlatform()` checks to use `@capacitor-mlkit/barcode-scanning` and `@capacitor/camera` when running inside the APK while keeping the webcam scanners for web.

## 6. Test & Release APK
```powershell
npx cap open android
```
- Test on a real budget Android phone: dim lighting QR scan, denied camera permission handling, airplane mode offline queue, edge-to-edge safe areas.
- Generate Signed Release APK -> upload to **GitHub Releases** (NEVER commit `.jks`, `keystore.properties`, or `.apk`!).

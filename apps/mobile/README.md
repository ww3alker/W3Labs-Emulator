# W3Labs-EmulAI Mobile 2.0.0 (React Native, New Architecture, TypeScript)

**Honest state: this app was NOT compiled here** (no Android SDK/Xcode in this
environment). It is coherent, typed source + native scaffolds (stubs) ready to
build. The emulator core does **not** run in JS and none is bundled; JS sends
commands through the JSI/TurboModule contract in `src/native/`.
**BYOB:** no BIOS/ROM/firmware, no download links — user imports own dumps,
validation is hash-only against `src/services/biosManifest.ts`.

## Run (on a dev machine)
```bash
npm install
npx tsc --noEmit          # typecheck
npm run android           # needs Android SDK/NDK + emulator/device
cd ios && pod install && cd .. && npm run ios   # needs Xcode (macOS)
```
Notes: generate/complete the native projects with the RN 0.76 template/codegen
for `NativeW3Emulator.ts`, install a document picker and wire
`pickUserFile()` in `src/services/api.ts`, then link the real core in
`android/app/src/main/cpp/` and `ios/W3EmulAI/W3EmulatorModule.swift`.
Backend default: `http://127.0.0.1:8000` (see services/python-backend).

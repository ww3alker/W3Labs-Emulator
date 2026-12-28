import Foundation

/// TurboModule stub satisfying src/native/NativeW3Emulator.ts once codegen
/// output is added. Honest: no emulator core is bundled; methods report
/// "not implemented" instead of faking emulation. BIOS handling is
/// hash-only validation of a user-imported file (BYOB).
@objc(W3Emulator)
class W3EmulatorModule: NSObject {
  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc func validateBiosFile(_ uri: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock) {
    reject("not_implemented", "Native BIOS hash validation not linked yet", nil)
  }
  @objc func loadGame(_ uri: String, systemId: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock) {
    reject("not_implemented", "Emulator core not bundled in this scaffold", nil)
  }
}

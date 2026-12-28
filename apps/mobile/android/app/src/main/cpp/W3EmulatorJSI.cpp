// JSI bridge stub. Registering real host functions (validateBiosFile by
// hashing the user file natively, loadGame, setButton, ...) happens here
// once the core is linked. Intentionally no fake emulation.
#include <cstdint>
extern "C" int32_t w3_emulator_jsi_stub_version() { return 200; }

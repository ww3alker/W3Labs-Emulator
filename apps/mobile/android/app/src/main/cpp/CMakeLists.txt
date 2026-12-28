cmake_minimum_required(VERSION 3.22)
project(w3emulator_jsi)
# Honest stub: builds an empty JSI bridge library. The emulator core is
# linked here later; no core (and no BIOS/ROM) is bundled in this scaffold.
add_library(w3emulator_jsi SHARED W3EmulatorJSI.cpp)
target_compile_features(w3emulator_jsi PRIVATE cxx_std_20)

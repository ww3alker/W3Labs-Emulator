cmake_minimum_required(VERSION 3.20)
project(w3labs_emulai_core VERSION 2.0.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

add_library(w3core STATIC
  src/bios_loader/bios_loader.cpp
  src/cores/libretro_wrapper.cpp
  src/video_audio/video_audio.cpp
  src/w3_core_abi.cpp
)
target_include_directories(w3core PUBLIC
  include
  src
)
if(UNIX AND NOT APPLE)
  target_link_libraries(w3core PUBLIC ${CMAKE_DL_LIBS})
endif()
if(MSVC)
  target_compile_options(w3core PRIVATE /W4)
else()
  target_compile_options(w3core PRIVATE -Wall -Wextra)
endif()

enable_testing()
add_executable(w3_core_tests tests/test_main.cpp)
target_link_libraries(w3_core_tests PRIVATE w3core)
# O teste lê o manifesto real do monorepo (schemas/ na raiz do projeto).
target_compile_definitions(w3_core_tests PRIVATE
  W3_MANIFEST_PATH="${CMAKE_CURRENT_SOURCE_DIR}/../../schemas/bios_manifest.json"
)
add_test(NAME w3_core_tests COMMAND w3_core_tests)

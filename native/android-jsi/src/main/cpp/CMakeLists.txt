PROJECT(watermelondb-jsi C CXX)
cmake_minimum_required(VERSION 3.13)

# NOTE: This may need to be bumped sometimes to force CMake caches to clear
set(WMELON_JSI_BUMP 5)

# -------------------------------------------------
# Dependencies

# JSI comes from React Native itself (prefab module of react-android), so the JSI types, vtables
# and exceptions are the ones of the host runtime, and the C++ standard library is shared with it.
find_package(ReactAndroid REQUIRED CONFIG)
# fbjni and React Native's TurboModule headers, for the JSI bindings installer (JSIModule.cpp)
find_package(fbjni REQUIRED CONFIG)

# simdjson: build.gradle resolves it via Node; the relative paths are a fallback for layouts where
# Node is unavailable (WatermelonDB native tester, standard RN project)
if(NOT DEFINED WMELON_SIMDJSON_DIR)
        get_filename_component(_nativeTesterPath "../../../../../node_modules/@nozbe/simdjson/" REALPATH)
        if(EXISTS "${_nativeTesterPath}")
                set(WMELON_SIMDJSON_DIR ../../../../../node_modules/@nozbe/simdjson)
        else()
                set(WMELON_SIMDJSON_DIR ../../../../../../../@nozbe/simdjson)
        endif()
endif()

# SQLite is vendored (official amalgamation): see ../../../sqlite/SQLITE_SOURCE.txt and
# scripts/update-sqlite.mjs
set(WMELON_SQLITE_DIR ${CMAKE_CURRENT_SOURCE_DIR}/../../../sqlite)

include_directories(
        ../../../../shared
        ${WMELON_SQLITE_DIR}/
        ${WMELON_SIMDJSON_DIR}/src/
)

# -------------------------------------------------
# Build configuration

# simdjson is slow without optimization
set(CMAKE_CXX_FLAGS_DEBUG "-Os") # comment out for JSI debugging
set(CMAKE_CXX_FLAGS_RELEASE "-Os")

# TODO: Configure sqlite with compile-time options
# https://www.sqlite.org/compile.html

# -------------------------------------------------
# Source files

file(GLOB ANDROID_JSI_SRC_FILES ./*.cpp)
file(GLOB SHARED_SRC_FILES ../../../../shared/*.cpp)

add_library(watermelondb-jsi SHARED
        # vendor files
        ${WMELON_SQLITE_DIR}/sqlite3.c
        ${WMELON_SIMDJSON_DIR}/src/simdjson.cpp
        # our sources
        ${ANDROID_JSI_SRC_FILES}
        ${SHARED_SRC_FILES})

target_compile_features(watermelondb-jsi PRIVATE cxx_std_20)

# Enable Android 16kb native library alignment
target_link_options(watermelondb-jsi PRIVATE "-Wl,-z,max-page-size=16384")

target_link_libraries(watermelondb-jsi
                      ReactAndroid::jsi
                      ReactAndroid::reactnative
                      fbjni::fbjni
                      android
                      log)

"use strict";

exports.__esModule = true;
exports.default = void 0;
var _reactNative = require("react-native");
// TurboModule spec of the JSI SQLite adapter (native/android-jsi WatermelonDBJSIModule).
// Read by React Native codegen: keep it a plain spec file.
//
// The module installs global.nativeWatermelonCreateAdapter itself when React Native creates it
// (TurboModuleWithJSIBindings), so requiring this file is what installs JSI.
// This project's Flow config ignores react-native; React Native codegen reads these types.
// $FlowFixMe[cannot-resolve-module]
var _default = exports.default = _reactNative.TurboModuleRegistry.get('WMDatabaseJSIBridge');
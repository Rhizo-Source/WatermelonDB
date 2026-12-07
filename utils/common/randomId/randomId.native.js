"use strict";

var _interopRequireDefault = require("@babel/runtime/helpers/interopRequireDefault");
exports.__esModule = true;
exports.randomIdSource = exports.default = void 0;
var _reactNative = require("react-native");
var _NativeWMDatabaseBridge = _interopRequireDefault(require("../../../specs/NativeWMDatabaseBridge"));
var _randomId_v = _interopRequireDefault(require("./randomId_v2.native"));
var _fallback = _interopRequireDefault(require("./fallback"));
/* eslint-disable no-bitwise */
var alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
var randomNumbers = [];
var cur = 9999999;

// TODO: This is 3-5x slower than Math.random()-based implementation
// Should be migrated to JSI, or simply implemented fully in native
// (bridging is the bottleneck)
function nativeRandomId_v1() {
  var id = '';
  var len = 0;
  var v = 0;
  while (16 > len) {
    if (256 > cur) {
      v = randomNumbers[cur] >> 2;
      cur++;
      if (62 > v) {
        id += alphabet[v];
        len++;
      }
    } else {
      randomNumbers = _NativeWMDatabaseBridge.default.getRandomBytes(256);
      cur = 0;
    }
  }
  return id;
}

// getRandomIds: iOS native module. getRandomBytes: the Android TurboModule.
// Exported for the integration tests: falling back to Math.random would go unnoticed otherwise.
var randomIdSource = exports.randomIdSource = function (_NativeModules$WMData) {
  if (null !== (_NativeModules$WMData = _reactNative.NativeModules.WMDatabaseBridge) && void 0 !== _NativeModules$WMData && _NativeModules$WMData.getRandomIds) {
    return 'native_v2';
  } else if (null !== _NativeWMDatabaseBridge.default && void 0 !== _NativeWMDatabaseBridge.default && _NativeWMDatabaseBridge.default.getRandomBytes) {
    return 'native_v1';
  }
  return 'fallback';
}();
var nativeRandomId = {
  native_v2: _randomId_v.default,
  native_v1: nativeRandomId_v1,
  fallback: _fallback.default
}[randomIdSource];
var _default = exports.default = nativeRandomId;
"use strict";

var _interopRequireDefault = require("@babel/runtime/helpers/interopRequireDefault");
exports.__esModule = true;
exports.default = void 0;
var _extends2 = _interopRequireDefault(require("@babel/runtime/helpers/extends"));
var _reactNative = require("react-native");
var _index = _interopRequireDefault(require("./index"));
var _helpers = require("../__tests__/helpers");
var _compat = _interopRequireDefault(require("../compat"));
var _fileCompatibility = require("./__tests__/fileCompatibility");
// Runs in a new JS runtime, after the instrumented test reloaded the one in which the main suite
// wrote RELOAD_TEST_DB_NAME. JSI is installed again and the old runtime's databases are gone.
var SQLiteAdapterReloadTest = function (spec) {
  var configurations = [{
    name: 'JSI mode',
    options: {
      jsi: true
    },
    expectedDispatcherType: 'jsi'
  }, {
    name: 'async mode',
    options: {},
    expectedDispatcherType: 'asynchronous'
  }];
  spec.describe('SQLiteAdapter after a JS runtime reload', function () {
    // First test of a fresh runtime: nothing touched the JSI module yet
    spec.it('installs the JSI bindings when the JSI TurboModule is created', function () {
      return new Promise(function ($return) {
        expect(global.nativeWatermelonCreateAdapter).toBe(undefined);
        expect(_reactNative.TurboModuleRegistry.get('WMDatabaseJSIBridge')).toBeTruthy();
        expect(typeof global.nativeWatermelonCreateAdapter).toBe('function');
        return $return();
      });
    });
    configurations.forEach(function ({
      name: name,
      options: options,
      expectedDispatcherType: expectedDispatcherType
    }) {
      spec.it("reopens, reads and writes a file written before the reload (".concat(name, ")"), function () {
        return new Promise(function ($return, $error) {
          var sqliteAdapter, adapter;
          sqliteAdapter = new _index.default((0, _extends2.default)({
            schema: _helpers.testSchema,
            dbName: _fileCompatibility.RELOAD_TEST_DB_NAME
          }, options));
          expect(sqliteAdapter._dispatcherType).toBe(expectedDispatcherType);
          adapter = new _compat.default(sqliteAdapter);
          return Promise.resolve((0, _fileCompatibility.expectFixture)(adapter)).then(function () {
            try {
              return Promise.resolve(adapter.setLocal("written after reload (".concat(name, ")"), 'ok')).then(function () {
                try {
                  return Promise.resolve(adapter.getLocal("written after reload (".concat(name, ")"))).then(function ($await_3) {
                    try {
                      expect($await_3).toBe('ok');
                      return $return();
                    } catch ($boundEx) {
                      return $error($boundEx);
                    }
                  }, $error);
                } catch ($boundEx) {
                  return $error($boundEx);
                }
              }, $error);
            } catch ($boundEx) {
              return $error($boundEx);
            }
          }, $error);
        });
      });
    });
  });
};
var _default = exports.default = SQLiteAdapterReloadTest;
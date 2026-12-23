// @flow strict-local
// TurboModule spec of the JSI SQLite adapter (native/android-jsi WatermelonDBJSIModule).
// Read by React Native codegen: keep it a plain spec file.
//
// The module installs global.nativeWatermelonCreateAdapter itself when React Native creates it
// (TurboModuleWithJSIBindings), so requiring this file is what installs JSI.

// This project's Flow config ignores react-native; React Native codegen reads these types.
// $FlowFixMe[cannot-resolve-module]
import type { TurboModule } from 'react-native/Libraries/TurboModule/RCTExport'
import { TurboModuleRegistry } from 'react-native'

export interface Spec extends TurboModule {
  // Kept for older callers: returns whether the bindings are installed
  +install: () => boolean;
}

export default (TurboModuleRegistry.get<Spec>('WMDatabaseJSIBridge'): ?Spec)

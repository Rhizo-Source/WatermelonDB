// @flow

import { NativeModules } from 'react-native'
import SQLiteAdapterTest from '../adapters/sqlite/integrationTest'
import SQLiteAdapterReloadTest from '../adapters/sqlite/reloadIntegrationTest'

// The Android instrumented test reloads the JS runtime after the main suite and exposes the
// current phase as a BridgeTestReporter constant (native/androidTest).
const isAfterReload = NativeModules.BridgeTestReporter?.phase === 'afterReload'

export default ((isAfterReload ? [SQLiteAdapterReloadTest] : [SQLiteAdapterTest]): any[])

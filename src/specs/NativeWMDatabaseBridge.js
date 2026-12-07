// @flow strict-local
// TurboModule spec of the asynchronous SQLite adapter (native/android WMDatabaseBridge).
// Read by React Native codegen: keep it a plain spec file.

// This project's Flow config ignores react-native; React Native codegen reads these types.
// $FlowFixMe[cannot-resolve-module]
import type { TurboModule } from 'react-native/Libraries/TurboModule/RCTExport'
// $FlowFixMe[cannot-resolve-module]
import type { Int32, UnsafeObject } from 'react-native/Libraries/Types/CodegenTypes'
import { TurboModuleRegistry } from 'react-native'

export interface Spec extends TurboModule {
  // Resolves { code: 'ok' | 'schema_needed' | 'migrations_needed', databaseVersion? }
  +initialize: (
    tag: Int32,
    databaseName: string,
    schemaVersion: Int32,
    unsafeNativeReuse: boolean,
  ) => Promise<UnsafeObject>;
  +setUpWithSchema: (
    tag: Int32,
    databaseName: string,
    schema: string,
    schemaVersion: Int32,
    unsafeNativeReuse: boolean,
  ) => Promise<boolean>;
  +setUpWithMigrations: (
    tag: Int32,
    databaseName: string,
    migrations: string,
    fromVersion: Int32,
    toVersion: Int32,
    unsafeNativeReuse: boolean,
  ) => Promise<boolean>;
  // A raw record, its id when the record is already cached in JS, or null
  +find: (tag: Int32, table: string, id: string) => Promise<mixed>;
  +query: (tag: Int32, table: string, query: string, args: Array<mixed>) => Promise<Array<mixed>>;
  +queryIds: (tag: Int32, query: string, args: Array<mixed>) => Promise<Array<string>>;
  +unsafeQueryRaw: (tag: Int32, query: string, args: Array<mixed>) => Promise<Array<mixed>>;
  +count: (tag: Int32, query: string, args: Array<mixed>) => Promise<number>;
  +batch: (tag: Int32, operations: Array<mixed>) => Promise<boolean>;
  +unsafeResetDatabase: (tag: Int32, schema: string, schemaVersion: Int32) => Promise<void>;
  +getLocal: (tag: Int32, key: string) => Promise<?string>;
  // ['result', value] or ['error', message]
  +unsafeGetLocalSynchronously: (tag: Int32, key: string) => Array<?string>;
  +provideSyncJson: (id: Int32, json: string) => Promise<boolean>;
  +getRandomBytes: (count: Int32) => Array<Int32>;
}

export default (TurboModuleRegistry.get<Spec>('WMDatabaseBridge'): ?Spec)

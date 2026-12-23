# Android native integration tests

A React Native app (same setup as a production app: new architecture, bridgeless, Hermes) that
bundles the library from `../../src` and runs the integration suite on a device or emulator, once
with the asynchronous adapter and once with the JSI adapter.

```sh
yarn test:android   # from the repository root, with a device or emulator connected
```

`BridgeTest` launches the app and waits for the JS report sent through `BridgeTestReporter`.
The JS is bundled into the debug APK (development mode), so no Metro server is needed.

## Database file fixtures

`android/app/src/main/assets/fixtures/` holds database files written by the JSI adapter of an older
native build. The integration suite opens each of them with the current build, checks every record
and setting (`src/adapters/sqlite/__tests__/fileCompatibility.js`) and migrates it, because devices
in the field keep their files across app updates. There are two variants per SQLite version:

- `-checkpointed`: everything in the main database file, as after a clean exit;
- `-pending-wal`: data still in the write-ahead log, as when the app process is killed.

To add fixtures before changing the SQLite version (`scripts/update-sqlite.mjs`):

1. Build and install the generator on the version to freeze:
   `cd android && ./gradlew :app:installDebug -PwmEntryFile=../../generate-fixtures.js`
2. Run it and wait for `WATERMELON_FIXTURES_READY sqlite=<version>` in logcat:
   `adb shell pm clear com.nozbe.watermelondb && adb shell am start -n com.nozbe.watermelondb/com.nozbe.watermelonTest.MainActivity`
3. Pull the files without closing the app (closing would checkpoint the WAL):
   ```sh
   cd android/app/src/main/assets/fixtures
   adb exec-out run-as com.nozbe.watermelondb cat fixture-checkpointed.db > sqlite-<version>-checkpointed.db
   adb exec-out run-as com.nozbe.watermelondb cat fixture-pending-wal.db > sqlite-<version>-pending-wal.db
   adb exec-out run-as com.nozbe.watermelondb cat fixture-pending-wal.db-wal > sqlite-<version>-pending-wal.db-wal
   ```
4. List them in `FIXTURES` in `fileCompatibility.js`. Keep the older ones: each is a version a
   device may still hold.

<p align="center">
  <img src="https://github.com/Rhizo-Source/WatermelonDB/raw/master/assets/logo-horizontal2.png" alt="WatermelonDB" width="539" />
</p>

<h4 align="center">
  A reactive database framework for React and React Native, maintained by Abeya for its mobile app
</h4>

This is Abeya's fork of [Nozbe/WatermelonDB](https://github.com/Nozbe/WatermelonDB). It keeps the upstream JavaScript API and modernizes the native side, mostly on Android, so the library runs on current React Native versions without patches or third-party plugins.

|                      |                                                                              |
| -------------------- | ---------------------------------------------------------------------------- |
| Current version      | `0.28.1-abeya.2`                                                             |
| Upstream base        | `0.28.1-0`                                                                   |
| Tested with          | React Native 0.88, new architecture (bridgeless), Hermes, AGP 9, Gradle 9.4  |
| SQLite (Android JSI) | 3.54.1, compiled into the library                                            |
| Distribution         | Git tags on this repository, not npm                                         |

**Contents:** [What it does](#what-it-does) · [Using it in an app](#using-it-in-an-app) · [What changed from upstream](#what-changed-from-upstream) · [Working on the fork](#working-on-the-fork) · [Known gaps](#known-gaps)

## What it does

WatermelonDB stores data in SQLite and loads records only when they are queried, so an app launches fast even with tens of thousands of records. Queries are observable: when a record changes, the components that depend on it re-render.

We use it as the local source of truth of an offline-first app: screens read from and write to WatermelonDB, and a sync layer exchanges changes with the backend when the device is online.

```js
class Post extends Model {
  static table = 'posts'
  static associations = { comments: { type: 'has_many', foreignKey: 'post_id' } }

  @field('name') name
  @children('comments') comments
}

const PostView = ({ post, comments }) => (
  <View>
    <Text>{post.name}</Text>
    {comments.map((comment) => (
      <Text key={comment.id}>{comment.body}</Text>
    ))}
  </View>
)

// Re-renders when the post or its comments change
const EnhancedPost = withObservables(['post'], ({ post }) => ({
  post,
  comments: post.comments,
}))(PostView)
```

The [upstream documentation](https://watermelondb.dev/docs) remains the reference for models, queries, writers, migrations and sync. The exception is Android installation: follow this README instead.

## Using it in an app

### 1. Install a tagged version

```json
"@nozbe/watermelondb": "github:Rhizo-Source/WatermelonDB#v0.28.1-abeya.2"
```

The package name is still `@nozbe/watermelondb`, so imports do not change. Always point to a tag: `master` contains the sources, not the built package.

### 2. Configure Babel

Models need legacy decorators and class properties compiled in loose mode. With Expo and Hermes v1, apply these transforms only to the model files, because applying them globally breaks other libraries:

```js
module.exports = function (api) {
  api.cache(true)
  return {
    presets: [['babel-preset-expo', { decorators: false }]],
    overrides: [
      {
        // Must be a function: Metro also loads this config without a filename
        test: (filename) => !!filename && /database[/\\]models[/\\]/.test(filename),
        plugins: [
          ['@babel/plugin-proposal-decorators', { legacy: true }],
          ['@babel/plugin-transform-class-properties', { loose: true }],
        ],
      },
    ],
  }
}
```

### 3. Set up the native side

**Android:** nothing to add. Autolinking provides both the asynchronous and JSI adapters, and the ProGuard/R8 rules ship with the library. When migrating from upstream, remove:

- the `watermelondb-jsi` project from `settings.gradle` and `app/build.gradle` (`native/android-jsi` is no longer a Gradle project)
- `WatermelonDBJSIPackage` from `MainApplication` (it is now empty and deprecated)
- any Expo config plugin that performs those edits

**iOS:** nothing to add with Expo, whose autolinking finds both WatermelonDB and its `simdjson` dependency. Without Expo autolinking, declare `simdjson` in the `Podfile`:

```ruby
pod 'simdjson', path: '../node_modules/@nozbe/simdjson', modular_headers: true
```

### 4. Create the database

```js
import { Database } from '@nozbe/watermelondb'
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite'

const adapter = new SQLiteAdapter({
  schema,
  migrations,
  jsi: true,
  onSetUpError: (error) => {
    // Report the error
  },
})

export const database = new Database({ adapter, modelClasses })
```

With `jsi: true`, the app calls SQLite synchronously through JSI. If JSI is unavailable, the library logs a warning and falls back to the asynchronous adapter. JSI is also required for turbo sync (`unsafeTurbo: true`), which we use for the first full sync.

### Upgrading

Change the tag, reinstall, then rebuild the native app if the release touches native code. An over-the-air update cannot deliver native changes, so give that build a new Expo `runtimeVersion`.

## What changed from upstream

### 0.28.1-abeya.2 (December 2026)

- **TurboModules on Android.** Both adapters are TurboModules with Codegen specs in `src/specs`, and no longer depend on React Native's legacy interop layer. JSI bindings are installed by React Native in each JS runtime, including after a reload.
- **One autolinked Android module.** It contains both adapters, so JSI needs no manual setup.
- **SQLite 3.54.1 for Android JSI.** The official SQLite source is included in this repository and replaces `@nozbe/sqlite` 3.46.0. Opening and migrating files written by 3.46.0 is tested.
- **Shared native libraries.** The JSI adapter links React Native's own JSI and the shared C++ standard library, instead of embedding a second copy of each.
- **Integration tests on React Native 0.88.** The Android test app covers both adapters, 5,000-record batches, database upgrades and JS runtime reloads.

### 0.28.1-abeya.1 (December 2026)

- **AGP 9 support.** The Android build no longer relies on `BuildConfig`, targets Java 17, takes its SDK versions from the host app and ships its own ProGuard/R8 rules.
- **Monorepo support.** Native dependencies are resolved with Node, so a hoisted `node_modules` is not required.
- **React Native 0.88 support.** Removed `RCTCxxBridge` on iOS and `onCatalystInstanceDestroy` on Android.
- **Package fixes.** The published `types` path is valid, and `@babel/runtime` includes the fix for GHSA-968p-4wvh-cqc8.
- **Installation from Git.** `scripts/release-git.mjs` publishes the built package as a tag.

## Working on the fork

### Repository layout

| Path                    | Content                                                            |
| ----------------------- | ------------------------------------------------------------------ |
| `src/`                  | JavaScript sources (Flow) and TypeScript definitions               |
| `src/specs/`            | TurboModule specs                                                  |
| `native/shared/`        | C++ database code used by the JSI adapters                         |
| `native/android/`       | Android module: Gradle build and asynchronous adapter              |
| `native/android-jsi/`   | Android JSI sources and SQLite, compiled by `native/android/`      |
| `native/ios/`           | iOS module                                                         |
| `native/androidTest/`   | React Native 0.88 app that runs the Android integration tests      |

Sources live on `master`, and changes are merged through pull requests. The `release` branch contains only built packages, with one commit and one tag per version. Never edit it by hand.

### Test

```sh
yarn                # install dependencies
yarn ci:check       # Jest, ESLint, Flow, TypeScript and TSLint
yarn test:android   # integration tests, with a device or emulator connected
```

Run `yarn test:android` for any change to native code, specs or the SQLite adapter. See the [Android test README](https://github.com/Rhizo-Source/WatermelonDB/blob/master/native/androidTest/README.md) for details.

### Release

1. Set the new version in `package.json` (`0.28.1-abeya.3`, for example), update this README and merge to `master`.
2. From an up-to-date and clean `master`, build and create the release locally:

   ```sh
   git fetch origin --tags
   git branch --force release origin/release   # the script needs an up-to-date local branch
   yarn build
   node scripts/release-git.mjs
   ```

3. Check the `release` commit, then push the branch and the tag:

   ```sh
   git push origin release v0.28.1-abeya.3
   ```

4. Update the tag in the app and rebuild it.

Never move a published tag, because app lockfiles pin the commit behind it. Publish a new version instead.

### Update SQLite

Add database fixtures for the current version first, as described in the [Android test README](https://github.com/Rhizo-Source/WatermelonDB/blob/master/native/androidTest/README.md#database-file-fixtures). Then take the version and hash from the [SQLite download page](https://www.sqlite.org/download.html) and run:

```sh
node scripts/update-sqlite.mjs <version> <sha3-256>
yarn test:android
```

### Merge upstream changes

```sh
git remote add upstream https://github.com/Nozbe/WatermelonDB.git   # first time only
git fetch upstream
git switch -c chore/merge-upstream master
git merge upstream/master
```

Expect conflicts in `native/android` and `native/android-jsi`, where the fork differs most.

## Known gaps

- **iOS is less modernized than Android.** It still uses a legacy native module and the system SQLite, and its test app still runs React Native 0.74.
- **The CI workflow is outdated for Android.** Its job still expects the test app's previous layout, so run the Android tests locally. `yarn ktlint` has the same problem.
- **Windows is unmaintained**, as it is upstream.
- **`docs-website/` still contains the upstream documentation**, including the old Android JSI installation steps.

## Credits and license

WatermelonDB was created by [Nozbe](https://github.com/Nozbe). Its main author is [Radek Pietruszewski](https://github.com/radex), with the help of [many contributors](https://github.com/Nozbe/WatermelonDB/graphs/contributors).

It is available under the [MIT license](https://github.com/Rhizo-Source/WatermelonDB/blob/master/LICENSE).

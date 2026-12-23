const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config')
const path = require('path')

const repoRoot = path.resolve(__dirname, '../..')
const emptyMock = path.resolve(repoRoot, 'src/__tests__/emptyMock')

const config = {
  watchFolders: [path.resolve(repoRoot, 'src')],
  resolver: {
    // The library sources live outside this app: resolve their imports from this
    // app's node_modules only, never from the repository root (older toolchain).
    nodeModulesPaths: [path.resolve(__dirname, 'node_modules')],
    disableHierarchicalLookup: true,
    // The `expect` package used by the tests expects a Node environment.
    extraNodeModules: {
      fs: emptyMock,
      'graceful-fs': emptyMock,
      module: emptyMock,
      assert: emptyMock,
      stream: emptyMock,
      constants: emptyMock,
    },
    // The integration tests live in __tests__ folders, which must be bundled.
    blockList: [/\/node_modules\/.*\/__tests__\/.*/],
  },
}

module.exports = mergeConfig(getDefaultConfig(__dirname), config)

const path = require('path')

const librarySources = path.resolve(__dirname, '../../src')

module.exports = {
  presets: ['module:@react-native/babel-preset'],
  overrides: [
    {
      // The library models use legacy decorators, which need class properties
      // transformed with loose semantics after them (Hermes v1 keeps native class
      // fields otherwise). Scoped to the library so React Native internals are
      // compiled exactly as in a regular app.
      test: (filename) => !!filename && filename.startsWith(librarySources),
      plugins: [
        ['@babel/plugin-proposal-decorators', { legacy: true }],
        ['@babel/plugin-transform-class-properties', { loose: true }],
      ],
    },
  ],
}

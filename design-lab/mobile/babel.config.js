// Expo's default preset, plus the step that strips debug logging from store builds.
const path = require('node:path');

// babel-preset-expo is installed under expo/ in this workspace, not hoisted.
const expoPreset = require.resolve('babel-preset-expo', { paths: [path.dirname(require.resolve('expo/package.json'))] });

module.exports = function (api) {
  api.cache.using(() => `${process.env.NODE_ENV}|${process.env.EXPO_PUBLIC_RB_DEBUG}`);
  return {
    presets: [expoPreset],
    plugins: ['./plugins/babel-strip-debug.cjs'],
  };
};

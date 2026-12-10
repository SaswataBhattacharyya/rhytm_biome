// Expo SDK 52+ configures npm-workspace monorepos automatically
// (watchFolders + nodeModulesPaths). Kept explicit so Codex can adjust.
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Store builds: swap the debug logger for a no-op stand-in, so no logging or
// redaction code ships. Debug builds (Metro dev, or EXPO_PUBLIC_RB_DEBUG=1) keep it.
const LOGGER = '@rb-lab/shared/src/debug/logger';
const NOOP = path.resolve(__dirname, '../shared/src/debug/noop.ts');
const keepDebug = (dev) => dev || process.env.EXPO_PUBLIC_RB_DEBUG === '1';
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === LOGGER && !keepDebug(context.dev ?? process.env.NODE_ENV !== 'production')) {
    return { type: 'sourceFile', filePath: NOOP };
  }
  return (upstream ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;

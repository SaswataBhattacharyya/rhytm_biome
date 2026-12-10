// Debug preview builds only (EXPO_PUBLIC_RB_DEBUG=1): let the app send debug
// logs over plain HTTP to the local collector (127.0.0.1 via `adb reverse`,
// 10.0.2.2 for the emulator host). Every other address stays HTTPS-only.
// Store builds are untouched: this plugin does nothing without the variable.
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');

const XML = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">127.0.0.1</domain>
    <domain includeSubdomains="false">localhost</domain>
    <domain includeSubdomains="false">10.0.2.2</domain>
  </domain-config>
</network-security-config>
`;

module.exports = function withDebugCollector(config) {
  if (process.env.EXPO_PUBLIC_RB_DEBUG !== '1') return config;
  config = withDangerousMod(config, ['android', async (cfg) => {
    const dir = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, 'rb_debug_network.xml'), XML);
    return cfg;
  }]);
  return withAndroidManifest(config, (cfg) => {
    cfg.modResults.manifest.application[0].$['android:networkSecurityConfig'] = '@xml/rb_debug_network';
    return cfg;
  });
};

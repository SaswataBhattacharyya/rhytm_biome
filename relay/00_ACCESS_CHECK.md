# Relay access check — 18 November 2026

Performed by Codex before any Claude dispatch.

| Check | Actual result |
|---|---|
| Claude Desktop | `/usr/bin/claude-desktop`; desktop launcher includes Code-session action |
| Standalone Claude command | `command -v claude` returned no path |
| Claude connector | None found among currently exposed tool names/descriptions |
| Desktop automation surface | CUA inventory: no native apps; only in-app/browser surfaces |
| Local Android device | host `adb devices -l`: emulator-5554, sdk_gphone64_arm64, device ready |
| Android version | `adb -s emulator-5554 shell getprop ro.build.version.release`: 16 |
| Sandbox-only ADB | Could not bind listener (Operation not permitted); approved host execution succeeded |
| Node/npm/Python | v22.23.1 / 10.9.8 / 3.13.13; stack compatibility not yet established |
| Target app/runtime | No Rhythm Biome implementation, build or server started by this relay setup |
| Claude response/job | None verified; no prompt sent automatically |

Next step: owner opens Local Code in this workspace and submits the prepared Relay 01 task. No CLI installation, account-token access, new connector/hook or internal Desktop API workaround was attempted. The manual dispatch/resume step remains necessary until a supported direct interface is established.

Desktop setup reference: [official session guidance](https://code.claude.com/docs/en/desktop). Native emulator reachability is setup evidence, not UI validation or a physical-phone test.

# Rhythm Biome

Rhythm Biome’s website, Android app and shared API pilot. The pilot uses synthetic data.

## Run locally

From the repository root, choose a local website launcher.

```sh
./start-dev.sh
./start-dev.sh --sim sim2
./start-prod.sh
```

The default address is http://127.0.0.1:3210. The sim2 option opens the synthetic Scalp reviewer scenario. The production launcher builds and serves the optimized website locally. The [API setup guide](apps/api/README.md) covers connected mode and one-time super-admin provisioning.

For Android, install the design lab dependencies with `npm ci` from `design-lab`, start an emulator, and run `npm run mobile:android` from `design-lab` with the Android SDK configured. This installs the development build and starts Metro on port 8090. The design lab guide also covers iOS development builds.

Run `npm run typecheck`, `npm run lint`, and `npm run web:build` to check the specimen. See [the design lab](design-lab/README.md) for review controls and [asset provenance](design-lab/ASSETS.md) for bundled artwork and fonts.

## Progress

- The website has the animated magnifying glass, Journeys and Wellness, Marketplace, kit and product galleries, an interactive How it works cycle and a signed-in dashboard.
- Android supports catalogue browsing and daily check-ins with offline retry and conflict resolution. Web Progress shows check-ins from the same synthetic account.
- The [loopback API](apps/api/README.md) supports sign-in, catalogue reads, account cart, delivery quotes and sandbox orders.
- The web Admin Hub supports section visibility, catalogue inventory and draft management, and controls for catalogue copy, covers, shipping weights and stock.
- [Current status](Rhythm_Biome_Codex_Planning_Pack_v0.4/docs/implementation/STATUS.md) and the [active relay](relay/README.md) describe verification and the next slice.

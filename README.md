# Rhythm Biome

Rhythm Biome’s website, Android app and shared API pilot. The pilot uses synthetic data.

## Run locally

Install and build the shared API client before checking the design lab.

```sh
npm ci
npm run build
```

Then start the frontend.

```sh
cd design-lab
npm ci
npm run web:dev
```

Open http://localhost:3210. For Android, start a compatible Android emulator with Expo Go for SDK 54, then run `npm run mobile:start` from `design-lab` and press **a** in the Expo terminal. Metro uses port 8090.

Run `npm run typecheck`, `npm run lint`, and `npm run web:build` to check the specimen. See [the design lab](design-lab/README.md) for review controls and [asset provenance](design-lab/ASSETS.md) for bundled artwork and fonts.

## Progress

- The website has Rhythm Biome’s animated magnifying glass, Tests and Products, sample reports and a signed-in dashboard.
- Android supports catalogue browsing and daily check-ins with offline retry and conflict resolution. Web Progress shows check-ins from the same synthetic account.
- The [loopback API](apps/api/README.md) supports sign-in, catalogue reads, account cart, delivery quotes and sandbox orders.
- The web Admin Hub supports section visibility publishing and read-only Tests, Kits and Products inventory for publishers.
- [Current status](Rhythm_Biome_Codex_Planning_Pack_v0.4/docs/implementation/STATUS.md) and the [active relay](relay/README.md) describe verification and the next slice.

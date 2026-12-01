// Expo owns the system theme and launch storyboard. Replace its generated
// image assets after prebuild so both systems show the same vector as A1.
const { withFinalizedMod, IOSConfig } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');

const basename = 'rhythmbiome-icon-master-';
const relative = './assets/brand/';

function attr(shape, name) {
  return shape.match(new RegExp(`\\b${name}="([^"]+)"`))?.[1];
}

function androidVector(svg, color) {
  const shapes = svg.match(/<(circle|path)\b[^>]+\/>/g);
  if (shapes?.length !== 22) throw new Error('Unexpected master launch artwork');
  const paths = shapes.map((shape) => {
    if (shape.startsWith('<path')) {
      return `<path android:pathData="${attr(shape, 'd')}" android:strokeColor="${color}" android:strokeWidth="${attr(shape, 'stroke-width')}" />`;
    }
    const [x, y, r] = ['cx', 'cy', 'r'].map((name) => Number(attr(shape, name)));
    const d = `M ${x - r},${y} a ${r},${r} 0 1,0 ${2 * r},0 a ${r},${r} 0 1,0 ${-2 * r},0 Z`;
    return `<path android:pathData="${d}" android:fillColor="${color}" />`;
  });
  return `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="288dp" android:height="288dp" android:viewportWidth="200" android:viewportHeight="200">
    <group android:translateX="50" android:translateY="50">${paths.join('\n')}</group>
  </vector>\n`;
}

module.exports = function withVectorLaunch(config) {
  config = withFinalizedMod(config, ['android', async (mod) => {
    const root = mod.modRequest.projectRoot;
    const res = path.join(root, 'android/app/src/main/res');
    const variants = [['drawable', 'bronze'], ['drawable-night', 'copper']];
    for (const [directory, shade] of variants) {
      const svg = await fs.readFile(path.join(root, relative, `${basename}${shade}.svg`), 'utf8');
      const target = path.join(res, directory);
      await fs.mkdir(target, { recursive: true });
      await fs.writeFile(path.join(target, 'splashscreen_logo.xml'), androidVector(svg, attr(svg, 'fill')));
    }
    for (const directory of await fs.readdir(res)) {
      if (/^drawable-(?:night-)?(?:mdpi|hdpi|xhdpi|xxhdpi|xxxhdpi)$/.test(directory)) {
        await fs.rm(path.join(res, directory, 'splashscreen_logo.png'), { force: true });
      }
    }
    const legacy = path.join(res, 'drawable/ic_launcher_background.xml');
    const xml = await fs.readFile(legacy, 'utf8');
    const vectorBackground = xml.replace(
      /<item>\s*<bitmap\s[^>]*android:src="@drawable\/splashscreen_logo"[^>]*\/>\s*<\/item>/,
      '<item android:gravity="center" android:drawable="@drawable/splashscreen_logo"/>',
    );
    if (vectorBackground !== xml) await fs.writeFile(legacy, vectorBackground);
    return mod;
  }]);
  return withFinalizedMod(config, ['ios', async (mod) => {
    const root = mod.modRequest.projectRoot;
    const source = IOSConfig.Paths.getSourceRoot(root);
    const images = path.join(source, 'Images.xcassets/SplashScreenLogo.imageset');
    const image = (shade) => `${basename}${shade}.svg`;
    await fs.mkdir(images, { recursive: true });
    for (const file of await fs.readdir(images)) {
      if (file.endsWith('.png')) await fs.rm(path.join(images, file));
    }
    for (const shade of ['bronze', 'copper']) {
      // Keep the official viewBox and geometry, with a fixed 144-point intrinsic size.
      const svg = await fs.readFile(path.join(root, relative, image(shade)), 'utf8');
      await fs.writeFile(path.join(images, image(shade)), svg.replace('<svg ', '<svg width="144" height="144" '));
    }
    await fs.writeFile(path.join(images, 'Contents.json'), JSON.stringify({
      images: [
        { filename: image('bronze'), idiom: 'universal' },
        { filename: image('copper'), idiom: 'universal', appearances: [{ appearance: 'luminosity', value: 'dark' }] },
      ],
      info: { author: 'xcode', version: 1 },
      properties: { 'preserves-vector-representation': true },
    }, null, 2));
    return mod;
  }]);
};

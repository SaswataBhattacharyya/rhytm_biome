import { brandMotion } from './brandMotion';

/** Shared geometry and timing from the approved Relay 18 specimen. */
export const MICROBE_STILL_PHASE = 0.875;
export const MICROBE_LOADER_BODY = '#D9B26A';
export const MICROBE_LOADER_RIM = { light: '#8A764F', dark: '#E9D6B1' };
export const MICROBE_LOADER_INK = { light: '#7A6447', dark: '#6E5A3C' };
export const microbeLapMs = (payment = false) => payment && brandMotion.paymentLap === 'calm' ? 2800 : 2400;

export type MicrobeLoaderSize = 'compact' | 'large';

function geometry(large: boolean) {
  const radius = large ? 28 : 26;
  const rx = large ? 17 : 17.5;
  const ry = large ? 6.2 : 7.6;
  const rimWidth = large ? 2.3 : 4.4;
  const pairs = large ? 4 : 3;
  const bubbles = large ? [[56, 2.7, 0.55], [72, 2.1, 0.38], [86, 1.6, 0.22]] : [[60, 3.6, 0.55], [80, 2.8, 0.36], [97, 2.1, 0.2]];
  return {
    size: large ? 64 : 24,
    y: 50 - radius,
    rx, ry, rimWidth,
    ciliaWidth: large ? 1.9 : 4.2,
    bubbleWidth: large ? 1.3 : 2.6,
    bubbles: bubbles.map(([angle, r, opacity]) => {
      const radians = (-90 - angle) * Math.PI / 180;
      return { cx: 50 + radius * Math.cos(radians), cy: 50 + radius * Math.sin(radians), r, opacity };
    }),
    cilia: Array.from({ length: pairs }, (_, i) => i / (pairs - 1)).flatMap(position =>
      [1, -1].map(side => {
        const length = (large ? 9.2 : 8.6) * (1 - 0.12 * position) * (side < 0 ? 1.05 : 0.95);
        return {
          x: rx * (0.55 - position),
          y: side * (ry - rimWidth * 0.35),
          side,
          angleScale: side * (side < 0 ? 1.08 : 0.92),
          lag: 0.035 * position,
          path: `M0 0Q${length * 0.5} ${-length * (large ? 0.2 : 0.16) * side} ${length} 0`,
        };
      }),
    ),
    interior: large ? {
      membrane: [-0.5, 0.5].map(offset => `M${-rx + ry * 0.62} ${ry * offset}H${rx - ry * 0.62}`).join(' '),
      nucleoid: 'M' + Array.from({ length: 49 }, (_, i) => {
        const t = i / 48 * 2 * Math.PI;
        const x = -1.5 + rx * 0.46 * (1 + 0.06 * Math.sin(3 * t + 0.7)) * Math.cos(t);
        const y = ry * 0.3 * (1 + 0.12 * Math.sin(5 * t - 0.3)) * Math.sin(t);
        return `${x.toFixed(2)} ${y.toFixed(2)}`;
      }).join('L') + 'Z',
      granules: [[10.5, -1.2], [12.6, 1.6], [-12.4, 1.2]],
    } : null,
  };
}

export const microbeLoaderArtwork = { compact: geometry(false), large: geometry(true) };

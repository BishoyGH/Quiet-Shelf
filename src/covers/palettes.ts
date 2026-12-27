// The colours of the covers.
export type Palette = {
  top: string;
  mid: string;
  horizon: string;
  light: string;
  far: string;
  near: string;
  night: boolean;
};
const palette = (top: string, mid: string, horizon: string, light: string, far: string, near: string, night = false) =>
  ({ top, mid, horizon, light, far, near, night }) satisfies Palette;

export const PALETTES = {
  mint: palette('#1f6f78', '#8ed0c0', '#fbf1d0', '#fffdf0', '#5fb0a4', '#0b3238'),
  lilac: palette('#5d4a8c', '#b79ad6', '#fde4d8', '#fffaf0', '#9279bb', '#241845'),
  coral: palette('#d9604a', '#f7a57a', '#fff0d0', '#fffdf2', '#d9785a', '#4a1420'),
  olive: palette('#4b5a2c', '#a9ad5a', '#f8ecb4', '#fffbe4', '#87914a', '#1c240e'),
  night: palette('#071330', '#1b3a6b', '#5f8fb0', '#fdf3cf', '#46749a', '#050b1c', true),
  teal: palette('#04211f', '#0d5250', '#5fae96', '#f4ffd9', '#3d8a7c', '#020f10', true),
  blood: palette('#24040c', '#8b1426', '#f0633a', '#ffd9a0', '#b3283a', '#16030a', true),
  violet: palette('#160b33', '#54307f', '#e58aa0', '#ffe6c4', '#8a539a', '#0d0620', true),
  dusk: palette('#2b2a5e', '#c4547a', '#ffb35c', '#fff0c0', '#a54a74', '#1a1236'),
  gold: palette('#9c4a1c', '#ea9a3a', '#ffe09a', '#fffbe0', '#cf7c35', '#3a1509'),
  rose: palette('#7a3a72', '#f08a9c', '#ffd6b8', '#fff6e0', '#cc6c8e', '#3a1236'),
  snow: palette('#3b5b86', '#8fb2cf', '#e9f1f5', '#ffffff', '#a9c3d8', '#16273f'),
  winter: palette('#0d1c3c', '#37598c', '#b9cfe0', '#fff9e2', '#7fa0c4', '#0a1530', true),
  day: palette('#2a8fc7', '#8fd6e8', '#fdf6d0', '#ffffff', '#6dbcb8', '#0d4a50'),
  lime: palette('#1c5a4a', '#7cc08a', '#f4f0b0', '#fffde0', '#5fa67c', '#0a2a25'),
  ember: palette('#1a1420', '#6a3a3f', '#f29a55', '#ffe2a8', '#8a4a48', '#120b12', true),
  ice: palette('#0b3a52', '#3f9db5', '#d8f3ee', '#ffffff', '#7cc4cd', '#06222f'),
};
export type PaletteName = keyof typeof PALETTES;

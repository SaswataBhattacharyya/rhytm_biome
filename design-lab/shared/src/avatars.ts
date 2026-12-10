/** Original abstract avatar presets: a soft colour field with a simple motif (drawn by web and app). */
export type AvatarMotif = 'dots' | 'rings' | 'wave' | 'leaf' | 'sun' | 'drop' | 'spiral' | 'cells';
export const AVATAR_PRESETS: readonly { id: string; label: string; bg: string; fg: string; motif: AvatarMotif }[] = [
  { id: 'sage', label: 'Sage cells', bg: '#dfe9e1', fg: '#2f6b55', motif: 'cells' },
  { id: 'apricot', label: 'Apricot sun', bg: '#fbe3cf', fg: '#b4572a', motif: 'sun' },
  { id: 'teal', label: 'Teal rings', bg: '#d4ecec', fg: '#0f5c5e', motif: 'rings' },
  { id: 'rose', label: 'Rose wave', bg: '#f6dde2', fg: '#a3415a', motif: 'wave' },
  { id: 'saffron', label: 'Saffron dots', bg: '#fbefc8', fg: '#a8740c', motif: 'dots' },
  { id: 'lilac', label: 'Lilac spiral', bg: '#e6e0f3', fg: '#5b4a91', motif: 'spiral' },
  { id: 'leaf', label: 'Green leaf', bg: '#e3efd2', fg: '#4d7a1f', motif: 'leaf' },
  { id: 'sky', label: 'Blue drop', bg: '#dbe8f6', fg: '#2c5f93', motif: 'drop' },
];

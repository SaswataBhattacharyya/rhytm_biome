'use client';

/**
 * Account avatar: an uploaded photo, one of the preset illustrations, or the
 * account initials. Used in the site header and on Profile.
 */
import { useEffect, useState } from 'react';
import { AVATAR_PRESETS, accountInitials } from '@rb-lab/shared';

export { AVATAR_PRESETS };
import { useDailySession } from '../DailySession';
import { AVATAR_EVENT, loadAvatar, saveAvatar, type AvatarChoice } from '../../lib/previewStores';

export function PresetArt({ id }: { id: string }) {
  const p = AVATAR_PRESETS.find((x) => x.id === id) ?? AVATAR_PRESETS[0];
  const f = p.fg;
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect width="48" height="48" fill={p.bg} />
      {p.motif === 'cells' && (<g fill="none" stroke={f} strokeWidth="2.4"><ellipse cx="19" cy="21" rx="9" ry="7" /><ellipse cx="30" cy="29" rx="8" ry="6" /><circle cx="19" cy="21" r="2" fill={f} /><circle cx="30" cy="29" r="2" fill={f} /></g>)}
      {p.motif === 'sun' && (<g fill={f}><circle cx="24" cy="24" r="7" />{Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <circle key={i} cx={24 + Math.cos(a) * 13} cy={24 + Math.sin(a) * 13} r="2.2" />; })}</g>)}
      {p.motif === 'rings' && (<g fill="none" stroke={f} strokeWidth="2.4"><circle cx="24" cy="24" r="5" /><circle cx="24" cy="24" r="11" /><circle cx="24" cy="24" r="17" opacity=".5" /></g>)}
      {p.motif === 'wave' && (<g fill="none" stroke={f} strokeWidth="2.6" strokeLinecap="round"><path d="M8 19c4-4 8-4 12 0s8 4 12 0 8-4 8-4" /><path d="M8 27c4-4 8-4 12 0s8 4 12 0 8-4 8-4" /><path d="M8 35c4-4 8-4 12 0s8 4 12 0 8-4 8-4" opacity=".5" /></g>)}
      {p.motif === 'dots' && (<g fill={f}>{[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={14 + c * 10} cy={14 + r * 10} r={(r + c) % 2 ? 2.2 : 3.2} />))}</g>)}
      {p.motif === 'spiral' && (<path d="M24 24m0-2a2 2 0 1 1-2 2 5 5 0 0 1 5-5 8 8 0 0 1 8 8 11 11 0 0 1-11 11 14 14 0 0 1-14-14" fill="none" stroke={f} strokeWidth="2.6" strokeLinecap="round" />)}
      {p.motif === 'leaf' && (<g fill="none" stroke={f} strokeWidth="2.6" strokeLinecap="round"><path d="M13 35C13 21 22 13 36 13c0 14-8 22-22 22z" fill={f} fillOpacity=".18" /><path d="M14 34l14-14" /></g>)}
      {p.motif === 'drop' && (<path d="M24 11c6 8 10 13 10 18a10 10 0 0 1-20 0c0-5 4-10 10-18z" fill={f} fillOpacity=".85" />)}
    </svg>
  );
}

export function useAvatar(): [AvatarChoice, (c: AvatarChoice) => void] {
  const daily = useDailySession();
  const userId = daily?.state.status === 'signedIn' ? daily.state.userId ?? 'preview' : null;
  const [choice, setChoice] = useState<AvatarChoice>(null);
  useEffect(() => {
    if (!userId) { setChoice(null); return; }
    const sync = () => setChoice(loadAvatar(userId));
    sync();
    window.addEventListener(AVATAR_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(AVATAR_EVENT, sync); window.removeEventListener('storage', sync); };
  }, [userId]);
  return [choice, (c) => { if (userId) saveAvatar(userId, c); }];
}

export function UserAvatar({ size = 36 }: { size?: number }) {
  const daily = useDailySession();
  const [choice] = useAvatar();
  const initials = accountInitials(daily?.state.email);
  return (
    <span className="account-avatar" data-kind={choice?.kind ?? 'initials'} style={{ width: size, height: size }} aria-hidden="true">
      {choice?.kind === 'photo' ? <img src={choice.dataUrl} alt="" /> : choice?.kind === 'preset' ? <PresetArt id={choice.id} /> : initials}
    </span>
  );
}

/** Reads an image file, crops it to a centred square and returns a 192px JPEG data URL. */
export function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) { reject(new Error('Choose an image file (JPG, PNG or WebP).')); return; }
    if (file.size > 10 * 1024 * 1024) { reject(new Error('Choose a photo under 10 MB.')); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 192;
      const ctx = canvas.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('This browser can’t process photos.')); return; }
      ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 192, 192);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That photo couldn’t be opened.')); };
    img.src = url;
  });
}

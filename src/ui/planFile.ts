import { Platform } from 'react-native';

import { T } from './theme';

/*
 * Picking a plan image (ADR 0011). On the web: the browser's own file chooser, then the picture is shrunk to at most
 * 2400 px on its long side and saved as a JPEG, so it uploads quickly and stays under the 3 MB the rules allow. The
 * phone apps need expo-image-picker for this, which isn't added yet: there, canPickPlan is false.
 */
export const canPickPlan = Platform.OS === 'web' && typeof document !== 'undefined';

const MAX_PX = 2400;
const MAX_BYTES = 3 * 1024 * 1024;

export interface PickedPlan { blob: Blob; pxW: number; pxH: number }

/** Opens the file chooser; null if the person cancels. Throws with a plain message if the file isn't a picture we can read. */
export async function pickPlanImage(): Promise<PickedPlan | null> {
  if (!canPickPlan) return null;
  const file = await new Promise<File | null>(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
  return file ? shrink(file) : null;
}

async function shrink(file: Blob): Promise<PickedPlan> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('That file isn’t a picture this browser can open. Try a JPEG or PNG, or a screenshot.'));
      el.src = url;
    });
    const k = Math.min(1, MAX_PX / Math.max(img.naturalWidth, img.naturalHeight));
    const pxW = Math.max(1, Math.round(img.naturalWidth * k)), pxH = Math.max(1, Math.round(img.naturalHeight * k));
    const canvas = document.createElement('canvas');
    canvas.width = pxW;
    canvas.height = pxH;
    const g = canvas.getContext('2d')!;
    g.fillStyle = T.white; // a see-through PNG would turn black as a JPEG
    g.fillRect(0, 0, pxW, pxH);
    g.drawImage(img, 0, 0, pxW, pxH);
    for (const quality of [0.85, 0.7, 0.55]) {
      const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', quality));
      if (blob && blob.size <= MAX_BYTES) return { blob, pxW, pxH };
    }
    throw new Error('That picture is too detailed to store. Try a smaller screenshot.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

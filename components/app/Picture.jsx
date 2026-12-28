'use client';

import { useState } from 'react';
import { savePicture } from '@/app/(members)/actions/member';

const sizes = { photo: 480, logo: 480, gallery: 1000 }; /* the longest edge, in pixels */

/* Makes the chosen picture small in the browser before sending it, so phone photos upload quickly */
async function shrink(file, which) {
  const square = which === 'photo';
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const edge = Math.min(image.width, image.height);
  const scale = Math.min(1, sizes[which] / (square ? edge : Math.max(image.width, image.height)));
  canvas.width = Math.round((square ? edge : image.width) * scale);
  canvas.height = Math.round((square ? edge : image.height) * scale);
  canvas.getContext('2d').drawImage(image, (canvas.width - image.width * scale) / 2, (canvas.height - image.height * scale) / 2, image.width * scale, image.height * scale);
  return new Promise(resolve => canvas.toBlob(resolve, which === 'logo' ? 'image/png' : 'image/jpeg', 0.82));
}

export default function Picture({ which, label, children }) {
  const [state, setState] = useState('');
  const pick = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setState('Saving…');
    try {
      const { error } = await savePicture(which, await shrink(file, which));
      setState(error ?? 'Saved');
    } catch {
      setState('That picture could not be used. Please try a JPG or PNG.');
    }
  };
  return <div>{children}<div><label className="btn plain small">{label}<input type="file" accept="image/*" onChange={pick} /></label>{state && <p role="status"><small>{state}</small></p>}</div></div>;
}

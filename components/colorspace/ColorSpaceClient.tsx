'use client';

import dynamic from 'next/dynamic';

// three.js needs the browser (WebGL), so skip server rendering entirely.
const ColorSpaceScene = dynamic(() => import('./ColorSpaceScene'), { ssr: false });

export default function ColorSpaceClient() {
  return <ColorSpaceScene />;
}

import type { Metadata } from 'next';
import ColorSpaceClient from '@/components/colorspace/ColorSpaceClient';

export const metadata: Metadata = {
  title: "Color Space · Christina's Cozy Chaos",
  description: 'An interactive 3D map of color you can float through.',
};

export default function ColorSpacePage() {
  return <ColorSpaceClient />;
}

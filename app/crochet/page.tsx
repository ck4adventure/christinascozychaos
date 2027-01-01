import type { Metadata } from 'next';
import CrochetClient from '@/components/crochet/CrochetClient';

export const metadata: Metadata = {
  title: "Crochet · Christina's Cozy Chaos",
  description: 'Stack rows of crochet stitches and preview how the fabric will look.',
};

export default function CrochetPage() {
  return <CrochetClient />;
}

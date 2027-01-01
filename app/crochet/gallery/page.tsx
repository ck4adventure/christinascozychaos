import type { Metadata } from 'next';
import GlyphGallery from '@/components/crochet/GlyphGallery';

export const metadata: Metadata = {
  title: "Glyph gallery · Christina's Cozy Chaos",
  description: 'Every crochet stitch glyph, for tuning how the preview looks.',
};

export default function GlyphGalleryPage() {
  return <GlyphGallery />;
}

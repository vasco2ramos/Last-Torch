import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import '../src/ui/style.css';
import type { Metadata, Viewport } from 'next';
export const metadata: Metadata = { title: 'Last Torch', description: 'A dungeon party game for 4 to 8 people. Climb the mountain, kill the dragon, trust nobody.' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, themeColor: '#140d20', viewportFit: 'cover' };
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }

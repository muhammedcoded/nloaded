import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Nloaded Media | Latest News, Entertainment and More', description: 'Latest news updates, entertainment, celebrity gist, politics, business, technology, music and sports.', icons: { icon: '/favicon.webp' } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }

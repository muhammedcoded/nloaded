import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function ManagedPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = supabaseAdmin();
  if (!db) notFound();
  const { data, error } = await db.from('site_pages').select('title,body_html').eq('slug', slug).eq('status', 'published').maybeSingle();
  if (error || !data) notFound();
  return <main className="managed-page"><article><h1>{data.title}</h1><div className="managed-page-body" dangerouslySetInnerHTML={{ __html: data.body_html || '' }} /></article></main>;
}

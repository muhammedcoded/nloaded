import AdminManager from '@/components/backoffice/admin-manager';
import { supabaseAdmin } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
export const dynamic = 'force-dynamic';

const config: Record<string, { title: string; table?: string; description: string }> = {
  articles: { title: 'Articles', table: 'articles', description: 'Search, edit, publish, archive and remove newsroom content.' },
  trash: { title: 'Trash', table: 'articles', description: 'Restore deleted articles or permanently remove them.' },
  comments: { title: 'Comments', table: 'comments', description: 'Review, approve or reject reader comments.' },
  fetching: { title: 'Content Fetching', table: 'rss_sources', description: 'Manage RSS sources and their publishing permissions.' },
  ai: { title: 'AI Writing · Gemini', table: 'site_settings', description: 'Gemini Flash-Lite configuration and editorial workflow.' },
  categories: { title: 'Categories', table: 'categories', description: 'Create, rename, reorder and remove website categories.' },
  media: { title: 'Media Library', table: 'media_assets', description: 'Browse uploaded media and manage image assets.' },
  ads: { title: 'Advertisements', table: 'advertisements', description: 'Manage AdSense and custom advertising placements.' },
  homepage: { title: 'Homepage Manager', table: 'homepage_slots', description: 'Choose stories for the lead slider and homepage sections.' },
  pages: { title: 'Menus & Pages', table: 'site_pages', description: 'Manage static website pages and their publishing status.' },
  users: { title: 'Users & Roles', table: 'profiles', description: 'View staff accounts and manage roles. Only Super Admin can create staff accounts.' },
  seo: { title: 'SEO & Meta', table: 'site_settings', description: 'Configure global SEO metadata and indexing settings.' },
  reports: { title: 'Reports & Analytics', table: 'articles', description: 'Review publishing totals. Visitor analytics require an analytics provider.' },
  settings: { title: 'Website Settings', table: 'site_settings', description: 'Manage website identity and publishing preferences.' },
  logs: { title: 'System Logs', table: 'activity_logs', description: 'Review administrative and system activity.' },
};

export default async function AdminSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const item = config[section];
  if (!item) notFound();
  const db = supabaseAdmin();
  let rows: Record<string, unknown>[] = [];
  let error = '';
  if (db && item.table) {
    let query = db.from(item.table).select('*').limit(200);
    if (section === 'trash' || section === 'articles') query = query.order('created_at', { ascending: false });
    else if (section === 'categories') query = query.order('sort_order', { ascending: true });
    else if (section === 'settings' || section === 'seo' || section === 'ai') query = query.order('updated_at', { ascending: false });
    else if (section === 'homepage') query = query.order('position', { ascending: true });
    else query = query.order('created_at', { ascending: false });
    if (section === 'trash') query = query.not('deleted_at', 'is', null);
    if (section === 'articles') query = query.is('deleted_at', null);
    if (section === 'fetching') query = query.order('name', { ascending: true });
    if (section === 'users') query = query.order('created_at', { ascending: false });
    if (section === 'reports') query = query.eq('status', 'published').is('deleted_at', null);
    const result = await query;
    rows = (result.data || []) as Record<string, unknown>[];
    error = result.error?.message || '';
  }
  return <AdminManager section={section} title={item.title} description={item.description} rows={rows} loadError={error} connected={!!db} />;
}

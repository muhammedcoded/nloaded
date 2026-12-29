import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { supabaseServer } from '@/lib/supabase/ssr-server';
import { supabaseAdmin } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const session = await supabaseServer();
  const admin = supabaseAdmin();
  if (!session || !admin) return NextResponse.json({ error: 'Supabase server configuration is incomplete.' }, { status: 503 });
  const { data: { user } } = await session.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  const { data: profile } = await admin.from('profiles').select('role').eq('user_id', user.id).maybeSingle();
  if (!profile || !['super_admin', 'admin', 'editor'].includes(profile.role)) return NextResponse.json({ error: 'You do not have permission to upload media.' }, { status: 403 });

  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Choose an image to upload.' }, { status: 400 });
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return NextResponse.json({ error: 'Only JPG, PNG and WebP images are accepted.' }, { status: 400 });
  if (file.size > 12 * 1024 * 1024) return NextResponse.json({ error: 'Image must be 12 MB or smaller.' }, { status: 400 });

  try {
    const source = Buffer.from(await file.arrayBuffer());
    const webp = await sharp(source, { limitInputPixels: 40_000_000 }).rotate().resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    const path = `uploads/${Date.now()}-${crypto.randomUUID()}.webp`;
    const { error: uploadError } = await admin.storage.from('nloaded-media').upload(path, webp, { contentType: 'image/webp', upsert: false });
    if (uploadError) throw uploadError;
    const { data: publicData } = admin.storage.from('nloaded-media').getPublicUrl(path);
    const { error: insertError } = await admin.from('media_assets').insert({ storage_path: path, public_url: publicData.publicUrl, mime_type: 'image/webp', size_bytes: webp.length, rights_confirmed: false });
    if (insertError) {
      await admin.storage.from('nloaded-media').remove([path]);
      throw insertError;
    }
    await admin.from('activity_logs').insert({ actor: user.id, action: 'media.uploaded', details: { path, bytes: webp.length } });
    return NextResponse.json({ ok: true, message: 'Image uploaded and optimized as WebP.' });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Image upload failed.' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    const articleSlug = typeof body.articleSlug === 'string' ? body.articleSlug : '';
    if (body.website) return NextResponse.json({ error: 'Invalid submission.' }, { status: 400 });
    if (!name || name.length > 70 || comment.length < 3 || comment.length > 2000 || !articleSlug) return NextResponse.json({ error: 'Please provide a valid name and comment.' }, { status: 400 });
    if (!Number.isInteger(body.answer) || body.answer !== Number(body.a) + Number(body.b) || body.a < 2 || body.a > 9 || body.b < 1 || body.b > 9) return NextResponse.json({ error: 'The maths answer is incorrect. Please try again.' }, { status: 400 });
    const db = supabaseAdmin();
    if (!db) return NextResponse.json({ error: 'Comments are temporarily unavailable. Please try again later.' }, { status: 503 });
    const { data: article } = await db.from('articles').select('id').eq('slug', articleSlug).eq('status', 'published').maybeSingle();
    if (!article) return NextResponse.json({ error: 'This article is not available for comments.' }, { status: 404 });
    const { data, error } = await db.from('comments').insert({ article_slug: articleSlug, name, comment, status: 'pending' }).select('id,name,comment,created_at').single();
    if (error) throw error;
    return NextResponse.json({ comment: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to submit your comment right now.' }, { status: 500 });
  }
}

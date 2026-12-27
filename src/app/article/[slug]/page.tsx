import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarDays, Clock3, Share2 } from 'lucide-react';
import { articles as localArticles } from '@/data/articles';
import { supabaseAdmin } from '@/lib/supabase/server';
import ArticleComments from '@/components/article-comments';

export const dynamic = 'force-dynamic';

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let article: any = localArticles.find(item => item.slug === slug);
  const db = supabaseAdmin();
  let comments: any[] = [];

  if (db) {
    const { data } = await db.from('articles').select('*').eq('slug', slug).eq('status', 'published').maybeSingle();
    if (data) article = { ...data, image: data.image_url, publishedAt: data.published_at, body_html: data.body_html };
    const { data: approved } = await db.from('comments').select('id,name,comment,created_at').eq('article_slug', slug).eq('status', 'approved').order('created_at', { ascending: false }).limit(50);
    comments = approved || [];
  }
  if (!article) notFound();

  const published = article.publishedAt || article.published_at || new Date().toISOString();
  const sections = Array.isArray(article.body) ? article.body : [];
  const hasHtml = typeof article.body_html === 'string' && article.body_html.trim().length > 0;

  return <>
    <div className="article-ad-strip"><span>ADVERTISEMENT</span><div className="article-banner-ad"><strong>Advertise with Nloaded Media</strong><span>Reach readers across Nigeria and beyond</span></div></div>
    <main className="article-layout">
      <aside className="article-sidebar article-sidebar-left"><div className="article-side-ad"><span>ADVERTISEMENT</span><strong>Promote your business</strong><p>Put your brand in front of engaged readers.</p><Link href="/advertise">Advertise with us</Link></div><div className="article-side-note"><strong>More from Nloaded</strong><p>News, entertainment, business, technology and more.</p><Link href="/">Explore latest stories</Link></div></aside>
      <article className="article-main">
        <Link href="/" className="article-back">← Back to Nloaded</Link>
        <div className="article-category">{article.category}</div>
        <h1>{article.title}</h1>
        {article.subtitle && <p className="article-subtitle">{article.subtitle}</p>}
        <div className="article-byline"><span>By <strong>{article.author || 'Nloaded Editorial'}</strong></span><span><CalendarDays size={15}/>{formatDate(published)}</span><span><Clock3 size={15}/>Nloaded News Desk</span></div>
        {(article.image || article.image_url) && <figure className="article-figure"><img src={article.image || article.image_url} alt={article.title}/><figcaption>{article.title}</figcaption></figure>}
        <div className="article-body">
          {sections.map((section: any, index: number) => <section key={index}>{section.heading && <h2>{section.heading}</h2>}<p>{section.text}</p></section>)}
          {hasHtml && <div dangerouslySetInnerHTML={{ __html: article.body_html }} />}
        </div>
        <div className="article-share"><span>Enjoyed this story? Share it with others.</span><span className="article-share-mark"><Share2 size={17}/> Share this story using your browser share menu.</span></div>
        <ArticleComments articleSlug={slug} initialComments={comments}/>
      </article>
      <aside className="article-sidebar article-sidebar-right"><div className="article-side-ad article-side-ad-alt"><span>ADVERTISEMENT</span><strong>Advertise here</strong><p>Reach the Nloaded audience with a custom campaign.</p><Link href="/advertise">View advertising options</Link></div><div className="article-side-note"><strong>Explore categories</strong><Link href="/category/news">Latest News</Link><Link href="/category/entertainment">Entertainment</Link><Link href="/category/technology">Technology</Link><Link href="/category/sport-football">Sports &amp; Football</Link></div></aside>
    </main>
  </>;
}

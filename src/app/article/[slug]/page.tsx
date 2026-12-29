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
    const { data } = await db.from('articles').select('*').eq('slug', slug).eq('status', 'published').is('deleted_at', null).maybeSingle();
    if (data) article = { ...data, image: data.image_url, publishedAt: data.published_at, body_html: data.body_html };
    const { data: approved } = await db.from('comments').select('id,name,comment,created_at').eq('article_slug', slug).eq('status', 'approved').order('created_at', { ascending: false }).limit(50);
    comments = approved || [];
  }
  if (!article) notFound();

  const published = article.publishedAt || article.published_at || new Date().toISOString();
  const sections = Array.isArray(article.body) ? article.body : [];
  const hasHtml = typeof article.body_html === 'string' && article.body_html.trim().length > 0;

  const related = (db ? await db.from('articles').select('slug,title,category,image_url,published_at').eq('status','published').is('deleted_at',null).neq('slug',slug).order('published_at',{ascending:false}).limit(4) : {data: [] as any[]}).data || [];
  const relatedItems = related.length ? related : localArticles.filter(item => item.slug !== slug).slice(0,4).map(item => ({slug:item.slug,title:item.title,category:item.category,image_url:item.image,published_at:item.publishedAt}));

  return <>
    <div className="utility"><div className="utility-left"><span>▦ Sat, Dec 26, 2026</span><i/><span>⌖ Lagos, Nigeria</span><i/><span>☀ 28°C</span></div><div className="utility-right"><Link href="/about">About Us</Link><i/><Link href="/advertise">Advertise</Link><i/><Link href="/contact">Contact Us</Link></div></div>
    <header className="header"><Link href="/" className="article-hamb" aria-label="Back to home">☰</Link><Link href="/" className="logo"><img src="/images/nlm-logo.webp" alt="NLM"/></Link><div className="header-ad"><b>SAMSUNG</b><strong>Galaxy S25 Ultra</strong><span>Galaxy AI ✦<small>Now More Powerful</small></span><button type="button">Buy Now →</button></div></header>
    <nav className="nav"><Link href="/">⌂ Home</Link><Link href="/latest">Latest News</Link><Link href="/trending">Trending</Link><Link href="/exclusives">Exclusives</Link><Link href="/videos">Videos</Link><Link href="/photos">Photos</Link><Link href="/events">Events</Link><Link href="/advertise">Advertise</Link><Link href="/contact">Contact Us</Link></nav>
    <main className="article-site-grid">
      <aside className="article-rail article-rail-left"><div className="article-rail-ad green"><small>Advertisement</small><strong>INFINIX</strong><b>NOTE 50 Pro+ 5G</b><p>Power, Speed and AI in Your Hands</p><a href="/advertise">Learn More →</a></div><div className="article-rail-ad gold"><small>Advertisement</small><strong>GLO</strong><b>Unlimited Your World</b><p>Fast Internet, Calls and Data</p><a href="/advertise">Learn More →</a></div></aside>
      <div className="article-center-column">
        <article className="article-main">
          <div className="article-breadcrumb"><Link href="/">Home</Link><span>›</span><Link href={`/category/${String(article.category).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}`}>{article.category}</Link><span>›</span><span>{article.title}</span></div>
          <div className="article-category">{article.category}</div>
          <h1>{article.title}</h1>
          {article.subtitle && <p className="article-subtitle">{article.subtitle}</p>}
          <div className="article-byline"><span>By <strong>{article.author || 'Nloaded Editorial'}</strong></span><span><CalendarDays size={15}/>{formatDate(published)}</span><span><Clock3 size={15}/> Nloaded News Desk</span></div>
          {(article.image || article.image_url) && <figure className="article-figure"><img src={article.image || article.image_url} alt={article.title}/><figcaption>{article.title}</figcaption></figure>}
          <div className="article-body">
            {sections.map((section: any, index: number) => <section key={index}>{section.heading && <h2>{section.heading}</h2>}<p>{section.text}</p></section>)}
            {hasHtml && <div dangerouslySetInnerHTML={{ __html: article.body_html }} />}
          </div>
          <div className="article-share"><span>Enjoyed this story? Share it with others.</span><span className="article-share-mark"><Share2 size={17}/> Share this story</span></div>
          <ArticleComments articleSlug={slug} initialComments={comments}/>
        </article>
        <section className="article-related"><div className="article-related-heading"><h2>Related Stories</h2><Link href="/latest">View all stories</Link></div><div className="article-related-grid">{relatedItems.map((item:any)=><Link href={`/article/${item.slug}`} key={item.slug} className="article-related-card"><img src={item.image_url || '/images/nlm-logo.webp'} alt=""/><span><small>{item.category}</small><strong>{item.title}</strong></span></Link>)}</div></section>
      </div>
      <aside className="article-rail article-rail-right"><div className="article-rail-ad purple"><small>Advertisement</small><strong>iPhone 17 Pro Max</strong><b>A new era of performance, camera and AI.</b><p>Discover the latest technology.</p><a href="/advertise">Learn More →</a></div><div className="article-rail-ad gold"><small>Advertisement</small><strong>MTN</strong><b>Stay Connected</b><p>Browse, Stream and Do More</p><a href="/advertise">Learn More →</a></div></aside>
    </main>
    <footer className="article-site-footer"><div><img src="/images/nlm-logo.webp" alt="NLM"/><p>Latest News Updates, Entertainment, Celeb Gist, Politics, Business, Technology, Music and Sports.</p></div><div><strong>Quick Links</strong><Link href="/about">About Us</Link><Link href="/contact">Contact Us</Link><Link href="/advertise">Advertise With Us</Link></div><div><strong>Categories</strong><Link href="/category/news">News</Link><Link href="/category/entertainment">Entertainment</Link><Link href="/category/technology">Technology</Link></div><div><strong>Follow Us</strong><span>Instagram · Facebook · X · YouTube</span></div><small>© 2026 Nloaded Media. All Rights Reserved.</small></footer>
  </>;
}

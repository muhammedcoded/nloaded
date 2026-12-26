import Link from 'next/link';
import { notFound } from 'next/navigation';
import { categories } from '@/data/categories';
import { getArticles } from '@/lib/supabase/content';

export const dynamic = 'force-dynamic';

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();
  const articles = await getArticles();
  const items = articles.filter((article: any) => article.category === category.name);

  return (
    <main style={{ maxWidth: 1100, margin: '40px auto', padding: '0 20px' }}>
      <Link href="/" style={{ color: '#d90016' }}>← Back to Nloaded</Link>
      <h1 style={{ fontSize: 38, margin: '24px 0 8px' }}>{category.name}</h1>
      <p style={{ color: '#666', marginBottom: 28 }}>Latest stories in {category.name}.</p>
      {items.length === 0 ? <p>No articles are available in this category yet.</p> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))', gap: 22 }}>
          {items.map((article: any) => (
            <article key={article.id} style={{ border: '1px solid #e5e5e5', borderRadius: 12, overflow: 'hidden' }}>
              {article.image && <img src={article.image} alt="" style={{ width: '100%', height: 170, objectFit: 'cover' }} />}
              <div style={{ padding: 16 }}>
                <h2 style={{ fontSize: 19, lineHeight: 1.35 }}><Link href={`/article/${article.slug}`}>{article.title}</Link></h2>
                <p style={{ color: '#666', marginTop: 9 }}>{article.excerpt}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

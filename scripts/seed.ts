import {createClient} from '@supabase/supabase-js';
import {articles} from '../src/data/articles';
import {categories} from '../src/data/categories';
import {rssSources} from '../src/data/rss-sources';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key)throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running npm run seed');
const db=createClient(url,key,{auth:{persistSession:false}});
async function main(){
 const {error:catError}=await db.from('categories').upsert(categories.map((c,i)=>({name:c.name,slug:c.slug,icon:c.icon,sort_order:i+1})),{onConflict:'slug'});if(catError)throw catError;
 const {error:sourceError}=await db.from('rss_sources').upsert(rssSources.map(s=>({...s,content_rewrite_allowed:false,image_reuse_allowed:false})),{onConflict:'url'});if(sourceError)throw sourceError;
 const rows=articles.map(a=>({slug:a.slug,title:a.title,subtitle:a.subtitle,excerpt:a.excerpt,body_html:a.body.map(b=>`${b.heading?`<h2>${b.heading}</h2>`:''}<p>${b.text}</p>`).join(''),category:a.category,author:a.author,status:'published',published_at:a.publishedAt,image_url:a.image,seo_title:a.title,seo_description:a.subtitle,is_featured:!!a.featured}));
 const {error:articleError}=await db.from('articles').upsert(rows,{onConflict:'slug'});if(articleError)throw articleError;
 console.log(`Seeded ${categories.length} categories, ${rssSources.length} RSS sources and ${articles.length} articles.`);
}
main().catch(e=>{console.error(e);process.exit(1)});

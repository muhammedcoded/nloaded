import { articles as localArticles } from '@/data/articles';
import { supabaseAdmin } from './server';
export async function getArticles(){const db=supabaseAdmin();if(!db)return localArticles;const {data,error}=await db.from('articles').select('id,slug,title,subtitle,excerpt,category,author,published_at,image_url,body_html').eq('status','published').is('deleted_at',null).order('published_at',{ascending:false}).limit(100);if(error||!data?.length)return localArticles;return data.map((a:any)=>({...a,publishedAt:a.published_at,image:a.image_url,body:[]}));}

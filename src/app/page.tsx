import Site from '@/components/site';
import {getArticles} from '@/lib/supabase/content';
export const dynamic='force-dynamic';
export default async function HomePage(){ const content=await getArticles(); return <Site initialArticles={content as any}/>; }

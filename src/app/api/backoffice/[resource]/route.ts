import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/ssr-server';
import { supabaseAdmin } from '@/lib/supabase/server';

const tables:Record<string,string>={articles:'articles',trash:'articles',categories:'categories',fetching:'rss_sources',media:'media_assets',ads:'advertisements',homepage:'homepage_slots',logs:'activity_logs',users:'profiles',settings:'site_settings',seo:'site_settings',pages:'site_pages'};
const adminRoles=['super_admin','admin'];
export async function POST(request:NextRequest,{params}:{params:Promise<{resource:string}>}){
 const {resource}=await params; if(!tables[resource])return NextResponse.json({error:'Unknown backoffice module.'},{status:404});
 const auth=await supabaseServer();const db=supabaseAdmin();if(!auth||!db)return NextResponse.json({error:'Supabase is not configured.'},{status:503});
 const {data:{user}}=await auth.auth.getUser();if(!user)return NextResponse.json({error:'Please sign in again.'},{status:401});
 const {data:profile}=await db.from('profiles').select('role').eq('user_id',user.id).maybeSingle();if(!profile)return NextResponse.json({error:'Backoffice access denied.'},{status:403});
 const body=await request.json().catch(()=>({}));const action=String(body.action||'');const ids=Array.isArray(body.ids)?body.ids.filter((x:unknown)=>typeof x==='string'):[];
 if(resource==='users'&&profile.role!=='super_admin')return NextResponse.json({error:'Only Super Admin can manage staff accounts.'},{status:403});
 if(['fetching','categories','ads','homepage','settings','seo','logs','users'].includes(resource)&&!adminRoles.includes(profile.role)&&profile.role!=='super_admin')return NextResponse.json({error:'You do not have permission for this action.'},{status:403});
 try{
  if(resource==='users'&&action==='save'){
   const r=body.record||{};if(!r.email||!r.password||!r.full_name||!['editor','author'].includes(r.role))return NextResponse.json({error:'Enter a name, email, password and valid staff role.'},{status:400});
   const {data,error}=await db.auth.admin.createUser({email:r.email,password:r.password,email_confirm:true,user_metadata:{full_name:r.full_name}});if(error)throw error;
   const saved=await db.from('profiles').upsert({user_id:data.user.id,full_name:r.full_name,email:r.email,role:r.role}).select().single();if(saved.error)throw saved.error;
   return NextResponse.json({message:`${r.role} account created.`});
  }
  const table=tables[resource];
  if(action==='update'){const r={...(body.record||{})};const id=String(body.id||'');if(!id)return NextResponse.json({error:'Record id is required.'},{status:400});const {error}=await db.from(table).update(r).eq('id',id);if(error)throw error;return NextResponse.json({message:'Record updated.'});}
  if(action==='save'){
   const r={...(body.record||{})};delete r.password;delete r.email;
   if(resource==='articles'&&r.status==='published'&&!r.published_at)r.published_at=new Date().toISOString();
   if(resource==='settings'||resource==='seo'){
    if(!r.key)return NextResponse.json({error:'A setting key is required.'},{status:400});const {error}=await db.from('site_settings').upsert({key:r.key,value:typeof r.value==='string'?JSON.parse(r.value||'{}'):r.value||{}},{onConflict:'key'});if(error)throw error;return NextResponse.json({message:'Setting saved.'});
   }
   const {error}=await db.from(table).insert(r);if(error)throw error;return NextResponse.json({message:'Record created.'});
  }
  if(action==='delete'){
   if(!ids.length)return NextResponse.json({error:'Select at least one record.'},{status:400});
   if(resource==='articles'){const {error}=await db.from('articles').update({deleted_at:new Date().toISOString()}).in('id',ids);if(error)throw error;}else{const {error}=await db.from(table).delete().in('id',ids);if(error)throw error;}return NextResponse.json({message:resource==='articles'?'Article(s) moved to Trash.':'Selected record(s) deleted.'});
  }
  if(action==='restore'&&resource==='trash'){const {error}=await db.from('articles').update({deleted_at:null}).in('id',ids);if(error)throw error;return NextResponse.json({message:'Article(s) restored.'});}
  if(action==='permanent-delete'&&resource==='trash'){const {error}=await db.from('articles').delete().in('id',ids);if(error)throw error;return NextResponse.json({message:'Article(s) permanently deleted.'});}
  return NextResponse.json({error:'Unsupported action.'},{status:400});
 }catch(error){const message=error instanceof Error?error.message:'Database operation failed.';return NextResponse.json({error:message},{status:500});}
}

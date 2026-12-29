import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/ssr-server';
import { supabaseAdmin } from '@/lib/supabase/server';

const tables:Record<string,string>={articles:'articles',trash:'articles',categories:'categories',fetching:'rss_sources',media:'media_assets',ads:'advertisements',homepage:'homepage_slots',logs:'activity_logs',comments:'comments',users:'profiles',settings:'site_settings',seo:'site_settings',pages:'site_pages'};
const adminRoles=['super_admin','admin'];
export async function POST(request:NextRequest,{params}:{params:Promise<{resource:string}>}){
 const {resource}=await params; if(!tables[resource])return NextResponse.json({error:'Unknown backoffice module.'},{status:404});
 const auth=await supabaseServer();const db=supabaseAdmin();if(!auth||!db)return NextResponse.json({error:'Supabase is not configured.'},{status:503});
 const {data:{user}}=await auth.auth.getUser();if(!user)return NextResponse.json({error:'Please sign in again.'},{status:401});
 const {data:profile}=await db.from('profiles').select('role').eq('user_id',user.id).maybeSingle();if(!profile)return NextResponse.json({error:'Backoffice access denied.'},{status:403});
 const body=await request.json().catch(()=>({}));const action=String(body.action||'');const ids=Array.isArray(body.ids)?body.ids.filter((x:unknown)=>typeof x==='string'):[];
 if(resource==='comments'&&!['super_admin','admin','editor'].includes(profile.role))return NextResponse.json({error:'Only editors and administrators can moderate comments.'},{status:403});
 if(profile.role==='author'&&!(resource==='articles'&&action==='save'))return NextResponse.json({error:'Authors can submit new articles but cannot manage this section.'},{status:403});
 if(resource==='users'&&profile.role!=='super_admin')return NextResponse.json({error:'Only Super Admin can manage staff accounts.'},{status:403});
 if(['fetching','categories','ads','homepage','settings','seo','logs','users'].includes(resource)&&!adminRoles.includes(profile.role)&&profile.role!=='super_admin')return NextResponse.json({error:'You do not have permission for this action.'},{status:403});
 try{
  if(resource==='users'&&action==='save'){
   const r=body.record||{};if(!r.email||!r.password||!r.full_name||!['editor','author'].includes(r.role))return NextResponse.json({error:'Enter a name, email, password and valid staff role.'},{status:400});
   const {data,error}=await db.auth.admin.createUser({email:String(r.email).trim().toLowerCase(),password:String(r.password),email_confirm:true,user_metadata:{full_name:r.full_name}});if(error)throw error;if(!data.user)throw new Error('Supabase did not return the created user.');
   const saved=await db.from('profiles').upsert({user_id:data.user.id,full_name:r.full_name,email:String(r.email).trim().toLowerCase(),role:r.role}).select().single();
   if(saved.error){await db.auth.admin.deleteUser(data.user.id);throw saved.error;}
   await db.from('activity_logs').insert({actor:user.id,action:'staff.created',details:{email:String(r.email).trim().toLowerCase(),role:r.role}});
   return NextResponse.json({message:`${r.role} account created.`});
  }
  const table=tables[resource];
  if(action==='update'){const r={...(body.record||{})};const id=String(body.id||'');if(!id)return NextResponse.json({error:'Record id is required.'},{status:400});if(resource==='users'){if(profile.role!=='super_admin')return NextResponse.json({error:'Only Super Admin can change staff roles.'},{status:403});if(id===user.id&&r.role!=='super_admin')return NextResponse.json({error:'You cannot remove your own Super Admin role.'},{status:400});const role=String(r.role||'');if(!['super_admin','admin','editor','author'].includes(role))return NextResponse.json({error:'Choose a valid staff role.'},{status:400});const {error}=await db.from('profiles').update({role,full_name:r.full_name,email:r.email}).eq('user_id',id);if(error)throw error;await db.from('activity_logs').insert({actor:user.id,action:'staff.updated',details:{user_id:id,role}});return NextResponse.json({message:'Staff profile updated.'});}if(resource==='settings'||resource==='seo'){if(!r.key)return NextResponse.json({error:'A setting key is required.'},{status:400});let value=r.value||{};if(typeof value==='string'){try{value=JSON.parse(value||'{}')}catch{return NextResponse.json({error:'Setting value must be valid JSON.'},{status:400});}}const {error}=await db.from('site_settings').upsert({key:r.key,value},{onConflict:'key'});if(error)throw error;return NextResponse.json({message:'Setting updated.'});}delete r.password;if(resource==='articles'){delete r.id;delete r.created_at;delete r.deleted_at;if(r.status==='published'&&!r.published_at)r.published_at=new Date().toISOString();}const {error}=await db.from(table).update(r).eq('id',id);if(error)throw error;await db.from('activity_logs').insert({actor:user.id,action:`${resource}.updated`,details:{id}});return NextResponse.json({message:'Record updated.'});}
  if(action==='save'){
   const r={...(body.record||{})};delete r.password;delete r.email;
   if(resource==='articles'&&profile.role==='author')r.status='draft';if(resource==='articles'&&r.status==='published'&&!r.published_at)r.published_at=new Date().toISOString();
   if(resource==='settings'||resource==='seo'){
    if(!r.key)return NextResponse.json({error:'A setting key is required.'},{status:400});const {error}=await db.from('site_settings').upsert({key:r.key,value:typeof r.value==='string'?JSON.parse(r.value||'{}'):r.value||{}},{onConflict:'key'});if(error)throw error;return NextResponse.json({message:'Setting saved.'});
   }
   const {error}=await db.from(table).insert(r);if(error)throw error;await db.from('activity_logs').insert({actor:user.id,action:`${resource}.created`,details:{}});return NextResponse.json({message:'Record created.'});
  }
  if(action==='delete'){
   if(resource==='users')return NextResponse.json({error:'Staff accounts cannot be deleted here. Disable or change their role instead.'},{status:400});
   if(!ids.length)return NextResponse.json({error:'Select at least one record.'},{status:400});
   if(resource==='articles'){const {error}=await db.from('articles').update({deleted_at:new Date().toISOString()}).in('id',ids);if(error)throw error;}else if(resource==='media'){const {data:assets,error:readError}=await db.from('media_assets').select('storage_path').in('id',ids);if(readError)throw readError;const paths=(assets||[]).map((asset:{storage_path:string})=>asset.storage_path).filter(Boolean);if(paths.length){const {error:storageError}=await db.storage.from('nloaded-media').remove(paths);if(storageError)throw storageError;}const {error}=await db.from('media_assets').delete().in('id',ids);if(error)throw error;}else{const {error}=await db.from(table).delete().in('id',ids);if(error)throw error;}await db.from('activity_logs').insert({actor:user.id,action:resource==='articles'?'articles.trashed':`${resource}.deleted`,details:{ids}});return NextResponse.json({message:resource==='articles'?'Article(s) moved to Trash.':'Selected record(s) deleted.'});
  }
  if(action==='restore'&&resource==='trash'){const {error}=await db.from('articles').update({deleted_at:null}).in('id',ids);if(error)throw error;return NextResponse.json({message:'Article(s) restored.'});}
  if(action==='permanent-delete'&&resource==='trash'){const {error}=await db.from('articles').delete().in('id',ids);if(error)throw error;return NextResponse.json({message:'Article(s) permanently deleted.'});}
  return NextResponse.json({error:'Unsupported action.'},{status:400});
 }catch(error){const message=error instanceof Error?error.message:'Database operation failed.';return NextResponse.json({error:message},{status:500});}
}

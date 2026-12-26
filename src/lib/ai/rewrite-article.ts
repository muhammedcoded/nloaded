type RewriteInput={title:string;description?:string;content:string;category:string};
export type RewriteOutput={title:string;subtitle:string;excerpt:string;body_html:string;seo_title:string;seo_description:string};
export async function rewriteArticle(input:RewriteInput):Promise<RewriteOutput>{
 const key=process.env.GEMINI_API_KEY; if(!key) throw new Error('GEMINI_API_KEY is not configured');
 const model=process.env.GEMINI_MODEL||'gemini-2.5-flash-lite';
 const prompt=`You are the Nloaded Media news editor. Rewrite the supplied material into original, clear, simple English that an everyday reader can understand. Use short sentences and familiar words. Do not copy long phrases. Do not invent facts, quotes, dates, figures or claims. Keep uncertainty clear. If the supplied material is too thin to support a full report, write a concise brief rather than adding unsupported detail. Produce a compelling accurate headline, an informative one-sentence subtitle, a homepage excerpt of EXACTLY EIGHT WORDS, a well-structured article body with useful H2 headings, and SEO fields. Return valid JSON only with keys title, subtitle, excerpt, body_html, seo_title, seo_description. body_html may contain only p, h2, h3, ul, ol, li, blockquote, strong and em tags. Category: ${input.category}. Original title: ${input.title}. Description: ${input.description||''}. Source content: ${input.content}`;
 const res=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.35,responseMimeType:'application/json'}}),signal:AbortSignal.timeout(60000)});
 if(!res.ok) throw new Error(`Gemini request failed (${res.status}): ${await res.text()}`);
 const data=await res.json(); const raw=data.candidates?.[0]?.content?.parts?.map((p:any)=>p.text||'').join('')||''; const parsed=JSON.parse(raw) as RewriteOutput;
 if(!parsed.title||!parsed.subtitle||!parsed.body_html) throw new Error('Gemini returned incomplete article fields');
 const words=String(parsed.excerpt||'').trim().split(/\s+/); if(words.length!==8) throw new Error(`Gemini excerpt must contain exactly eight words; received ${words.length}`);
 return parsed;
}

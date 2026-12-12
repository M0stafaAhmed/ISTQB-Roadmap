import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { learnerName, POLICY, PASS, REQUIRED_SETS } from '../engines/certificate-policy.mjs';
const totals=[20,20,10,10,10,10,100];
const ID=/^[a-f0-9]{32}$/;
const REF=/^TC-(?:[A-F0-9]{5}-){3}[A-F0-9]{5}$/;
const MAX_ROWS=2000, MAX_BODY=8192;
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const error=(status,message)=>Object.assign(new Error(message),{status});
const digest=x=>createHash('sha256').update(x).digest();
export function normalizeRegistration(input,now=new Date()){
 if(!plain(input)||input.consent!==true||input.policy!==POLICY||typeof input.reference!=='string'||!REF.test(input.reference))throw error(400,'Registration details or consent are invalid.');
 const name=learnerName(input.name);
 if(!name||input.lessons!==19||input.milestones!==14||input.chapters!==6||!Array.isArray(input.results)||input.results.length!==7)throw error(400,'Completion requirements are not satisfied.');
 const results=REQUIRED_SETS.map((id,i)=>{
  const matches=input.results.filter(r=>plain(r)&&r.id===id);
  if(matches.length!==1)throw error(400,'Assessment summary is invalid.');
  const r=matches[0],total=totals[i];
  if(r.total!==total||!Number.isInteger(r.correct)||r.correct>total||r.correct*100<PASS*total)throw error(400,'Assessment summary does not meet the completion threshold.');
  return {id,correct:r.correct,total};
 });
 const date=now.toISOString().slice(0,10);
 // Store a strict allowlist, not answers, timestamps of practice, device IDs, or arbitrary input.
 return {reference:input.reference,name,date,policy:POLICY,lessons:19,milestones:14,chapters:6,results,final:{correct:results[6].correct,total:100}};
}
export function validateRegistryRows(rows,environment){
 if(!Array.isArray(rows)||rows.length>MAX_ROWS)return false;
 const ids=new Set(),refs=new Set();
 for(const r of rows){
  try{
   if(!plain(r)||typeof r.lookupId!=='string'||!ID.test(r.lookupId)||ids.has(r.lookupId)||refs.has(r.reference)||r.environment!==environment||!Number.isSafeInteger(r.lookups)||r.lookups<0||typeof r.registeredAt!=='string'||!Number.isFinite(Date.parse(r.registeredAt))||typeof r.date!=='string'||r.date!==new Date(r.registeredAt).toISOString().slice(0,10))return false;
   const clean=normalizeRegistration({...r,consent:true},new Date(r.registeredAt));
   if(clean.name!==r.name||clean.final.correct!==r.final?.correct||r.final?.total!==100||JSON.stringify(clean.results)!==JSON.stringify(r.results))return false;
   ids.add(r.lookupId);refs.add(r.reference)
  }catch{return false}
 }
 return true
}
const publicRecord=r=>({lookupId:r.lookupId,reference:r.reference,name:r.name,date:r.date,policy:r.policy,lessons:r.lessons,milestones:r.milestones,chapters:r.chapters,final:r.final,results:r.results,registeredAt:r.registeredAt,environment:r.environment});
const identity=r=>JSON.stringify([r.reference,r.name,r.policy,r.results]);
export function createRegistryHandler({store,origin,environment,adminKey,clock=()=>new Date(),makeId=()=>randomBytes(16).toString('hex'),maxRows=MAX_ROWS}){
 const headers={'X-Frame-Options':'DENY','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'};
 const json=(x,status=200)=>Response.json(x,{status,headers});
 const checkAdmin=req=>typeof adminKey==='string'&&adminKey.length>=32&&timingSafeEqual(digest(req.headers.get('authorization')??''),digest('Bearer '+adminKey));
 const read=async()=>{const result=await store.read();if(!validateRegistryRows(result.rows,environment))throw Error('Invalid registry contents.');return result};
 const urlFor=r=>new URL('/verify/?id='+r.lookupId,origin).href;
 async function mutate(change){
  for(let i=0;i<5;i++){
   const {rows,etag}=await read();
   const next=change(rows);
   if(!next.changed)return next.value;
   if(await store.write(next.rows,etag))return next.value;
  }
  throw error(409,'Another registration changed the registry. Please retry.');
 }
 return async req=>{
  try{
   const u=new URL(req.url);
   if(req.method==='GET'&&u.searchParams.get('admin')==='1'){
    if(!checkAdmin(req))return json({error:'Owner authentication required.'},401);
    const {rows}=await read();
    const average=rows.length?Math.round(rows.reduce((a,r)=>a+r.final.correct,0)/rows.length*10)/10:0;
    return json({environment,total:rows.length,average,lookups:rows.reduce((a,r)=>a+r.lookups,0),records:rows.slice().reverse().map(r=>({...publicRecord(r),lookups:r.lookups}))});
   }
   if(req.method==='GET'){
    const id=u.searchParams.get('id');
    if(!id||!ID.test(id))return json({error:'Enter a valid certificate lookup reference.'},400);
    const record=await mutate(rows=>{
     const index=rows.findIndex(r=>r.lookupId===id);
     if(index<0)return {changed:false,value:null};
     const r=rows[index],value=publicRecord(r);
     if(r.lookups>=Number.MAX_SAFE_INTEGER)return {changed:false,value};
     const updated=rows.slice();updated[index]={...r,lookups:r.lookups+1};
     return {changed:true,rows:updated,value};
    });
    return record?json({record}):json({error:'No registered certificate matches this link.'},404);
   }
   if(req.method==='POST'){
    // Browser consent is explicit. Origin check prevents cross-site browser submissions,
    // not automation, identity fraud or abuse by a client controlling their own data.
    if(req.headers.get('origin')!==u.origin)return json({error:'Submit from the TestCraft certificate workspace.'},403);
    if((req.headers.get('content-type')??'').split(';')[0].trim().toLowerCase()!=='application/json')return json({error:'JSON required.'},415);
    if(Number(req.headers.get('content-length')??0)>MAX_BODY)return json({error:'Registration is too large.'},413);
    const reader=req.body?.getReader();if(!reader)return json({error:'Registration is missing.'},400);
    let length=0;const chunks=[];try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>MAX_BODY){await reader.cancel();return json({error:'Registration is too large.'},413)}chunks.push(Buffer.from(value))}}finally{reader.releaseLock()}
    let input;try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return json({error:'Invalid JSON.'},400)}
    const now=clock(),record=normalizeRegistration(input,now);
    const result=await mutate(rows=>{
     const existing=rows.find(r=>r.reference===record.reference);
     if(existing){if(identity(existing)!==identity(record))throw error(409,'Certificate reference already registered with different details.');return {changed:false,value:{record:publicRecord(existing),lookupUrl:urlFor(existing)}}}
     if(rows.length>=maxRows)throw error(503,'Registration capacity reached. Local certificates remain available.');
     const r={...record,lookupId:makeId(),registeredAt:now.toISOString(),environment,lookups:0};
     if(!ID.test(r.lookupId)||rows.some(x=>x.lookupId===r.lookupId))throw error(503,'Unable to allocate reference. Retry.');
     return {changed:true,rows:[...rows,r],value:{record:publicRecord(r),lookupUrl:urlFor(r)}};
    });
    return json(result,201);
   }
   return json({error:'Method not allowed.'},405);
  }catch(e){return json({error:e?.status?e.message:'Registry temporarily unavailable. Your local progress is unchanged.'},e?.status??503)}
 };
}

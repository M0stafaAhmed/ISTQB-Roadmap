import test from 'node:test';import assert from 'node:assert/strict';
import {createRegistryHandler,normalizeRegistration} from '../src/server/registry.mjs';
const origin='https://qa.example.invalid',key='synthetic-test-owner-key-not-a-secret';
const fixture=(ref='TC-AAAAA-BBBBB-CCCCC-DDDDD')=>({consent:true,reference:ref,name:'Synthetic QA Learner',policy:'TC-COMPLETION-1',lessons:19,milestones:14,chapters:6,results:[20,20,10,10,10,10,100].map((total,i)=>({id:i===6?'final':'ch'+(i+1),correct:Math.ceil(total*.65),total}))});
function harness(){let rows=[],version=0,conflicts=0;const store={async read(){return {rows:structuredClone(rows),etag:version||null}},async write(next,etag){if((version||null)!==etag){conflicts++;return false}rows=structuredClone(next);version++;return true}};let id=0;const handle=createRegistryHandler({store,origin,environment:'preview',adminKey:key,clock:()=>new Date('2026-12-12T12:00:00Z'),makeId:()=>String(++id).padStart(32,'0')});const post=x=>handle(new Request(origin+'/api/certificates',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(x)}));const get=(q,token)=>handle(new Request(origin+'/api/certificates?'+q,{headers:token?{Authorization:'Bearer '+token}:{}}));return {post,get,handle,rows:()=>rows,conflicts:()=>conflicts}}
test('registration, QR lookup, owner stats and duplicate idempotency',async()=>{const h=harness();const r=await h.post(fixture());assert.equal(r.status,201);const data=await r.json();assert.equal(data.lookupUrl,origin+'/verify/?id='+data.record.lookupId);assert.equal(data.record.environment,'preview');assert.equal((await h.post(fixture())).status,201);assert.equal(h.rows().length,1);const lookup=await h.get('id='+data.record.lookupId);assert.equal(lookup.status,200);assert.equal((await lookup.json()).record.name,'Synthetic QA Learner');assert.equal(lookup.headers.get('cache-control'),'private, no-store');assert.equal((await h.get('admin=1')).status,401);assert.equal((await h.get('admin=1','wrong')).status,401);const admin=await h.get('admin=1',key);assert.equal(admin.status,200);const a=await admin.json();assert.deepEqual([a.total,a.average,a.lookups],[1,65,1]);assert.equal((await h.get('id='+'f'.repeat(32))).status,404)});
test('concurrent registrations do not overwrite either record',async()=>{const h=harness();const a=fixture(),b=fixture('TC-11111-22222-33333-44444');const out=await Promise.all([h.post(a),h.post(b)]);assert.deepEqual(out.map(x=>x.status),[201,201]);assert.equal(h.rows().length,2);assert(h.conflicts()>0)});
test('consent, thresholds, exact set IDs and origin enforced; data minimized',async()=>{const h=harness();for(const change of [{consent:false},{lessons:18},{name:'<script>'},{results:fixture().results.slice(1)},{results:fixture().results.map(r=>r.id==='final'?{...r,correct:64}:r)}])assert.equal((await h.post({...fixture(),...change})).status,400);assert.equal((await h.handle(new Request(origin+'/api/certificates',{method:'POST',headers:{origin:'https://other.invalid','content-type':'application/json'},body:JSON.stringify(fixture())}))).status,403);await h.post({...fixture(),rawAnswers:['private'],deviceId:'private',results:fixture().results.map(r=>({...r,answers:['private']}))});const saved=h.rows()[0];assert(!('rawAnswers'in saved));assert(!('deviceId'in saved));assert(!('answers'in saved.results[0]));assert.equal((await h.post({...fixture(),name:'Different learner'})).status,409);assert.equal(h.rows().length,1)});
test('unset owner key fails closed and storage failure never claims registration',async()=>{const h=createRegistryHandler({origin,environment:'preview',store:{async read(){throw Error('offline')}},adminKey:undefined});assert.equal((await h(new Request(origin+'/api/certificates?admin=1'))).status,401);assert.equal((await h(new Request(origin+'/api/certificates?id='+'a'.repeat(32)))).status,503)});

test('invalid stored records fail closed without writes or disclosure',async()=>{let writes=0;const r=fixture();const corrupt={...r,lookupId:'1'.repeat(32),environment:'production',lookups:0,registeredAt:'2026-12-12T12:00:00Z',date:'2026-12-12',final:{correct:65,total:100}};const h=createRegistryHandler({origin,environment:'preview',adminKey:key,store:{async read(){return {rows:[corrupt],etag:'existing'}},async write(){writes++;return true}}});const res=await h(new Request(origin+'/api/certificates?admin=1',{headers:{Authorization:'Bearer '+key}}));assert.equal(res.status,503);assert(!JSON.stringify(await res.json()).includes(corrupt.name));assert.equal(writes,0)});

// Synthetic keys only: verify configuration boundary, not any deployed credential.
test('owner key minimum is 12 characters; incorrect and absent credentials fail closed',async()=>{
 for(const environment of ['production','preview']){
  for(const length of [0,11,12,16,32]){
   const configured='Q'.repeat(length);
   let reads=0;
   const handle=createRegistryHandler({origin,environment,adminKey:configured,store:{async read(){reads++;return {rows:[],etag:null}}}});
   const request=token=>handle(new Request(origin+'/api/certificates?admin=1',{headers:token===undefined?{}:{Authorization:'Bearer '+token}}));
   assert.equal((await request()).status,401);
   assert.equal((await request('Z'.repeat(Math.max(length,12)))).status,401);
   assert.equal(reads,0);
   assert.equal((await request(configured)).status,length>=12?200:401);
   assert.equal(reads,length>=12?1:0);
  }
 }
});

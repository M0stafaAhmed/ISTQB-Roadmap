const el=(id:string)=>document.getElementById(id)!;
const input=el('admin-key') as HTMLInputElement,form=el('admin-form') as HTMLFormElement;
const text=(id:string,v:any)=>el(id).textContent=String(v);
let key='',generation=0;
function lock(focus=true){generation++;key='';input.value='';el('admin-rows').replaceChildren();for(const id of ['admin-total','admin-average','admin-lookups','admin-environment'])text(id,'');el('admin-content').hidden=true;el('admin-login').hidden=false;if(focus)input.focus()}
async function refresh(){
 const token=++generation;
 text('admin-status','Loading registry…');
 try{
  const r=await fetch('/api/certificates?admin=1',{headers:{Authorization:'Bearer '+key},cache:'no-store'});
  const data=await r.json();if(token!==generation)return;
  if(!r.ok)throw Error(data.error??'Owner access denied.');
  el('admin-login').hidden=true;el('admin-content').hidden=false;text('admin-environment',data.environment==='preview'?'Development preview':'Production');text('admin-total',data.total);text('admin-average',data.total?data.average+'%':'—');text('admin-lookups',data.lookups);el('admin-rows').replaceChildren();el('admin-empty').hidden=data.records.length>0;
  for(const record of data.records){const row=document.createElement('tr');for(const value of [record.name,record.reference,record.final.correct+'/'+record.final.total,record.date,record.lookups]){const cell=document.createElement('td');cell.textContent=String(value);row.append(cell)}el('admin-rows').append(row)}
  text('admin-status','Registry loaded.')
 }catch(e){if(token!==generation)return;lock();text('admin-status',e instanceof Error?e.message:'Registry unavailable.')}
}
form.addEventListener('submit',e=>{e.preventDefault();key=input.value;input.value='';void refresh()});
el('admin-refresh').addEventListener('click',()=>void refresh());el('admin-lock').addEventListener('click',()=>{lock();text('admin-status','Dashboard locked.')});
window.addEventListener('pagehide',()=>{lock(false);text('admin-status','Dashboard locked.')});
window.addEventListener('pageshow',e=>{if(e.persisted){lock(false);text('admin-status','Dashboard locked.')}});

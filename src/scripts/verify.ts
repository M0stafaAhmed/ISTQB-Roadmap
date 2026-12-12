const el=(id:string)=>document.getElementById(id)!;
const set=(id:string,v:any)=>el(id).textContent=String(v);
const labels:Record<string,string>={ch1:'Chapter 1',ch2:'Chapter 2',ch3:'Chapter 3',ch4:'Chapter 4',ch5:'Chapter 5',ch6:'Chapter 6',final:'Extended final'};
async function loadRecord(){
 const id=new URLSearchParams(location.search).get('id');
 if(!id||!/^[a-f0-9]{32}$/.test(id)){set('lookup-status','Open the QR link on a registered TestCraft certificate.');return}
 try{
  const response=await fetch('/api/certificates?id='+encodeURIComponent(id),{cache:'no-store'});
  const data=await response.json();if(!response.ok)throw Error(data.error??'Unable to look up this certificate.');
  const r=data.record;set('lookup-title','Certificate of completion');set('lookup-status','Matching record found in the TestCraft registry.');
  set('lookup-environment',r.environment==='preview'?'Development preview · test record':'Independent learning');set('lookup-name',r.name);set('lookup-lessons',r.lessons+'/19');set('lookup-chapters',r.chapters+'/6');set('lookup-score',r.final.correct+'/'+r.final.total);set('lookup-reference',r.reference);set('lookup-date',r.date);
  for(const result of r.results){const tr=document.createElement('tr');for(const value of [labels[result.id]??result.id,result.correct+'/'+result.total]){const td=document.createElement('td');td.textContent=value;tr.append(td)}el('lookup-results').append(tr)}
  el('lookup-result').hidden=false
 }catch(e){set('lookup-status',e instanceof Error?e.message:'Registry unavailable.')}
}
void loadRecord();

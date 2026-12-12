// Course-specific completion rule, distinct from official ISTQB certification.
export const POLICY='TC-COMPLETION-1';
export const PASS=65;
export const REQUIRED_SETS=['ch1','ch2','ch3','ch4','ch5','ch6','final'];
export function certificateStatus(state,{lessonIds,roadmapIds,scoreEvidence,extractEvidence}){
 const lessons=lessonIds.filter(id=>state.completed[id]===true).length;
 const milestones=roadmapIds.filter(id=>state.completed[id]===true).length;
 const results=REQUIRED_SETS.map(id=>{
  const matches=[];
  for(const h of state.history){
   if(h.setId!==id)continue;
   // Earlier score-only rows qualify only when matching retained answer evidence exists.
   const retained=state.attempts[id];
   const e=h.evidence??(retained&&retained.submittedAt===h.at?extractEvidence(retained):null);
   if(!e||e.edition!==2||e.setId!==id||e.submittedAt!==h.at)continue;
   const r=scoreEvidence(e,id);
   if(!r||!r.total||r.correct!==h.correct||r.total!==h.total)continue;
   matches.push({id,at:h.at,correct:r.correct,total:r.total,percent:Math.round(1000*r.correct/r.total)/10,passed:100*r.correct>=PASS*r.total});
  }
  // Prefer highest score, then earliest submission. Compare exact ratios, not rounded percentages.
  matches.sort((a,b)=>b.correct*a.total-a.correct*b.total||a.at-b.at);
  return matches[0]??{id,at:null,correct:null,total:null,percent:null,passed:false};
 });
 const chapters=results.slice(0,6).filter(r=>r.passed).length,final=results[6];
 return {eligible:lessons===lessonIds.length&&milestones===roadmapIds.length&&chapters===6&&final.passed,lessons,lessonTotal:lessonIds.length,milestones,milestoneTotal:roadmapIds.length,chapters,final,results}
}
export function learnerName(value){
 if(typeof value!=='string')return null;
 const n=value.normalize('NFC').trim().replace(/\s+/gu,' ');
 // Allow names in any script, but not markup, bidi controls or control characters.
 if(n.length<2||[...n].length>100||!/\p{L}/u.test(n)||/[\p{Cc}\p{Cf}<>]/u.test(n))return null;
 return n
}
export async function certificateRecord(status,name,now=new Date()){
 const n=learnerName(name);if(!n)throw Error('Enter a valid learner name (2–100 characters).');
 if(!status.eligible)throw Error('Complete the certificate requirements first.');
 const date=now.toISOString().slice(0,10);
 const material=JSON.stringify([POLICY,n,date,status.results.map(r=>[r.id,r.at,r.correct,r.total])]);
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(material)));
 const reference='TC-'+Array.from(hash.slice(0,10),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase().match(/.{1,5}/g).join('-');
 return {name:n,date,reference,policy:POLICY,lessons:status.lessons,milestones:status.milestones,chapters:status.chapters,final:status.final,results:status.results};
}
export function qrSummary(record){return ['TestCraft local completion record',record.reference,'Generated '+record.date,'Final '+record.final.correct+'/'+record.final.total,'Policy '+record.policy,'Learner-generated; not independently verified; not ISTQB certification'].join('\n')}

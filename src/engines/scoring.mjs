export const getReview=(q,reviews)=>reviews[q.id]??null;
export function score(questions,answers,reviews){
 let correct=0,incorrect=0,unanswered=0,excluded=0,originalCorrect=0,reviewed=0;
 for(const q of questions){const r=getReview(q,reviews),a=answers[q.id];if(a===q.originalKey)originalCorrect++;if(r?.status==='excluded'){excluded++;continue}if(r&&r.status!=='supplementary')reviewed++;const key=r?.key??q.originalKey;if(a==null)unanswered++;else if(a===key)correct++;else incorrect++}
 return {correct,incorrect,unanswered,excluded,originalCorrect,reviewed,total:questions.length-excluded,percent:questions.length===excluded?null:Math.round(1000*correct/(questions.length-excluded))/10};
}
export function shuffle(arr,random=Math.random){const out=[...arr];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
export function orderOptions(q,random=Math.random){return q.shuffleSafe?shuffle(q.options.map(o=>o.id),random):q.options.map(o=>o.id)}
export const remaining=(deadline,now=Date.now())=>deadline==null?null:Math.max(0,Math.ceil((deadline-now)/1000));
export function makeAttempt(id,questions,mode,minutes=null,now=Date.now()){
 return {setId:id,mode,startedAt:now,deadline:minutes==null?null:now+minutes*60000,index:0,answers:{},flags:[],checked:[],order:Object.fromEntries(questions.map(q=>[q.id,orderOptions(q)])),questionIds:questions.map(q=>q.id),submittedAt:null};
}
export function validAttempt(a,questions,setId){if(!a||a.setId!==setId||!['practice','exam'].includes(a.mode)||!Number.isFinite(a.startedAt)||!(a.deadline===null||(Number.isFinite(a.deadline)&&a.deadline>=a.startedAt))||!(a.submittedAt===null||Number.isFinite(a.submittedAt))||!Array.isArray(a.questionIds)||!a.questionIds.length||new Set(a.questionIds).size!==a.questionIds.length||!Number.isInteger(a.index)||a.index<0||a.index>=a.questionIds.length||!a.answers||typeof a.answers!=='object'||!a.order||!Array.isArray(a.flags)||!Array.isArray(a.checked))return false;
 const byId=new Map(questions.map(q=>[q.id,q]));const ids=new Set(a.questionIds);
 if(!a.questionIds.every(id=>byId.has(id)))return false;
 if(setId!=='review'&&(a.questionIds.length!==questions.length||!questions.every(q=>ids.has(q.id))))return false;
 if(!Object.entries(a.answers).every(([id,v])=>ids.has(id)&&byId.get(id).options.some(o=>o.id===v)))return false;
 if(![...a.flags,...a.checked].every(id=>ids.has(id)))return false;
 return a.questionIds.every(id=>{const o=a.order[id];return Array.isArray(o)&&o.length===byId.get(id).options.length&&new Set(o).size===o.length&&o.every(v=>byId.get(id).options.some(x=>x.id===v))});
}


import bank from '../data/questions.json';
import learning from '../data/learning.json';
import {allQuestions,poolFor,sets,reviewsFor} from './content';
export {allQuestions};
import {validAttempt,score} from './scoring.mjs';
export const KEY='testcraft.state.v1';
export const ROLLBACK_KEY='testcraft.rollback.v1';
const allIds=new Set(allQuestions.map(q=>q.id));
export const lessonIds=learning.chapters.flatMap(c=>c.sections.map((_,i)=>'lesson-'+c.id+'-'+i));
export const roadmapIds=learning.weeks.flatMap((w,i)=>w.days.map((_,j)=>'week-'+i+'-'+j));
const taskIds=new Set([...lessonIds,...roadmapIds]);
type State={version:1;baseline:string;completed:Record<string,boolean>;attempts:Record<string,any>;history:any[];mistakes:string[];lastRoute:string;answeredIds?:string[]};
export const empty=():State=>({version:1,baseline:bank.baseline,completed:{},attempts:{},history:[],mistakes:[],lastRoute:'/learn/',answeredIds:[]});
const record=(v:any)=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const uniqueIds=(v:any)=>Array.isArray(v)&&new Set(v).size===v.length&&v.every((id:any)=>allIds.has(id));
const routeOk=(s:any)=>typeof s==='string'&&/^\/(learn\/(?:ch[1-6]\/?)?|assessment\/(?:ch[1-6]|objective[1-6]|final|review|mock)\/?)$/.test(s);
function validSession(a:any,id:string){
 if(!record(a)||!record(a.answers)||!record(a.order))return false;
 const edition=a.edition??1;if(![1,2].includes(edition))return false;
 const q=poolFor(id,edition);if(!q||!validAttempt(a,q,id))return false;
 if(a.startedAt<0||(a.submittedAt!==null&&a.submittedAt<a.startedAt))return false;
 if(a.mode!==((id==='final'||id==='mock')?'exam':'practice'))return false;
 if(a.mode==='practice'&&a.deadline!==null)return false;
 if(id==='mock'&&(a.deadline===null||![60,75].includes((a.deadline-a.startedAt)/60000)))return false;
 if(id==='final'&&a.deadline!==null&&![60,90,150].includes((a.deadline-a.startedAt)/60000))return false;
 if(a.mode==='exam'&&a.checked.length)return false;
 if(new Set(a.flags).size!==a.flags.length||new Set(a.checked).size!==a.checked.length||!a.checked.every((k:string)=>Object.hasOwn(a.answers,k)))return false;
 if(Object.keys(a.order).length!==a.questionIds.length)return false;
 return true
}
export function assessmentEvidence(a:any){return {setId:a.setId,edition:a.edition??1,mode:a.mode,startedAt:a.startedAt,deadline:a.deadline,submittedAt:a.submittedAt,questionIds:[...a.questionIds],answers:{...a.answers}}}
export function evidenceScore(e:any,id:string){
 if(!record(e)||!Array.isArray(e.questionIds)||!record(e.answers)||![1,2].includes(e.edition)||e.submittedAt===null)return null;
 const pool=poolFor(id,e.edition);if(!pool)return null;
 const map=new Map(pool.map(q=>[q.id,q]));
 if(!e.questionIds.every((k:string)=>map.has(k)))return null;
 const a={...e,index:0,flags:[],checked:[],order:Object.fromEntries(e.questionIds.map((k:string)=>[k,map.get(k)!.options.map(o=>o.id)]))};
 if(!validSession(a,id))return null;
 return score(e.questionIds.map((k:string)=>map.get(k)!),e.answers,reviewsFor(e.edition))
}
export function validate(v:any):v is State{
 if(!record(v)||v.version!==1||v.baseline!==bank.baseline||!record(v.completed)||!record(v.attempts)||!Array.isArray(v.history)||!uniqueIds(v.mistakes)||!routeOk(v.lastRoute))return false;
 if(!Object.keys(v).every(k=>['version','baseline','completed','attempts','history','mistakes','lastRoute','answeredIds'].includes(k)))return false;
 if(!Object.entries(v.completed).every(([k,x])=>taskIds.has(k)&&typeof x==='boolean'))return false;
 if(v.answeredIds!==undefined&&!uniqueIds(v.answeredIds))return false;
 if(!Object.entries(v.attempts).every(([id,a])=>validSession(a,id)))return false;
 return v.history.every((h:any)=>{
  if(!record(h)||typeof h.setId!=='string'||!(sets.some(s=>s.id===h.setId)||h.setId==='review')||!Number.isFinite(h.at)||h.at<0||!Number.isInteger(h.correct)||!Number.isInteger(h.total)||h.correct<0||h.total<h.correct)return false;
  const maximum=poolFor(h.setId,2)?.length??0;if(h.total>maximum)return false;
  if(h.evidence!==undefined){const r=evidenceScore(h.evidence,h.setId);if(!r||h.at!==h.evidence.submittedAt||h.correct!==r.correct||h.total!==r.total)return false}
  return true
 })
}
export function cumulativeIds(s:State){return [...new Set([...(s.answeredIds??[]),...Object.values(s.attempts).flatMap(a=>Object.keys(a.answers)),...s.history.flatMap(h=>h.evidence?Object.keys(h.evidence.answers):[])])]}
export function normalize(s:State):State{return {...s,answeredIds:cumulativeIds(s)}}
export function summarize(s:State){const latest=s.history.at(-1);return {lessons:lessonIds.filter(k=>s.completed[k]).length,lessonTotal:lessonIds.length,roadmap:roadmapIds.filter(k=>s.completed[k]).length,roadmapTotal:roadmapIds.length,answered:cumulativeIds(s).length,questionTotal:allQuestions.length,attempts:s.history.length,active:Object.values(s.attempts).filter(a=>a.submittedAt===null).length,mistakes:s.mistakes.length,latest:latest&&latest.total?Math.round(latest.correct/latest.total*100)+'%':'—'}}
let memory=empty();let warning='';let blocked=false;
export function load():State{if(blocked)return memory;try{const raw=localStorage.getItem(KEY);if(!raw)return memory;const v=JSON.parse(raw);if(validate(v)){memory=normalize(v);return memory}warning='Saved progress could not be read. Your original data is preserved.';blocked=true}catch{warning='Browser storage is unavailable. Your existing data is preserved.';blocked=true}return memory}
export function save(s:State,replaceInvalid=false){if(!validate(s))throw new Error('Invalid progress state');memory=normalize(s);if(blocked&&!replaceInvalid)return false;try{localStorage.setItem(KEY,JSON.stringify(memory));warning='';blocked=false;return true}catch{warning='Could not save progress. Export a backup before closing.';blocked=true;return false}}
export const storageWarning=()=>warning;
export function rememberRoute(route:string){const s=load();if(routeOk(route)){s.lastRoute=route;save(s)}}
export function prepareRestore(v:any):State{if(!validate(v))throw Error('The backup contains incompatible or inconsistent progress.');return normalize(v)}
// Snapshot exact previous bytes before a replacement. Never overwrite current state if snapshot storage fails.
export function restoreState(candidate:State){
 const next=prepareRestore(candidate);const previous=localStorage.getItem(KEY);
 const snapshot=JSON.stringify({version:1,at:Date.now(),raw:previous});
 try{localStorage.setItem(ROLLBACK_KEY,snapshot);localStorage.setItem(KEY,JSON.stringify(next))}catch{throw Error('Not enough browser storage to preserve and restore progress. Current data was not replaced.')}
 memory=next;blocked=false;warning='';return memory
}
export function rollbackAvailable(){try{const s=JSON.parse(localStorage.getItem(ROLLBACK_KEY)??'null');return s?.version===1&&(s.raw===null||typeof s.raw==='string'&&validate(JSON.parse(s.raw)))}catch{return false}}
export function rollbackState(){const s=JSON.parse(localStorage.getItem(ROLLBACK_KEY)??'null');if(!s||s.version!==1)throw Error('No previous progress available.');return restoreState(s.raw===null?empty():prepareRestore(JSON.parse(s.raw)))}

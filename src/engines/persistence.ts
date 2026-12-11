import bank from '../data/questions.json';
import {allQuestions,poolFor,sets} from './content';
export {allQuestions};
import {validAttempt} from './scoring.mjs';
export const KEY='testcraft.state.v1';
const allIds=new Set(allQuestions.map(q=>q.id));
type State={version:1;baseline:string;completed:Record<string,boolean>;attempts:Record<string,any>;history:any[];mistakes:string[];lastRoute:string};
export const empty=():State=>({version:1,baseline:bank.baseline,completed:{},attempts:{},history:[],mistakes:[],lastRoute:'/learn/'});
const record=(v:any)=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function validate(v:any):v is State{
 if(!record(v)||v.version!==1||v.baseline!==bank.baseline||!record(v.completed)||!record(v.attempts)||!Array.isArray(v.history)||!Array.isArray(v.mistakes)||typeof v.lastRoute!=='string'||!/^\/(learn|assessment)\/(?:ch[1-6]|objective[1-6]|final|review|mock)?\/?$/.test(v.lastRoute))return false;
 if(!Object.entries(v.completed).every(([k,x])=>/^(lesson-[1-6]-[0-3]|week-[0-3]-[0-3])$/.test(k)&&typeof x==='boolean'))return false;
 if(!v.mistakes.every((id:any)=>allIds.has(id)))return false;
 if(!Object.entries(v.attempts).every(([id,a])=>{const edition=(a as any)?.edition??1;if(![1,2].includes(edition))return false;const q=poolFor(id,edition);return q&&validAttempt(a,q,id)}))return false;
 return v.history.every((h:any)=>record(h)&&typeof h.setId==='string'&&(sets.some(s=>s.id===h.setId)||h.setId==='review')&&Number.isFinite(h.at)&&Number.isInteger(h.correct)&&Number.isInteger(h.total)&&h.correct>=0&&h.total>=h.correct&&h.total<=244);
}
let memory=empty();let warning='';let blocked=false;
export function load():State{if(blocked)return memory;try{const raw=localStorage.getItem(KEY);if(!raw)return memory;const v=JSON.parse(raw);if(validate(v)){memory=v;return v}warning='Saved progress is incompatible or invalid. It was preserved; import a valid backup to replace it.';blocked=true}catch{warning='Browser storage is unavailable or invalid. Existing data was preserved; changes may not persist.';blocked=true}return memory}
export function save(s:State,replaceInvalid=false){if(!validate(s))throw new Error('Invalid progress state');memory=s;if(blocked&&!replaceInvalid)return false;try{localStorage.setItem(KEY,JSON.stringify(s));warning='';blocked=false;return true}catch{warning='Could not save progress. Export a backup before closing.';blocked=true;return false}}
export const storageWarning=()=>warning;
export function rememberRoute(route:string){const s=load();if(/^\/(learn|assessment)\/(?:ch[1-6]|objective[1-6]|final|review|mock)?\/?$/.test(route)){s.lastRoute=route;save(s)}}
export function downloadBackup(){const blob=new Blob([JSON.stringify(load(),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='testcraft-progress.json';a.click();URL.revokeObjectURL(url)}
export async function importBackup(file:File){if(file.size>2_000_000)throw Error('Backup exceeds 2 MB');const v=JSON.parse(await file.text());if(!validate(v))throw Error('Invalid or incompatible backup');if(!save(v,true))throw Error('Backup loaded in memory but browser storage failed');return v}


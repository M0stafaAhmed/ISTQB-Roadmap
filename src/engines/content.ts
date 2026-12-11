import bank from '../data/questions.json';
import refinements from '../data/question-refinements.json';
import curriculum from '../data/curriculum-questions.json';
import review from '../data/reviews.json';
export const originalSets=bank.sets;
const patches=refinements.patches as Record<string,any>;
export const originalQuestions=originalSets.flatMap(s=>s.questions);
const modernSets=originalSets.map(s=>({...s,questions:s.questions.map(q=>({...q,...(patches[q.id]??{})}))}));
const objectiveSets=originalSets.slice(0,6).map((s,i)=>({id:'objective'+(i+1),title:s.title+' — objective practice',questions:curriculum.questions.filter(q=>q.chapter===i+1)}));
const mock={id:'mock',title:'CTFL-style mock exam',questions:curriculum.selection.map(id=>curriculum.questions.find(q=>q.id===id)!)};
export const sets=[...modernSets,...objectiveSets,mock];
export const allQuestions=[...modernSets.flatMap(s=>s.questions),...curriculum.questions];
export function poolFor(id:string,edition=2){if(id==='review')return edition===2?allQuestions:originalQuestions;return (edition===2?sets:originalSets).find(s=>s.id===id)?.questions}
export const reviewsFor=(edition=2):Record<string,any>=>edition===2?{}:review.items;

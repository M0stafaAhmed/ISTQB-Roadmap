// Shared workspace theme controls. No external libraries, page reloads or learner-state writes.
type Theme = 'dark'|'light';
type NativeTransition = {ready:Promise<void>;finished:Promise<void>;updateCallbackDone:Promise<void>;skipTransition:()=>void};
type TransitionDocument = Document & {startViewTransition?:(update:()=>void)=>NativeTransition};

export function installThemeControls(){
 const root=document.documentElement;
 const button=document.querySelector<HTMLButtonElement>('#theme');
 const label=button?.querySelector<HTMLElement>('.theme-label');
 const motion=document.querySelector<HTMLButtonElement>('#motion');
 if(!button||!label||!motion)return;
 const doc=document as TransitionDocument;
 let desired:Theme=root.dataset.theme==='light'?'light':'dark';
 let active:NativeTransition|null=null,revision=0;
 function persist(key:string,value:string){try{localStorage.setItem(key,value)}catch{}}
 function sync(){
  const text=root.dataset.theme==='light'?'Dark theme':'Light theme';
  label!.textContent=text;button!.setAttribute('aria-label',text+' — Switch color theme');
  motion!.setAttribute('aria-pressed',String(root.dataset.motion!=='off'));
 }
 function apply(next:Theme){root.dataset.theme=next;persist('testcraft.theme',next);sync()}
 function interrupt(){
  // Invalidate any deferred update callback before skipping the old snapshot.
  revision++;const prior=active;active=null;prior?.skipTransition();
  delete root.dataset.themeTransition;
 }
 function switchTheme(){
  desired=desired==='light'?'dark':'light';
  const next=desired;
  if(active){interrupt();apply(next);return}
  if(root.dataset.motion==='off'||typeof doc.startViewTransition!=='function'||document.visibilityState==='hidden'){apply(next);return}
  const ticket=++revision;
  root.dataset.themeTransition=next;
  try{
   const tx=doc.startViewTransition(()=>{if(ticket===revision)apply(next)});
   active=tx;
   // A rejected ready promise is normal on interrupted/skipped transitions.
   tx.ready.catch(()=>{});tx.updateCallbackDone.catch(()=>{});
   const done=()=>{if(ticket!==revision)return;active=null;delete root.dataset.themeTransition;if(root.dataset.theme!==desired)apply(desired)};
   tx.finished.then(done,done);
  }catch{interrupt();apply(next)}
 }
 button.addEventListener('click',switchTheme);
 motion.addEventListener('click',()=>{
  const value=root.dataset.motion==='off'?'on':'off';
  root.dataset.motion=value;persist('testcraft.motion',value);
  if(value==='off'&&active){interrupt();apply(desired)}
  sync()
 });
 window.addEventListener('pagehide',()=>{if(active){interrupt();apply(desired)}});
 sync();
}

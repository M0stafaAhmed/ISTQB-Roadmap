import {test,expect} from '@playwright/test';
const root=p=>p.locator('html');
const key='testcraft.state.v1';
const native=p=>p.evaluate(()=>typeof document.startViewTransition==='function');
async function settled(page,next){await expect(root(page)).toHaveAttribute('data-theme',next);await expect(root(page)).not.toHaveAttribute('data-theme-transition',/./)}
async function toggleAndObserve(page,next){
 const result=await page.evaluate(async next=>{
  const supported=typeof document.startViewTransition==='function';
  document.querySelector('#theme').click();
  if(!supported)return {supported};
  const start=performance.now();
  while(performance.now()-start<1500){
   const a=document.getAnimations().find(a=>a.animationName==='tc-blueprint-sweep'||a.animationName==='tc-blueprint-clip');
   if(a&&a.currentTime!==null){
    const duration=Number(a.effect.getTiming().duration);
    const direction=a.effect.getTiming().direction;
    const first=Number(a.currentTime);
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    return {supported,name:a.animationName,duration,direction,first,second:Number(a.currentTime),theme:document.documentElement.dataset.theme};
   }
   await new Promise(r=>requestAnimationFrame(r));
  }
  return {supported,missing:true};
 },next);
 console.log('THEME_MOTION '+JSON.stringify({next,...result}));
 if(result.supported){expect(result.missing).not.toBe(true);expect(result.name).toMatch(/^tc-blueprint-/);expect(result.duration).toBe(440);expect(result.direction).toBe(next==='dark'?'reverse':'normal');expect(result.second).toBeGreaterThan(result.first);expect(result.theme).toBe(next)}
 await settled(page,next);
}
for(const preference of ['no-preference','reduce']){
 test('Blueprint Sweep in both directions with OS '+preference,async({page})=>{
  await page.emulateMedia({reducedMotion:preference});await page.goto('/');
  await expect(root(page)).toHaveAttribute('data-motion','on');
  await toggleAndObserve(page,'light');await toggleAndObserve(page,'dark');
  await expect(page.locator('#theme')).toHaveAccessibleName(/Light theme/);
  await expect(root(page)).toHaveAttribute('data-theme','dark');
 });
}
test('site motion opt-out persists, without overriding browser settings',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 await page.locator('#motion').click();await expect(root(page)).toHaveAttribute('data-motion','off');
 await expect(page.locator('#motion')).toHaveAttribute('aria-pressed','false');
 await page.locator('#theme').click();await settled(page,'light');
 expect(await page.evaluate(()=>document.getAnimations().some(a=>a.animationName?.startsWith('tc-blueprint')))).toBe(false);
 await page.reload();await settled(page,'light');await expect(root(page)).toHaveAttribute('data-motion','off');
 expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
});
test('rapid clicks, fallback and storage denial do not strand the theme',async({page})=>{
 await page.goto('/');
 await page.evaluate(()=>{const b=document.querySelector('#theme');b.click();b.click();b.click()});await settled(page,'light');
 await page.evaluate(()=>{Object.defineProperty(document,'startViewTransition',{value:undefined,configurable:true});Object.defineProperty(Storage.prototype,'setItem',{value(){throw Error('storage unavailable')},configurable:true})});
 await page.locator('#theme').click();await settled(page,'dark');
 await expect(page.locator('#theme')).toHaveAccessibleName(/Light theme/);
});
test('mobile focus, exam answers, state and scroll survive theme switch',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/assessment/ch1/');
 await page.locator('#start').click();await page.locator('input[name=choice]').first().check();
 const state=await page.evaluate(k=>localStorage.getItem(k),key);
 await page.evaluate(()=>window.scrollTo(0,Math.min(150,document.documentElement.scrollHeight-innerHeight)));
 const y=await page.evaluate(()=>scrollY);
 await page.locator('#theme').focus();await page.keyboard.press('Enter');await settled(page,'light');
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(state);await expect(page.locator('input[name=choice]:checked')).toHaveCount(1);
 await expect(page.locator('#theme')).toBeFocused();
 expect(Math.abs(await page.evaluate(()=>scrollY)-y)).toBeLessThanOrEqual(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

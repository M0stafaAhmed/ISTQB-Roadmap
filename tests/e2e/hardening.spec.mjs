import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('mobile keyboard focus enters navigation and returns on Escape',async({page})=>{
 await page.setViewportSize({width:320,height:720});await page.goto('/');await page.locator('#menu').focus();await page.keyboard.press('Enter');await expect(page.locator('#sidebar')).toBeVisible();expect(await page.evaluate(()=>document.querySelector('#sidebar').contains(document.activeElement))).toBeTruthy();await page.keyboard.press('Escape');await expect(page.locator('#menu')).toBeFocused();await expect(page.locator('#sidebar')).toBeHidden();
 for(const path of ['/','/learn/ch1/','/certificate/','/admin/']){await page.goto(path);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path).toBeTruthy()}
});
test('representative accessibility scans, including dark/light and modal',async({page},testInfo)=>{
 if(testInfo.project.name!=='chromium')test.skip();
 const findings=[];
 const scan=async label=>{const r=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();const violations=r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));console.log('AXE '+JSON.stringify({label,violations}));findings.push(...violations.map(v=>({label,...v})))};
 for(const path of ['/','/learn/ch1/','/certificate/','/admin/','/verify/']){await page.goto(path);await scan(path)}
 await page.goto('/');await page.locator('#theme').click();await expect(page.locator('html')).toHaveAttribute('data-theme','light');await expect(page.locator('html')).not.toHaveAttribute('data-theme-transition',/./);await scan('overview-light');await page.locator('#open-export').click();await expect(page.locator('#export-dialog')).toHaveCSS('opacity','1');await page.locator('#export-dialog').evaluate(d=>Promise.all(d.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));await scan('export-dialog');expect(findings).toEqual([]);
});

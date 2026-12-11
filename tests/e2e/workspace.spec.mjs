import {test,expect} from '@playwright/test';
const key='testcraft.state.v1';
test('roadmap, lesson navigation, theme and progress persistence',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'Build testing expertise. One objective at a time.'})).toBeVisible();
 await page.getByRole('link',{name:'Roadmap',exact:true}).click();const task=page.locator('#week-0-0');await task.check();await page.reload();await expect(task).toBeChecked();
 await page.getByRole('link',{name:'Learn',exact:true}).click();await page.goto('/learn/ch1/');await page.locator('[data-lesson=lesson-1-0]').check();await page.reload();await expect(page.locator('[data-lesson=lesson-1-0]')).toBeChecked();
 await page.getByRole('button',{name:'Switch color theme'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','light');await page.reload();await expect(page.locator('html')).toHaveAttribute('data-theme','light');
});
test('corrected practice item, shuffled option identity, flag, reload and results',async({page})=>{
 await page.goto('/assessment/ch1/');await page.getByRole('button',{name:'Start practice'}).click();await page.getByRole('button',{name:'Question 3, unanswered',exact:true}).click();
 await expect(page.locator('#question')).toContainText('purpose of testing');
 await page.locator('input[name=choice][value=b]').check();await page.getByRole('button',{name:'Check answer'}).click();await expect(page.locator('#feedback')).toContainText('Correct');await expect(page.locator('#feedback')).toContainText('Correct answer:');
 await page.getByRole('button',{name:'Flag for review'}).click();await page.reload();await page.getByRole('button',{name:'Resume saved session'}).click();await expect(page.locator('input[name=choice][value=b]')).toBeChecked();await expect(page.getByRole('button',{name:'Remove flag'})).toBeVisible();
 await page.getByRole('button',{name:'Submit assessment'}).click();await page.locator('#confirm-submit').click();await expect(page.locator('#results')).toContainText('1 correct');await expect(page.locator('#results')).toContainText('19 unanswered');await expect(page.locator('#results')).toContainText('1/20');
 await page.goto('/review/');await expect(page.locator('#review-count')).toContainText('19 items');
 await page.goto('/progress/');await expect(page.locator('#history')).toContainText('1/20');
});
test('exam answer withheld until submission and expiration survives reload',async({page})=>{
 await page.goto('/assessment/final/');await page.selectOption('#duration','60');await page.locator('#start').click();await expect(page.locator('#check')).toBeHidden();await page.locator('input[name=choice][value=b]').check();await expect(page.locator('#feedback')).toBeHidden();
 await page.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));s.attempts.final.startedAt=Date.now()-3601000;s.attempts.final.deadline=Date.now()-1000;localStorage.setItem(k,JSON.stringify(s))},key);
 await page.reload();await page.locator('#resume-attempt').click();await expect(page.locator('#results')).toContainText('TIME EXPIRED');await expect(page.locator('#results')).toContainText('/100');await expect(page.locator('#session')).toBeHidden();
});
test('interactive labs and narrow-screen navigation',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/learn/ch4/');await page.locator('#boundary').fill('101');await page.locator('#evaluate').click();await expect(page.locator('#boundary-result')).toContainText('upper invalid');
 await page.locator('#member').check();await page.locator('#basket').check();await expect(page.locator('#decision')).toHaveText('Discount applied');
 for(let i=0;i<3;i++)await page.locator('#fail-pin').click();await expect(page.locator('#pin-state')).toContainText('Locked');
 await page.locator('#true-branch').check();await expect(page.locator('#cover-result')).toHaveText('Statements 2/2 · branch outcomes 1/2');
 await page.locator('#menu').click();await expect(page.locator('#sidebar')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('#sidebar')).toBeHidden();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
 await page.goto('/assessment/final/');await page.locator('#start').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
});
test('invalid persistence data remains untouched and explicit valid import recovers it',async({page})=>{
 await page.goto('/');await page.evaluate(k=>localStorage.setItem(k,'broken-json'),key);
 await page.goto('/learn/ch1/');await page.locator('[data-lesson=lesson-1-0]').check();expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('broken-json');await expect(page.locator('#lesson-status')).toContainText('storage');
 await page.goto('/progress/');page.once('dialog',d=>d.accept());
 const data={version:1,baseline:'27a07d00ef2468b8e13855b9671acba0e33c81f9',completed:{'lesson-1-0':true},attempts:{},history:[],mistakes:[],lastRoute:'/learn/'};
 await page.locator('#import').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});await expect(page.locator('#backup-status')).toHaveText('Backup imported.');await expect(page.locator('#lessons')).toContainText('1/');
 const dl=page.waitForEvent('download');await page.locator('#export').click();expect((await dl).suggestedFilename()).toBe('testcraft-progress.json');
});

test('learner curriculum and application workshop',async({page})=>{await page.goto('/coverage/');await expect(page.getByRole('heading',{name:'Explore the curriculum'})).toBeVisible();await expect(page.getByRole('link',{name:/Practice objectives/})).toHaveCount(6);await expect(page.locator('main')).not.toContainText('Review limitations');await page.goto('/application/');await expect(page.locator('[data-drill]')).toHaveCount(8);await page.locator('[name=drill-0][value="1"]').check();await page.locator('[data-check="0"]').click();await expect(page.locator('[data-feedback="0"]')).toContainText('Correct.');await page.locator('[name=drill-0][value="0"]').check();await page.locator('[data-check="0"]').click();await expect(page.locator('[data-feedback="0"]')).toContainText('Not quite.');});
test('timed mock exam and objective practice persist without academic notices',async({page})=>{await page.goto('/');await expect(page.locator('main')).not.toContainText('Academic review');await page.goto('/assessment/objective1/');await page.locator('#start').click();await expect(page.locator('#navigator button')).toHaveCount(14);await page.locator('input[name=choice]').first().check();await page.locator('#check').click();await expect(page.locator('#feedback')).toContainText('Correct answer:');await page.goto('/assessment/mock/');await page.selectOption('#duration','75');await page.locator('#start').click();await expect(page.locator('#navigator button')).toHaveCount(40);await expect(page.locator('#check')).toBeHidden();await page.locator('input[name=choice]').first().check();await page.reload();await page.locator('#resume-attempt').click();await expect(page.locator('input[name=choice]:checked')).toHaveCount(1);await expect(page.locator('#timer')).toContainText(/7[34]:/);await page.locator('#submit').click();await page.locator('#confirm-submit').click();await expect(page.locator('#results')).toContainText('/40');await page.goto('/progress/');await expect(page.locator('#history')).toContainText('CTFL-style mock exam');});
test('earlier saved attempt remains readable with historical scoring',async({page})=>{await page.goto('/assessment/ch1/');await page.locator('#start').click();await page.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));delete s.attempts.ch1.edition;localStorage.setItem(k,JSON.stringify(s))},key);await page.reload();await page.locator('#resume-attempt').click();await page.locator('#submit').click();await page.locator('#confirm-submit').click();await expect(page.locator('#results')).toContainText('0/17');await expect(page.locator('#results')).toContainText('Earlier assessment edition');});

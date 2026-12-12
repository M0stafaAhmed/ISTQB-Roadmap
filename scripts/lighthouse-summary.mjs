import {readFileSync} from 'node:fs';
for(const page of ['overview','lesson','certificate']){
 const report=JSON.parse(readFileSync('test-results/lighthouse/'+page+'.json','utf8'));
 if(report.runtimeError)throw Error(page+': '+report.runtimeError.message);
 const c=report.categories,a=report.audits;
 console.log('LIGHTHOUSE '+JSON.stringify({page,performance:Math.round(c.performance.score*100),accessibility:Math.round(c.accessibility.score*100),bestPractices:Math.round(c['best-practices'].score*100),lcpMs:Math.round(a['largest-contentful-paint'].numericValue),cls:a['cumulative-layout-shift'].numericValue,tbtMs:Math.round(a['total-blocking-time'].numericValue),totalBytes:a['total-byte-weight']?.numericValue,failedAccessibility:c.accessibility.auditRefs.filter(x=>a[x.id]?.score===0).map(x=>x.id)}));
}

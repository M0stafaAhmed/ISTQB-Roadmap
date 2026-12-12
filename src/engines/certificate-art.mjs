import QRCode from 'qrcode';
import {qrSummary} from './certificate-policy.mjs';
export const WIDTH=1400,HEIGHT=990;
export const PAGE=[841.89,595.28];
const ink='#142438',teal='#087b70',cyan='#006a9c',gold='#ab8647',muted='#425a70',paper='#fcfaf4';
const sans='Arial, system-ui, sans-serif',serif='Georgia, "Times New Roman", serif';
function text(c,t,x,y,size,color=ink,weight=400,align='left',family=sans,maxWidth){
 c.fillStyle=color;c.font=weight+' '+size+'px '+family;c.textAlign=align;c.textBaseline='alphabetic';if(maxWidth)c.fillText(String(t),x,y,maxWidth);else c.fillText(String(t),x,y);
}
function line(c,x,y,xx,yy,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function fit(c,t,max,size,weight,family){for(let s=size;s>=10;s-=1){c.font=weight+' '+s+'px '+family;if(c.measureText(t).width<=max)return s}return 10}
function nameLines(c,name){
 let size=fit(c,name,1170,65,600,serif);
 if(size>=38)return {lines:[name],size};
 const words=name.split(' ');if(words.length>1){let split=1,best=Infinity;for(let i=1;i<words.length;i++){const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ');const width=Math.max(c.measureText(a).width,c.measureText(b).width);if(width<best){best=width;split=i}}
 const lines=[words.slice(0,split).join(' '),words.slice(split).join(' ')];size=Math.min(...lines.map(t=>fit(c,t,1170,47,600,serif)));return {lines,size}}
 return {lines:[name],size};
}
function logo(c,x,y){rect(c,x,y,47,47,ink);c.strokeStyle='#38bdf8';c.lineWidth=3;for(let i=0;i<2;i++)for(let j=0;j<2;j++)c.strokeRect(x+8+i*15,y+8+j*15,11,11);c.strokeStyle='#2dd4bf';c.lineWidth=4;c.beginPath();c.moveTo(x+11,y+25);c.lineTo(x+22,y+35);c.lineTo(x+37,y+12);c.stroke()}
function metric(c,x,label,value){rect(c,x,566,374,108,'#edf2ef');rect(c,x,566,5,108,teal);text(c,value,x+24,616,36,ink,700);text(c,label,x+24,648,16,muted,700)}
export function renderCertificate(canvas,record=null,scale=2.5){
 canvas.width=Math.round(WIDTH*scale);canvas.height=Math.round(HEIGHT*scale);const c=canvas.getContext('2d');if(!c)throw Error('Certificate rendering is not supported by this browser.');
 c.scale(canvas.width/WIDTH,canvas.height/HEIGHT);rect(c,0,0,WIDTH,HEIGHT,paper);
 rect(c,0,0,WIDTH,15,ink);rect(c,0,975,WIDTH,15,ink);
 c.strokeStyle=gold;c.lineWidth=2;c.strokeRect(35,35,1330,920);c.strokeStyle='#d9c8a4';c.lineWidth=1;c.strokeRect(44,44,1312,902);
 // Fine geometric corner accents, no simulated accreditation seal or signature.
 for(const [x,y,sx,sy] of [[44,44,1,1],[1356,44,-1,1],[44,946,1,-1],[1356,946,-1,-1]]){line(c,x,y+sy*78,x+sx*78,y,gold,2);line(c,x,y+sy*93,x+sx*93,y,'#d9c8a4')}
 logo(c,90,84);text(c,'TestCraft',151,113,35,ink,700);text(c,'INDEPENDENT LEARNING WORKSPACE',152,133,13,muted,700);
 text(c,'LEARNING PROGRAM',1310,101,14,muted,700,'right');text(c,'CTFL  •  SYLLABUS v4.0.1',1310,130,20,teal,700,'right');
 line(c,90,157,1310,157,'#d9c8a4');
 text(c,'CERTIFICATE OF COMPLETION',700,229,51,ink,500,'center',serif);
 text(c,'PRESENTED TO',700,276,17,muted,700,'center');
 const display=record?.name??'Your name';const name=nameLines(c,display);
 if(name.lines.length===1)text(c,name.lines[0],700,366,name.size,teal,600,'center',serif,1170);
 else name.lines.forEach((t,i)=>text(c,t,700,334+i*54,name.size,teal,600,'center',serif,1170));
 line(c,285,400,1115,400,gold,1.5);
 text(c,'For completing the TestCraft independent learning program',700,448,27,ink,400,'center');
 text(c,'Certified Tester Foundation Level (CTFL) preparation',700,486,25,ink,500,'center');
 text(c,'Six chapters  •  14 roadmap milestones  •  Self-paced study',700,524,19,muted,400,'center');
 metric(c,90,'LESSONS COMPLETED',record?record.lessons+'/19':'— / 19');
 metric(c,513,'CHAPTER ASSESSMENTS PASSED',record?record.chapters+'/6':'— / 6');
 metric(c,936,'EXTENDED FINAL SCORE',record?record.final.correct+'/'+record.final.total:'— / 100');
 line(c,90,707,1310,707,'#d9c8a4');
 text(c,'GENERATED ON (UTC)',90,742,14,muted,700);text(c,record?.date??'YYYY-MM-DD',90,777,27,ink,600);
 text(c,record?.lookupUrl?'CERTIFICATE REFERENCE':'LOCAL CERTIFICATE REFERENCE',90,819,14,muted,700);text(c,record?.reference??'TC-XXXXX-XXXXX-XXXXX-XXXXX',90,852,23,ink,600);
 text(c,'COMPLETION POLICY',625,742,14,muted,700);text(c,'65% minimum per assessment',625,776,22,ink,600);
 text(c,record?.lookupUrl?(record.environment==='preview'?'Registered preview record':'Registered learning record'):'Learner-generated record',625,816,21,teal,600);text(c,'Identity and results not independently verified.',625,848,17,muted);
 if(record){
  const q=QRCode.create(record.lookupUrl??qrSummary(record),{errorCorrectionLevel:'M'});const count=q.modules.size,unit=Math.floor(144/(count+8)),size=(count+8)*unit,originX=1230-size/2,originY=721;
  rect(c,originX,originY,size,size,'#fff');for(let row=0;row<count;row++)for(let col=0;col<count;col++)if(q.modules.get(row,col))rect(c,originX+(col+4)*unit,originY+(row+4)*unit,unit,unit,ink);
  text(c,record.lookupUrl?'Open registered record':'Record summary',1230,884,14,muted,700,'center');
 }else{c.setLineDash([5,6]);c.strokeStyle='#b7c9d8';c.strokeRect(1167,738,126,126);c.setLineDash([]);text(c,'PREVIEW',1230,808,16,muted,700,'center')}
 line(c,90,899,1310,899,'#d9c8a4');
 text(c,record?'Independent, non-accredited learning record. Not an official ISTQB certification.':'DESIGN PREVIEW — NOT AN ISSUED CERTIFICATE',700,930,18,record?muted:cyan,700,'center');
 return canvas
}
export async function certificatePDF(canvas,record){
 if(!record)throw Error('Complete the certificate requirements first.');
 const {PDFDocument}=await import('pdf-lib');
 const pdf=await PDFDocument.create();
 pdf.setTitle('TestCraft Certificate of Completion');pdf.setAuthor('TestCraft learner workspace');pdf.setSubject('Learner-generated independent CTFL learning completion record; not official ISTQB certification');pdf.setKeywords([record.reference,'TestCraft','local completion record']);pdf.setLanguage('en');
 const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Unable to render certificate image.')),'image/png'));
 const image=await pdf.embedPng(await png.arrayBuffer());const p=pdf.addPage(PAGE);p.drawImage(image,{x:0,y:0,width:PAGE[0],height:PAGE[1]});
 return pdf.save()
}

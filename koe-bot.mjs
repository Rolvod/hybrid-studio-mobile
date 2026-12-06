import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const mode=process.env.KOE_MODE||'quick', seed=Number(process.env.KOE_SEED||38192)>>>0;
const rounds={quick:5,full:30,overdrive:150}[mode];
if(!rounds)throw Error('Unknown mode');
let state=seed;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
const pick=a=>a[Math.floor(random()*a.length)];
const out='koe-report';await mkdir(out,{recursive:true});
const results=[];const browser=await chromium.launch();
const queries=[
 ['sum','hs_unary','sum'],['сумма','hs_unary','sum'],['сумма списка','hs_unary','sum'],['сложить все элементы массива','hs_unary','sum'],
 ['max','hs_unary','max'],['максимум','hs_unary','max'],['min','hs_unary','min'],['минимум','hs_unary','min'],
 ['добавить элемент в список','hs_listop','append'],['добавить в массив','hs_listop','append'],['добавиить в массив','hs_listop','append'],['append','hs_listop','append'],
 ['удалить значение из списка','hs_listop','remove'],['расширить список','hs_listop','extend'],['сортировать список','hs_sort','sort'],['развернуть список','hs_sort','reverse'],['очистить список','hs_sort','clear'],
 ['число','math_number'],['арифметика','math_arithmetic'],['вывести','text_print'],['строка','text'],['если','controls_if'],['пока','controls_whileUntil'],['длина списка','lists_length']
];
async function session(name,fn){
 const context=await browser.newContext({viewport:{width:393,height:780},isMobile:true,hasTouch:true,acceptDownloads:true});
 const p=await context.newPage();p.setDefaultTimeout(4000);const errors=[],actions=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.type()==='confirm'?d.accept():d.dismiss());
 const record=async(label,f)=>{const start=Date.now();actions.push(label);let detail,status='PASS';try{detail=await f();}catch(e){status='FAIL';detail=String(e);}
 const id=results.length+1;const row={id,session:name,label,status,detail,ms:Date.now()-start,seed,actions:actions.slice(-40)};
 if(status==='FAIL'){row.screenshot='failure-'+id+'.png';await p.screenshot({path:out+'/'+row.screenshot}).catch(()=>{delete row.screenshot});row.workspace=await p.evaluate(()=>localStorage.getItem('hs-mobile')).catch(()=>null);}
 results.push(row);console.log('['+status+'] '+name+' '+label+' '+JSON.stringify(detail??''));};
 try{await p.goto('http://127.0.0.1:4173');await p.locator('#workspace svg').first().waitFor();await fn(p,record);await record('No uncaught page errors',()=>assert.deepEqual(errors,[]));}
 catch(e){await record('Session infrastructure',()=>{throw e});}finally{await context.close();}
}
const click=(p,id)=>p.locator('#'+id).click();
async function search(p,q){if(!await p.locator('#sheet').evaluate(e=>e.open))await click(p,'searchOpen');await p.locator('#search').fill(q);return p.locator('#results .blockCard').evaluateAll(es=>es.map(e=>({label:e.querySelector('.blockCardTitle')?.textContent,type:e.querySelector('.blockPreview')?.dataset.type,fields:JSON.parse(e.querySelector('.blockPreview')?.dataset.fields||'{}')})));}
async function add(p,q,type,op){const rows=await search(p,q);const i=rows.findIndex(x=>x.type===type&&(!op||x.fields.OP===op));assert.ok(i>=0,'Missing '+type+' for '+q);await p.locator('#results .blockCard').nth(i).click();}
async function code(p){await click(p,'code');const c=await p.locator('#output').innerText();await click(p,'close');return c;}
async function run(p,expected){await click(p,'run');await p.waitForFunction(()=>/Программа завершена|Ошибка:|Ошибка среды:|Остановлено:/.test(document.querySelector('#terminal').textContent),{},{timeout:45000});const t=await p.locator('#terminal').innerText();await click(p,'closeConsole');assert.match(t,/Программа завершена/);assert.ok(t.split('\n').includes(String(expected)),t);return t;}
try{
for(let n=0;n<rounds;n++){
 await session('SEARCH-'+n,async(p,check)=>{
 for(const [q,type,op] of queries){await check(q,async()=>{const rows=await search(p,q);const rank=rows.findIndex(x=>x.type===type&&(!op||x.fields.OP===op))+1;assert.ok(rank>0&&rank<=10,JSON.stringify({expected:{type,op},rank,top:rows.slice(0,10)}));return {rank,top:rows.slice(0,3)};});}
 });
}
for(let n=0;n<Math.max(2,Math.ceil(rounds/3));n++){
 for(const lang of ['python','javascript'])await session('SMART-'+lang+'-'+n,async(p,check)=>{
 await p.locator('#lang').selectOption(lang);
 await check('Create print block through search',()=>add(p,'вывести','text_print'));
 await check('Open selected block context and inspect socket',async()=>{await click(p,'context');assert.ok(await p.locator('#sockets button').count()>0);});
 await check('Find and connect numeric value through context',async()=>{const rows=await search(p,'число');const i=rows.findIndex(x=>x.type==='math_number');assert.ok(i>=0);await p.locator('#results .blockCard').nth(i).click();});
 await check('Generated print contains connected zero',async()=>{const c=await code(p);assert.match(c,lang==='python'?/print\(0\)/:/console\.log\(0\)/);return c;});
 await check('Execute generated program',()=>run(p,0));
 await check('Reload and retain generated program',async()=>{await p.reload();await p.locator('#workspace svg').first().waitFor();assert.match(await code(p),lang==='python'?/print\(0\)/:/console\.log\(0\)/);});
 });
}
await session('CHAOS',async(p,check)=>{
 for(let n=0;n<rounds*20;n++){
 const action=pick(['search','catalog','zoom','undo','redo','context','reload']);
 await check(n+' '+action,async()=>{
 if(await p.locator('#sheet').evaluate(e=>e.open))await click(p,'closeSheet');
 if(action==='search'){const q=pick(queries)[0];await search(p,q);await click(p,'closeSheet');}
 else if(action==='catalog'){await click(p,'blocks');const b=p.locator('#categories button');const count=await b.count();assert.ok(count>0);await b.nth(Math.floor(random()*count)).click();await click(p,'closeSheet');}
 else if(action==='zoom')await click(p,pick(['plus','minus','fit']));
 else if(action==='context'){await click(p,'context');await click(p,'closeSheet');}
 else if(action==='reload'){await p.reload();await p.locator('#workspace svg').first().waitFor();}
 else await click(p,action);
 assert.ok(await p.locator('#workspace svg').count()>0);
 });
 }
});
}finally{
 await browser.close();
 const passed=results.filter(r=>r.status==='PASS').length;
 const report={mode,seed,passed,failed:results.length-passed,total:results.length,results};
 await writeFile(out+'/report.json',JSON.stringify(report,null,2));
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 await writeFile(out+'/index.html','<!doctype html><meta charset="utf-8"><title>KOE BOT</title><style>body{font:16px system-ui;background:#141b26;color:#eee;padding:20px}details{padding:10px;border-bottom:1px solid #555}pre{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#9cf}.FAIL{color:#ff9292}.PASS{color:#9eebae}</style><h1>KOE BOT — '+esc(mode)+'</h1><p>'+passed+'/'+results.length+' passed; seed '+seed+'</p>'+results.map(r=>'<details><summary class="'+r.status+'">'+esc(r.status+' '+r.session+' '+r.label)+'</summary><pre>'+esc(JSON.stringify(r,null,2))+'</pre>'+(r.screenshot?'<a href="'+r.screenshot+'">Screenshot</a>':'')+'</details>').join(''));
 console.log('KOE BOT: '+passed+'/'+results.length+' passed');
 if(!results.length||passed!==results.length)process.exitCode=1;
}

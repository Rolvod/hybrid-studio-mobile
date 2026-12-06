import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
const results=[];
const num=n=>({type:'math_number',fields:{NUM:n}});
const str=s=>({type:'text',fields:{TEXT:s}});
const input=block=>({block});
const print=b=>({type:'text_print',inputs:{TEXT:input(b)}});
const fixture=(blocks,variables=[])=>({version:2,workspace:{...(variables.length?{variables}:{}),blocks:{languageVersion:0,blocks}}});
async function test(name,fn){
 const context=await browser.newContext({viewport:{width:393,height:780},isMobile:true,hasTouch:true});
 const page=await context.newPage();const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.type()==='confirm'?d.accept():d.dismiss());
 try{await page.goto('http://127.0.0.1:4173');await page.locator('#workspace svg').first().waitFor();await fn(page);assert.deepEqual(errors,[]);results.push({name,status:'PASS'});}
 catch(e){results.push({name,status:'FAIL',error:String(e)});await page.screenshot({path:'pocket-failure-'+results.length+'.png'}).catch(()=>{});}
 finally{await context.close();console.log('['+results.at(-1).status+'] '+name+(results.at(-1).error?' '+results.at(-1).error:''));}
}
async function load(p,d){await p.locator('#project').click();await p.locator('#projectFile').setInputFiles({name:'test.hybrid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(d))});await p.locator('#projectSheet').waitFor({state:'hidden',timeout:5000});}
async function code(p){await p.locator('#code').click();return await p.locator('#output').innerText();}
async function run(p,expected){await p.locator('#runCode').click();await p.waitForFunction(()=>/Программа завершена|Ошибка:|Ошибка среды:|Остановлено:/.test(document.querySelector('#terminal').textContent),{},{timeout:45000});const t=await p.locator('#terminal').innerText();assert.match(t,/Программа завершена/);assert.ok(t.split('\n').includes(String(expected)),t);}
async function search(p,q){await p.locator('#searchOpen').click();await p.locator('#search').fill(q);return p.locator('#results .blockCard');}
try{
await test('Boot and catalog navigation',async p=>{await p.locator('#blocks').click();assert.ok(await p.locator('#categories button').count()>5);await p.locator('#categories button').first().click();assert.ok(await p.locator('#results .blockCard').count()>0);await p.locator('#closeSheet').click();});
await test('Python generation and actual Pyodide execution',async p=>{await load(p,fixture([print(num(70))]));assert.match(await code(p),/print\(70\)/);await run(p,70);});
await test('JavaScript generation and worker execution',async p=>{await load(p,{...fixture([print(num(42))]),version:3,language:'javascript'});assert.match(await code(p),/(?:console\.log|window\.alert)/);await run(p,42);});
await test('Function parameter and return execution',async p=>{const def={type:'hs_scope_def',fields:{NAME:'calculate',PARAMS:'x'},inputs:{BODY:input({type:'hs_scope_return',inputs:{VALUE:input({type:'hs_scope_get',fields:{NAME:'x'}})}})},next:input(print({type:'hs_scope_call1',fields:{NAME:'calculate'},inputs:{A0:input(num(70))}}))};await load(p,fixture([def]));assert.match(await code(p),/def calculate\(x\)/);await run(p,70);});
await test('Local loop must not declare global i (reported regression)',async p=>{const loop={type:'controls_forEach',fields:{VAR:{id:'loop-i'}},inputs:{LIST:input({type:'hs_scope_get',fields:{NAME:'x'}}),DO:input(print({type:'hs_scope_get',fields:{NAME:'i'}}))}};await load(p,fixture([{type:'hs_scope_def',fields:{NAME:'calculate',PARAMS:'x'},inputs:{BODY:input(loop)}}],[{id:'loop-i',name:'i'}]));const c=await code(p);assert.match(c,/for i in x/);assert.doesNotMatch(c,/^i\s*=\s*None/m);});
await test('Dedicated local loop avoids global declaration',async p=>{await load(p,fixture([{type:'hs_scope_def',fields:{NAME:'calculate',PARAMS:'x'},inputs:{BODY:input({type:'hs_scope_each',fields:{NAME:'i'},inputs:{LIST:input({type:'hs_scope_get',fields:{NAME:'x'}}),BODY:input(print({type:'hs_scope_get',fields:{NAME:'i'}}))}})}}]));const c=await code(p);assert.match(c,/for i in x/);assert.doesNotMatch(c,/^i\s*=/m);});
for(const q of ['sum','сумма','сумма списка','сложить все элементы массива'])await test('Search direct sum action: '+q,async p=>{const cards=await search(p,q);const found=await cards.evaluateAll(es=>es.some(e=>{const s=e.querySelector('.blockPreview');return s&&JSON.parse(s.dataset.fields||'{}').OP==='sum';}));assert.ok(found,'No directly selectable sum operation');});
await test('Search append action',async p=>{const cards=await search(p,'добавить элемент в список');assert.ok(await cards.evaluateAll(es=>es.some(e=>JSON.parse(e.querySelector('.blockPreview')?.dataset.fields||'{}').OP==='append')));});
await test('Autosave survives reload',async p=>{await load(p,fixture([print(str('sigma-save'))]));await p.reload();await p.locator('#workspace svg').first().waitFor();assert.match(await code(p),/sigma-save/);});
await test('Invalid import preserves current project',async p=>{await load(p,fixture([print(str('keep-me'))]));await p.locator('#project').click();await p.locator('#projectFile').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{bad')});await p.waitForFunction(()=>document.querySelector('#projectFile').value==='');await p.locator('#closeProject').click();assert.match(await code(p),/keep-me/);});
await test('Export project round trip format',async p=>{await load(p,fixture([print(num(8))]));await p.locator('#project').click();const [d]=await Promise.all([p.waitForEvent('download'),p.locator('#exportProject').click()]);const stream=await d.createReadStream();let raw='';for await(const chunk of stream)raw+=chunk.toString();const data=JSON.parse(raw);assert.equal(data.version,2);assert.equal(data.workspace.blocks.blocks[0].type,'text_print');});
}finally{await browser.close();await writeFile('pocket-report.json',JSON.stringify(results,null,2));const passed=results.filter(x=>x.status==='PASS').length;console.log('SIGMA POCKET: '+passed+'/'+results.length);if(results.length!==14||passed!==results.length)process.exitCode=1;}

import {chromium} from 'playwright';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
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
 ['суммировать список','hs_unary','sum'],['суммирование массива','hs_unary','sum'],['наибольший элемент','hs_unary','max'],['наименьший элемент','hs_unary','min'],['добавить значение в конец списка','hs_listop','append'],['удалить элемент по значению','hs_listop','remove'],['число','math_number'],['арифметика','math_arithmetic'],['вывести','text_print'],['строка','text'],['если','controls_if'],['пока','controls_whileUntil'],['длина списка','lists_length']
];
async function session(name,fn){
 const context=await browser.newContext({viewport:{width:393,height:780},isMobile:true,hasTouch:true,acceptDownloads:true});
 const p=await context.newPage();p.setDefaultTimeout(4000);const errors=[],actions=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.type()==='confirm'?d.accept():d.dismiss());
 const record=async(label,f)=>{const start=Date.now();actions.push(label);let detail,status='PASS';try{detail=await f();}catch(e){status=e.name==='TimeoutError'||String(e).includes('BOT_SETUP:')?'BLOCKED':'FAIL';detail=String(e);}
 const id=results.length+1;const row={id,session:name,label,status,detail,ms:Date.now()-start,seed,actions:actions.slice(-40)};
 if(status!=='PASS'){row.screenshot='failure-'+id+'.png';await p.screenshot({path:out+'/'+row.screenshot}).catch(()=>{delete row.screenshot});row.workspace=await p.evaluate(()=>localStorage.getItem('hs-mobile')).catch(()=>null);}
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
 await check('Generated print contains connected zero',async()=>{const c=await code(p);assert.match(c,lang==='python'?/print\(0\)/:/(?:console\.log|window\.alert)\(0\)/);return c;});
 await check('Execute generated program',()=>run(p,0));
 await check('Reload and retain generated program',async()=>{await p.reload();await p.locator('#workspace svg').first().waitFor();assert.match(await code(p),lang==='python'?/print\(0\)/:/(?:console\.log|window\.alert)\(0\)/);});
 });
}

const val=block=>({block}), number=n=>({type:'math_number',fields:{NUM:n}});
const output=b=>({type:'text_print',inputs:{TEXT:val(b)}});
const fixture=(lang,blocks,variables=[])=>({version:lang==='python'?2:3,...(lang==='javascript'?{language:lang}:{}),workspace:{variables,blocks:{languageVersion:0,blocks}}});
async function load(p,d){await click(p,'project');await p.locator('#projectFile').setInputFiles({name:'deep.hybrid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(d))});await p.locator('#projectSheet').waitFor({state:'hidden'});}
async function selectBlock(p,id){await click(p,'fit');const b=p.locator('#workspace [data-id="'+id+'"]').first();const path=b.locator('path.blocklyPath').first();await path.waitFor({state:'visible'});const point=await path.evaluate(e=>{const b=e.getBoundingClientRect();for(let y=4;y<b.height;y+=5)for(let x=4;x<b.width;x+=5){const hit=document.elementFromPoint(b.x+x,b.y+y);if(hit===e)return {x:b.x+x,y:b.y+y};}return null;});if(!point)throw Error('BOT_SETUP: no visible hit point for '+id);await p.mouse.click(point.x,point.y);await p.locator('#workspace .blocklySelected').first().waitFor({state:'visible'});}
async function contextRows(p,id,socket,q=''){try{if(await p.locator('#sheet').evaluate(e=>e.open))await click(p,'closeSheet');await selectBlock(p,id);await click(p,'context');await p.locator('#sheet').waitFor({state:'visible'});assert.equal(await p.locator('#sheetTitle').innerText(),'Контекст','BOT_SETUP: wrong mode');const btn=p.locator('#sockets').getByRole('button',{name:socket,exact:true});await btn.click();await p.locator('#search').fill(q);assert.ok(await p.locator('#sheet').evaluate(e=>e.open),'BOT_SETUP: sheet closed');return await p.locator('#results .blockCard').evaluateAll(es=>es.map(e=>({label:e.querySelector('.blockCardTitle')?.textContent,type:e.querySelector('.blockPreview')?.dataset.type,fields:JSON.parse(e.querySelector('.blockPreview')?.dataset.fields||'{}')})));}finally{if(await p.locator('#sheet').evaluate(e=>e.open))await click(p,'closeSheet');}}
for(const lang of ['python','javascript']){
 const prefix=lang==='python'?'hs_':'js_',sc=prefix+'scope_',oop=prefix+'oop_';
 const local=name=>({type:sc+'get',fields:{NAME:name}});
 const def=(name,params,body)=>({type:sc+'def',fields:{NAME:name,PARAMS:params},inputs:{BODY:val(body)}});
 const ret=b=>({type:sc+'return',inputs:{VALUE:val(b)}});
 await session('DEEP-'+lang+'-function',async(p,check)=>{
 const f=def('calculate','x',ret(local('x')));f.next=val(output({type:sc+'call1',fields:{NAME:'calculate'},inputs:{A0:val(number(73))}}));
 await load(p,fixture(lang,[f]));
 await check('Function argument and return code',async()=>{const c=await code(p);assert.match(c,/calculate\(x\)/);assert.match(c,/return x/);return c;});
 await check('Function runtime',()=>run(p,73));
 });
 await session('DEEP-'+lang+'-nested',async(p,check)=>{
 const target={type:'text_print',id:'inner-print'};
 const loop={type:sc+'for',fields:{NAME:'j'},inputs:{FROM:val(number(0)),TO:val(number(2)),BODY:val(target)}};
 const outer={type:sc+'for',fields:{NAME:'i'},inputs:{FROM:val(number(0)),TO:val(number(2)),BODY:val(loop)}};
 await load(p,fixture(lang,[def('calculate','x',outer)]));
 for(const name of ['x','i','j'])await check('Context local '+name,async()=>{const rows=await contextRows(p,'inner-print','TEXT',name);const rank=rows.findIndex(r=>r.type===sc+'get'&&r.fields.NAME===name)+1;assert.ok(rank>0&&rank<=10,JSON.stringify({rank,rows:rows.slice(0,10)}));return {rank};});
 await check('Value socket excludes statement blocks',async()=>{const rows=await contextRows(p,'inner-print','TEXT');assert.ok(!rows.some(r=>['text_print','controls_if','variables_set',sc+'set',sc+'return'].includes(r.type)),JSON.stringify(rows));});
 await check('No global loop declarations',async()=>{const c=await code(p);assert.doesNotMatch(c,/^(?:var |let )?(?:i|j)\s*(?:=|;)/m);return c;});
 });
 await session('DEEP-'+lang+'-oop',async(p,check)=>{
 const cls={type:oop+'class',fields:{NAME:'Player',BASE:''},inputs:{BODY:val({type:oop+'constructor',fields:{PARAMS:'hp'},inputs:{BODY:val({type:oop+'self_set',fields:{NAME:'hp'},inputs:{VALUE:val(local('hp'))}})}})}};
 cls.next=val(output({type:oop+'get',fields:{NAME:'hp'},inputs:{OBJ:val({type:oop+'new1',fields:{NAME:'Player'},inputs:{A0:val(number(91))}})}}));
 await load(p,fixture(lang,[cls]));
 await check('Constructor and property generation',async()=>{const c=await code(p);assert.match(c,/class Player/);assert.match(c,/(?:self|this)\.hp\s*=\s*hp/);return c;});
 await check('Object property runtime',()=>run(p,91));
 });
 await session('POCKET-'+lang+'-transfer',async(p,check)=>{
  const project=JSON.parse(await readFile(new URL('./qa/'+lang+'.hybrid.json',import.meta.url),'utf8'));
  await load(p,project);
  await check('Insert first constructor suggestion on touch screen and reopen exported project',async()=>{
   await selectBlock(p,'demo-ctor');
   await p.locator('#markers [data-socket=BODY]').tap();
   const list=p.locator('#results'),cards=list.locator('.blockCard');
   assert.equal(await cards.first().locator('.blockCardTitle').innerText(),'Сохранить name в свойстве name');
   assert.equal(await cards.count(),2);
   const visible=await cards.first().evaluate(el=>{
    const box=el.querySelector('.blockCardTitle').getBoundingClientRect(),view=el.parentElement.getBoundingClientRect();
    return box.top>=view.top-1 && box.bottom<=Math.min(view.bottom,innerHeight)+1;
   });
   assert(visible,'First choice requires scrolling');
   await cards.first().tap();
   const source=await code(p);
   assert.match(source,lang==='python'?/self\.name = name/:/this\.name = name/);
   await click(p,'project');
   const download=p.waitForEvent('download');await click(p,'exportProject');
   const exported=JSON.parse(await readFile(await (await download).path(),'utf8'));
   assert.equal(exported.version,lang==='python'?2:3);
   await click(p,'closeProject');
   await load(p,exported);
   assert.equal(await code(p),source);
   await writeFile(out+'/'+lang+'-mobile.hybrid.json',JSON.stringify(exported,null,2));
   return {rank:1,scrolls:0,viewport:p.viewportSize(),source};
  });
 });
 await session('DEEP-'+lang+'-class-context',async(p,check)=>{
 await load(p,fixture(lang,[{type:oop+'class',id:'empty-class',fields:{NAME:'Player',BASE:''}}]));
 await check('Class body only offers members',async()=>{const rows=await contextRows(p,'empty-class','BODY');assert.deepEqual([...new Set(rows.map(r=>r.type))].sort(),[oop+'constructor',oop+'method'].sort());return rows;});
 });
}
await session('DEEP-python-legacy-loop',async(p,check)=>{
 const loop={type:'controls_forEach',fields:{VAR:{id:'loop-i'}},inputs:{LIST:val({type:'hs_scope_get',fields:{NAME:'x'}}),DO:val(output({type:'hs_scope_get',fields:{NAME:'i'}}))}};
 await load(p,fixture('python',[{type:'hs_scope_def',fields:{NAME:'calculate',PARAMS:'x'},inputs:{BODY:val(loop)}}],[{id:'loop-i',name:'i'}]));
 await check('Legacy loop does not leak global i',async()=>{const c=await code(p);assert.match(c,/for i in x/);assert.doesNotMatch(c,/^i\s*=\s*None/m);return c;});
});

await session('TOUCH-EDIT',async(p,check)=>{
 await check('Independent before, after and value sockets; delete without scrolling',async()=>{
  await load(p,fixture('python',[{type:'text_print',id:'print-target'}]));
  for(const name of ['Перед блоком','Следующий блок','TEXT']){
   await selectBlock(p,'print-target');
   await p.locator('#markers').getByRole('button',{name:'Добавить · '+name,exact:true}).tap();
   assert.equal(await p.locator('#sockets .active').innerText(),name);
   if(name==='Перед блоком'){
    await p.locator('#search').fill('вывести');
    await p.locator('#results .blockCard').filter({has:p.locator('[data-type=text_print]')}).first().tap();
    await p.waitForFunction(()=>{
     const roots=JSON.parse(localStorage.getItem('hs-mobile')).blocks.blocks;
     return roots.length===1 && roots[0].type==='text_print' && roots[0].next?.block.id==='print-target';
    });
   }else if(name==='TEXT'){
    await p.locator('#results').evaluate(el=>el.scrollTop=el.scrollHeight);
    await click(p,'deleteBlock');
    await p.waitForFunction(()=>{
     const roots=JSON.parse(localStorage.getItem('hs-mobile')).blocks.blocks;
     return roots.length===1 && roots[0].type==='text_print' && roots[0].id!=='print-target' && !roots[0].next;
    });
   }else await click(p,'closeSheet');
  }
 });
 await check('One read, write and change card for Python variables',async()=>{
  await click(p,'blocks');await p.locator('[data-category="Переменные"]').click();
  const rows=p.locator('#results .blockPreview');
  const types=await rows.evaluateAll(es=>es.map(e=>e.dataset.type));
  for(const t of ['variables_get','variables_set','hs_change'])assert.equal(types.filter(x=>x===t).length,1);
  assert(!types.includes('math_change'));
  await click(p,'closeSheet');
 });
});
for(const [lang,id,lib,fn,arg,expected] of [
 ['python','py_math','math','math.sqrt',81,'9.0'],
 ['python','py_runtime','pyodide.code','pyodide.code.find_imports','import math', "['math']"],
 ['python','py_requests','requests','requests.get','http://127.0.0.1:4173/index.html','<Response [200]>'],
 ['python','py_bs4','bs4','bs4.BeautifulSoup','<p>Hello</p>','<p>Hello</p>'],
 ['python','py_pygame','pygame','pygame.Color','red','(255, 0, 0, 255)'],
 ['python','py_flask','flask','flask.Flask','demo',"<Flask 'demo'>"],
 ['python','py_numpy','numpy','numpy.sqrt',81,'9.0'],
 ['javascript','js_math',null,'Math.sqrt',81,9],
 ['javascript','js_lodash','lodash','lodash.camelCase','hello world',null]
]){
 await session('HBP-'+id,async(p,check)=>{
  await check('Import HBP JSON, reload and run '+fn,async()=>{
   const pack={format:'hybrid-block-pack',version:1,id,language:lang,...(lib?{library:lib}:{}),
    blocks:[{id:'call',function:fn,parameters:[{name:'x',type:typeof arg==='string'?'string':'number'}],returns:'any'}]};
   await p.locator('#lang').selectOption(lang);
   await click(p,'project');
   const message=p.waitForEvent('dialog',{timeout:125000});
   await p.locator('#hbpFile').setInputFiles({name:id+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))});
   const msg=(await message).message();
   if(lang==='javascript'&&lib){assert.match(msg,/Node.js/);return msg}
   if(lib==='pygame' && msg.includes('Не удалось установить')){
    assert(!await p.evaluate(()=>JSON.parse(localStorage.getItem('hbp:python')||'[]').some(e=>e.pack.library==='pygame')));
    return msg;
   }
   assert.match(msg,/Пакет установлен/,msg);
   await p.reload();await p.locator('#workspace svg').first().waitFor();
   if(lib==='requests'||lib==='bs4'||lib==='flask'){
    await search(p,fn);
    const help=p.locator('.hsHelpRow').filter({has:p.locator('[data-type="hbp_'+id+'_call"]')}).first();
    await help.locator('.hsHelpButton').tap();
    const canvas=p.locator('.hsBlockHelp .hsHelpCanvas');
    assert(await canvas.locator('.blocklyBlockCanvas [data-id]').count()>=2);
    assert(await canvas.evaluate(el=>{
     const box=el.getBoundingClientRect();
     return box.width>0 && box.height>0 && box.top>=0 && box.top<innerHeight && el.closest('.hsHelpPair').querySelector('pre').textContent.trim().length>0;
    }));
    await p.locator('.hsHelpTabs button').last().tap();
    const text=await p.locator('.hsBlockHelp').innerText();
    assert(text.includes(fn.split('.').pop()) && text.includes('Python'),text);
    await p.locator('.hsBlockHelp button').first().click();await click(p,'closeSheet');
   }
   const value=typeof arg==='string'?{type:'text',fields:{TEXT:arg}}:number(arg);
   await load(p,fixture(lang,[output({type:'hbp_'+id+'_call',inputs:{ARG0:val(value)}})]));
   assert((await code(p)).includes(fn+'('));
   if(expected!==null)return await run(p,expected);
   await click(p,'run');
   await p.waitForFunction(()=>/Ошибка/.test(document.querySelector('#terminal').textContent),null,{timeout:45000});
   const result=await p.locator('#terminal').innerText();assert(result.includes("No module named '"+lib+"'"),result);return result;
  });
 });
}
await session('INTERFACE-LANGUAGE',async(p,check)=>{
 await check('Keep the JSON translation when switching UI languages',async()=>{
  const pack={format:'hybrid-block-pack',version:1,id:'langtest',language:'javascript',blocks:[{id:'sqrt',function:'Math.sqrt',parameters:[{name:'x',type:'number'}],returns:'number'}]};
  await p.locator('#lang').selectOption('javascript');
  await click(p,'project');
  const installed=p.waitForEvent('dialog');
  await p.locator('#hbpFile').setInputFiles({name:'pack.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))});await installed;
  const locale={sqrt:{name:'Mi raíz',parameters:{x:'mi número'}}};
  await p.locator('#packLocaleFile').setInputFiles({name:'custom.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(locale))});
  await p.waitForFunction(()=>!document.querySelector('#projectSheet')?.open && document.querySelector('#workspace svg'));
  for(const [language,runLabel] of [['kk','Іске қосу'],['en','Run']]){
   await click(p,'project');await p.selectOption('#hsInterfaceLanguage',language);
   await p.waitForFunction(l=>document.documentElement.lang===l,language);
   assert.equal(await p.locator('#run span').textContent(),runLabel);
   assert.equal(await p.locator('#lang').inputValue(),'javascript');
   const hits=await search(p,'Mi raíz');assert(hits.some(x=>x.type==='hbp_langtest_sqrt'&&x.label.includes('Mi raíz')));
   await click(p,'closeSheet');
  }
 });
});
await session('HELP-HTML-TITLE',async(p,check)=>{
 await check('Run the generated BeautifulSoup help example',async()=>{
  await click(p,'project');
  const pack={format:'hybrid-block-pack',version:1,id:'guide',language:'python',library:'bs4',
   blocks:[{id:'text',function:'get_text',kind:'method',receiverType:'bs4.element.Tag',parameters:[],returns:'string'}]};
  const msg=p.waitForEvent('dialog',{timeout:125000});
  await p.locator('#hbpFile').setInputFiles({name:'guide.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))});
  assert.match((await msg).message(),/Пакет установлен/);await p.reload();await search(p,'get_text');
  await p.locator('.hsHelpRow').filter({has:p.locator('[data-type=hbp_guide_text]')}).locator('.hsHelpButton').tap();
  const pair=p.locator('.hsHelpPair');
  assert(await pair.locator('.blocklyBlockCanvas [data-id]').count()>=9);
  const example=await pair.locator('pre').first().textContent();
  for(const term of ['BeautifulSoup','select_one','if title','get_text','print'])assert(example.includes(term),example);
  await p.locator('.hsBlockHelp button').first().click();await click(p,'closeSheet');
  await load(p,fixture('python',[{type:'hs_raw',fields:{CODE:example}}]));
  return run(p,'Привет');
 });
});
await session('HBP-START',async(p,check)=>{
 await check('Installed pack starts with its suggested block before and after reload',async()=>{
  const pack={format:'hybrid-block-pack',version:1,id:'starter',language:'javascript',
   startWith:['round'],blocks:['abs','round','ceil'].map(id=>({id,function:'Math.'+id,parameters:[{name:'x',type:'number'}],returns:'number'}))};
  await p.locator('#lang').selectOption('javascript');await click(p,'project');
  const message=p.waitForEvent('dialog');
  await p.locator('#hbpFile').setInputFiles({name:'starter.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))});
  assert.match((await message).message(),/Пакет установлен/);await click(p,'closeProject');
  for(const reload of [false,true]){
   if(reload){await p.reload();await p.locator('#workspace svg').first().waitFor()}
   await click(p,'blocks');await p.locator('[data-category="Расширения"]').click();
   assert.equal(await p.locator('#results .packHeading').first().innerText(),'starter');
   const ids=await p.locator('#results .blockPreview').evaluateAll(items=>items.map(el=>el.dataset.type));
   assert.deepEqual(ids,['hbp_starter_round','hbp_starter_abs','hbp_starter_ceil']);
   await click(p,'closeSheet');
  }
 });
});
await session('BLOCK-HELP',async(p,check)=>{
 await check('Read loop example without inserting a block',async()=>{
  await search(p,'повторить');
  const row=p.locator('.hsHelpRow').filter({has:p.locator('[data-type=controls_repeat_ext]')}).first();
  const before=await p.evaluate(()=>localStorage.getItem('hs-mobile'));
  await row.locator('.hsHelpButton').tap();
  const guide=p.locator('.hsBlockHelp');
  assert.equal(await guide.locator('.hsHelpCanvas .blocklyDraggable, .hsHelpCanvas .blocklyBlockCanvas [data-id]').count()>0,true);
  assert(await guide.locator('.hsHelpCanvas').isVisible());
  await guide.getByRole('button',{name:'Python',exact:true}).tap();
  assert(await guide.locator('.hsHelpPair pre').first().isVisible());
  assert.match(await guide.innerText(),/range\(3\)/);
  assert.match(await guide.innerText(),/Привет\nПривет\nПривет/);
  await guide.getByRole('button',{name:'Закрыть'}).tap();
  assert(await p.locator('#sheet').evaluate(el=>el.open));
  assert.equal(await p.evaluate(()=>localStorage.getItem('hs-mobile')),before);
 });
});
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
 const blocked=results.filter(r=>r.status==='BLOCKED').length; const failed=results.filter(r=>r.status==='FAIL').length; const groups={};for(const r of results.filter(r=>r.status!=='PASS')){const k=r.status+' '+r.label;groups[k]=(groups[k]||0)+1;} const report={mode,seed,passed,failed,blocked,total:results.length,groups,results};
 await writeFile(out+'/report.json',JSON.stringify(report,null,2));
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 await writeFile(out+'/index.html','<!doctype html><meta charset="utf-8"><title>KOE BOT</title><style>body{font:16px system-ui;background:#141b26;color:#eee;padding:20px}details{padding:10px;border-bottom:1px solid #555}pre{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#9cf}.BLOCKED{color:#ffd080}.FAIL{color:#ff9292}.PASS{color:#9eebae}</style><h1>KOE BOT — '+esc(mode)+'</h1><p>'+passed+'/'+results.length+' passed; failed '+failed+'; blocked '+blocked+'; seed '+seed+'</p>'+results.map(r=>'<details><summary class="'+r.status+'">'+esc(r.status+' '+r.session+' '+r.label)+'</summary><pre>'+esc(JSON.stringify(r,null,2))+'</pre>'+(r.screenshot?'<a href="'+r.screenshot+'">Screenshot</a>':'')+'</details>').join(''));
 console.log('KOE BOT: '+passed+'/'+results.length+' passed');
 if(!results.length||passed!==results.length)process.exitCode=1;
}

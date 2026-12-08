import './interface-locale.js';
import * as En from 'blockly/msg/en';
import './block-help.js';
import './block-help.css';
import './scope.js';
import './oop.js';
import './semantic.js';
import './context-rules.js';
import {HSContextIntent} from './context-intent.mjs';
import './packs.js';
import * as Blockly from 'blockly';
import 'blockly/blocks';
import * as Ru from 'blockly/msg/ru';
import {pythonGenerator,Order as PyOrder} from 'blockly/python';
import {javascriptGenerator,Order as JsOrder} from 'blockly/javascript';
import './style.css';
import {highlight} from './highlight.js';
import {registerPython} from './core-python.js';
import {registerJS} from './core-js.js';
import {HSSearch} from './core-search.js';
HSLocale.setup();
Blockly.setLocale(HSLocale.language==='ru'?Ru:En);
if(HSLocale.language==='kk')Blockly.setLocale(HSLocale.kk);
HSBlockHelp.workspaceMenu(Blockly,()=>document.getElementById('lang').value);
const pyCore=registerPython(Blockly,pythonGenerator,PyOrder),jsCore=registerJS(Blockly,javascriptGenerator,JsOrder);
for(const [lang,g,o,c] of [['python',pythonGenerator,PyOrder,pyCore],['javascript',javascriptGenerator,JsOrder,jsCore]]){globalThis.HSScope.install(lang,Blockly,g,o,c.specs);globalThis.HSOOP.install(lang,Blockly,g,o,c.specs);globalThis.HBP.boot(lang,Blockly,g,o,c.specs);}
const $=id=>document.getElementById(id);
const groups=[['Логика',['controls_if','logic_compare','logic_operation','logic_negate','logic_boolean']],['Циклы',['controls_repeat_ext','controls_whileUntil','controls_for','controls_forEach']],['Числа',['math_number','math_arithmetic','math_random_int','math_round','math_single']],['Текст',['text','text_print','text_join','text_length','text_prompt_ext']],['Списки',['lists_create_with','lists_length','lists_getIndex','lists_setIndex','lists_sort']]];

const aliases={controls_if:'если условие if',controls_repeat_ext:'повтор цикл repeat',controls_whileUntil:'пока while цикл',controls_for:'цикл for',controls_forEach:'каждый элемент',logic_compare:'сравнить равно больше меньше',logic_operation:'и или',logic_negate:'не',logic_boolean:'истина ложь',math_number:'число',math_arithmetic:'сложить вычесть умножить делить',math_random_int:'случайное число random',math_round:'округлить',math_single:'корень математика',text:'строка текст',text_print:'вывести печать print console log',text_join:'соединить строки',text_length:'длина текста',text_prompt_ext:'ввод input',lists_create_with:'создать массив список array',lists_length:'длина массива',lists_getIndex:'получить элемент',lists_setIndex:'добавить изменить элемент массива',lists_sort:'сортировать массив'};

Object.assign(aliases,{variables_get:'Получить переменную',variables_set:'Присвоить переменную',procedures_defnoreturn:'Создать функцию',procedures_defreturn:'Функция с результатом',math_change:'Изменить переменную'});
groups.push(['Переменные',['variables_get','variables_set','math_change']],['Функции',['procedures_defnoreturn','procedures_defreturn']]);
const theme=Blockly.Theme.defineTheme('hybrid',{base:Blockly.Themes.Classic,componentStyles:{workspaceBackgroundColour:'#151e2b',toolboxBackgroundColour:'#202c3d',toolboxForegroundColour:'#e5e7eb',flyoutBackgroundColour:'#202c3d',flyoutForegroundColour:'#e5e7eb',scrollbarColour:'#53647c',scrollbarOpacity:.5,insertionMarkerColour:'#8db8ff',insertionMarkerOpacity:.5}});
const ws=Blockly.inject('workspace',{theme,oneBasedIndex:false,media:'./media/',renderer:'zelos',trashcan:false,grid:{spacing:24,length:2,colour:'#354155',snap:false},zoom:{controls:false,wheel:false,pinch:true,startScale:.85,minScale:.3,maxScale:2},move:{scrollbars:true,drag:true,wheel:false}});
let selected=null,mode='all',category='',target=null,contextOwner=null;
try{const s=localStorage.getItem('hs-mobile');if(s)Blockly.serialization.workspaces.load(JSON.parse(s),ws);$('lang').value=localStorage.getItem('hs-lang')||'python';}catch(e){console.warn(e)}
ws.addChangeListener(e=>{if(e.type===Blockly.Events.SELECTED&&e.workspaceId===ws.id){selected=e.newElementId;}if(!e.isUiEvent)try{localStorage.setItem('hs-mobile',JSON.stringify(Blockly.serialization.workspaces.save(ws)))}catch(e){console.warn(e)}});
$('lang').onchange=()=>localStorage.setItem('hs-lang',$('lang').value);
$('undo').onclick=()=>ws.undo(false);$('redo').onclick=()=>ws.undo(true);
$('plus').onclick=()=>ws.zoomCenter(1);$('minus').onclick=()=>ws.zoomCenter(-1);$('fit').onclick=()=>ws.zoomToFit();
$('code').onclick=()=>{try{$('output').replaceChildren(highlight(generate()))}catch(e){$('output').textContent=String(e)}$('preview').showModal()};
$('close').onclick=()=>$('preview').close();
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('output').textContent);$('copy').textContent='Скопировано'}catch(e){$('copy').textContent='Выделите код вручную'}};
$('project').onclick=()=>$('projectSheet').showModal();$('closeProject').onclick=()=>$('projectSheet').close();$('newProject').onclick=()=>{if(confirm('Удалить все блоки текущего проекта?')){ws.clear();$('projectSheet').close()}};
function socketsOf(b){
 const sockets=b.inputList.filter(i=>i.connection&&!i.connection.isConnected()&&i.isVisible()).map(i=>[i.name,i.connection]);
 if(b.nextConnection&&!b.nextConnection.isConnected())sockets.push(['Следующий блок',b.nextConnection]);
 if(b.previousConnection&&!b.previousConnection.isConnected())sockets.push(['Перед блоком',b.previousConnection]);
 return sockets;
}
let frame=0;
function updateMarkers(){
 frame=0;
 const layer=$('markers'),owner=ws.getBlockById(selected);
 layer.replaceChildren();
 if(!owner||ws.isDragging()||$('sheet').open)return;
 const matrix=ws.getCanvas().getScreenCTM(),rect=layer.getBoundingClientRect();
 if(!matrix)return;
 for(const [name,c] of socketsOf(owner)){
  const point=new DOMPoint(c.x,c.y).matrixTransform(matrix);
  if(point.x<rect.left||point.x>rect.right||point.y<rect.top||point.y>rect.bottom)continue;
  const button=document.createElement('button');
  button.textContent='+';button.dataset.socket=name;
  button.setAttribute('aria-label','Добавить · '+name);
  button.style.left=Math.max(17,Math.min(rect.width-17,point.x-rect.left))+'px';
  button.style.top=Math.max(17,Math.min(rect.height-17,point.y-rect.top))+'px';
  button.onpointerdown=e=>e.stopPropagation();
  button.onclick=()=>{if(ws.getBlockById(selected)===owner&&!c.isConnected())open('context',c)};
  layer.append(button);
 }
}
function scheduleMarkers(){if(!frame)frame=requestAnimationFrame(updateMarkers)}
ws.addChangeListener(scheduleMarkers);
new ResizeObserver(scheduleMarkers).observe($('workspace'));
$('sheet').addEventListener('close',scheduleMarkers);
$('deleteBlock').onclick=()=>{if(contextOwner && !contextOwner.isDisposed())contextOwner.dispose(true);$('sheet').close()};
function add(type,variable,fields,inputs){const owner=mode==='context'?contextOwner:ws.getBlockById(selected);Blockly.Events.setGroup(true);try{const b=ws.newBlock(type);if(variable&&b.getField('VAR'))b.setFieldValue(variable,'VAR');if(fields)for(const [k,v] of Object.entries(fields))b.setFieldValue(v,k);b.initSvg();b.render();function fill(parent,children){for(const [name,n] of Object.entries(children||{})){const c=ws.newBlock(n.type);for(const [k,v] of Object.entries(n.fields||{}))c.setFieldValue(v,k);c.initSvg();c.render();fill(c,n.inputs);const socket=parent.getInput(name)?.connection,other=c.outputConnection||c.previousConnection;if(socket&&other&&ws.connectionChecker.doTypeChecks(socket,other))socket.connect(other);else c.dispose(false)}}fill(b,inputs);let connected=false;if(mode==='context'&&owner){const candidates=target?[target]:[...owner.inputList.map(i=>i.connection),owner.nextConnection].filter(c=>c&&!c.isConnected());for(const c of candidates){const other=c.type===Blockly.ConnectionType.INPUT_VALUE?b.outputConnection:b.previousConnection;if(c===owner.previousConnection){if(!c.isConnected()&&b.nextConnection&&ws.connectionChecker.canConnect(c,b.nextConnection,false)){c.connect(b.nextConnection);connected=true;break}continue}if(!c.isConnected()&&other&&ws.connectionChecker.canConnect(c,other,false)){c.connect(other);connected=true;break}}}if(!connected&&mode==='context'&&target){b.dispose(false);return}if(!connected){const m=ws.getMetrics();b.moveBy((m.viewLeft+30)/ws.scale,(m.viewTop+30)/ws.scale)}b.select();$('sheet').close()}finally{Blockly.Events.setGroup(false)}}
const display={"controls_if":["Если","◇"],"controls_repeat_ext":["Повторить","↻"],"controls_whileUntil":["Пока","↺"],"controls_for":["Цикл со счётчиком","↗"],"controls_forEach":["Для каждого","≡"],"logic_compare":["Сравнить","≠"],"logic_operation":["И / Или","∧"],"logic_negate":["Отрицание","¬"],"logic_boolean":["Истина / Ложь","✓"],"math_number":["Число","#"],"math_arithmetic":["Арифметика","±"],"math_random_int":["Случайное число","⚄"],"math_round":["Округлить","≈"],"math_single":["Математика","√"],"text":["Строка","Aa"],"text_print":["Вывести","›_"],"text_join":["Объединить строки","⊕"],"text_length":["Длина строки","↔"],"text_prompt_ext":["Ввод","⌨"],"lists_create_with":["Создать список","≡"],"lists_length":["Длина списка","#"],"lists_getIndex":["Получить элемент","↳"],"lists_setIndex":["Изменить / добавить","⊞"],"lists_sort":["Сортировать","⇅"],"variables_get":["Получить переменную","↗"],"variables_set":["Присвоить значение","="],"math_change":["Изменить переменную","Δ"],"procedures_defnoreturn":["Создать функцию","ƒ"],"procedures_defreturn":["Функция с результатом","ƒ→"]};const colors=['#5285b6','#5b9d70','#7767ba','#449b88','#8666b4','#b65d8c','#9870ad'];const catIcons=['◇','↻','#','Aa','≡','=','ƒ'];function action(label,fn,icon='›',color='#839ab8'){const b=document.createElement('button');const i=document.createElement('span');i.className='actionIcon';i.textContent=icon;i.style.color=color;const t=document.createElement('span');t.textContent=label;b.append(i,t);b.onclick=fn;$('results').append(b)}
// Render actual Blockly blocks in a separate workspace, never in the user's project.
let previewWorkspace=null;
const previewCache=new Map();
function makePreview(type,fields){
 const key=JSON.stringify([type,fields||{}]);
 if(previewCache.has(key))return previewCache.get(key).cloneNode(true);
 if(!previewWorkspace){
  const host=document.createElement('div');host.className='previewWorkspace';host.setAttribute('aria-hidden','true');document.body.append(host);
  previewWorkspace=Blockly.inject(host,{theme,renderer:'zelos',readOnly:true,media:'./media/',scrollbars:false,zoom:{startScale:1},sounds:false});
 }
 Blockly.Events.disable();
 try{
  const b=previewWorkspace.newBlock(type);
  try{
   if(fields)for(const [k,v] of Object.entries(fields))b.setFieldValue(v,k);
   b.initSvg();b.render();
   const root=b.getSvgRoot(), bounds=root.getBBox();
   if(!bounds.width||!bounds.height)throw Error('Empty preview');
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox',[bounds.x-4,bounds.y-4,bounds.width+8,bounds.height+8].join(' '));
   svg.setAttribute('width',String(bounds.width+8));svg.setAttribute('height',String(bounds.height+8));
   svg.setAttribute('aria-hidden','true');svg.setAttribute('preserveAspectRatio','xMinYMin meet');svg.style.aspectRatio=(bounds.width+8)+' / '+(bounds.height+8);svg.style.width='min(100%, '+(bounds.width+8)+'px)';svg.classList.add('catalogBlockSvg');
   const clone=root.cloneNode(true);clone.removeAttribute('transform');for(const el of clone.querySelectorAll('text')){const original=root.querySelectorAll('text')[Array.from(clone.querySelectorAll('text')).indexOf(el)];if(original){const st=getComputedStyle(original);el.style.fontFamily=st.fontFamily;el.style.fontSize=st.fontSize;el.style.fontWeight=st.fontWeight;el.style.fill=st.fill;}}svg.append(clone);
   previewCache.set(key,svg);return svg.cloneNode(true);
  }finally{b.dispose(false)}
 }finally{Blockly.Events.enable()}
}
const previewObserver=new IntersectionObserver(entries=>{
 for(const entry of entries){if(!entry.isIntersecting)continue;
  const slot=entry.target;previewObserver.unobserve(slot);
  if(!slot.isConnected)continue;
  try{slot.replaceChildren(makePreview(slot.dataset.type,JSON.parse(slot.dataset.fields)));}
  catch(e){slot.textContent='Предпросмотр недоступен';console.warn('Block preview',e);}
 }
},{root:$('results'),rootMargin:'120px'});
function blockAction(d,label,fn){
 const b=document.createElement('button');b.className='blockCard';b.type='button';
 const title=document.createElement('span');title.className='blockCardTitle';title.textContent=d.packId?label:HSLocale.t(label);
 const slot=document.createElement('span');slot.className='blockPreview';slot.dataset.type=d.type;slot.dataset.fields=JSON.stringify(d.fields||{});slot.textContent='…';
 b.append(title,slot);b.onclick=fn;$('results').append(HSBlockHelp.row(b,Blockly,d,label,$('lang').value));previewObserver.observe(slot);
}
const categoryMeta={
'Логика':['◇','#5285b6'],'Циклы':['↻','#5b9d70'],'Числа':['#','#7767ba'],'Текст':['Aa','#449b88'],'Списки':['≡','#8666b4'],'Массивы':['≡','#8666b4'],'Переменные':['=','#b65d8c'],'Функции':['ƒ','#9870ad'],'Ввод и вывод':['›_','#579ddd'],'Словари':['{}','#d17eaa'],'Объекты':['{}','#d17eaa'],'Файлы':['▤','#6baeb9'],'Библиотеки':['+','#7694b7'],'Дополнительно':['</>','#a1aabb'],'Локальные переменные':['=','#d59a52'],'Множества и кортежи':['∩','#60b77e'],'Встроенные функции':['ƒ','#60b77e'],'Исключения':['!','#d19a55']};
const normalizedCat=c=>({Математика:'Числа',Строки:'Текст',Ввод:'Ввод и вывод'})[c]||c;
const shortLabels={hs_change:'Изменить переменную',hs_print:'Вывести значение',hs_input:'Ввести значение',hs_math:'Арифметическая операция',hs_unary:'Математическая функция',hs_listop:'Добавить / удалить / расширить список',hs_sort:'Сортировать / развернуть / очистить список',hs_setop:'Операция над множествами',hs_collection:'Создать коллекцию',hs_builtin:'Встроенная функция коллекции',hs_textop:'Операция над текстом',hs_textarg:'Поиск и обработка текста',hs_mathlib:'Функция модуля math',hs_mathconst:'Математическая константа',hs_local_change:'Изменить локальную переменную',hs_listquery:'Количество / индекс элемента',js_remove:'Удалить элемент массива по индексу',js_input:'Ввести текст',js_print:'Вывести значение'};
const cleanLabel=d=>shortLabels[d.type]||String(d.label??d.type).replace(/%\d+/g,'…').replace(/\s+/g,' ').trim();
function catalog(){const py=$('lang').value==='python';const custom=(py?pyCore.specs:jsCore.specs).map(d=>({...d,cat:normalizedCat(d.cat)}));const standard=Object.keys(aliases).map(type=>({type,label:HSLocale.t(display[type]?.[0]||aliases[type]),keywords:aliases[type],cat:groups.find(g=>g[1].includes(type))?.[0]})).map(d=>({...d,cat:!py&&d.cat==='Списки'?'Массивы':d.cat}));return [...standard,...custom].filter(d=>d.cat&&Blockly.Blocks[d.type]&&!globalThis.HSContextRules.legacy(d.type));}
function render(){previewObserver.disconnect();$('results').scrollTop=0;const q=$('search').value.trim().toLowerCase();$('results').replaceChildren();const owner=mode==='context'?contextOwner:ws.getBlockById(selected);if(!q&&!target&&category==='Переменные'){action('+ Создать переменную',()=>{const name=prompt('Имя переменной');if(name?.trim()){ws.getVariableMap().createVariable(name.trim());render()}});}
let rows=catalog();if(mode==='context'&&owner&&target){const before=target===owner.previousConnection;
 const destination=before?{type:Blockly.ConnectionType.NEXT_STATEMENT,getCheck:()=>target.getCheck()}:target;
 const ctx=globalThis.HBSemantic.analyze(ws,owner,destination,$('lang').value);const initial=[...rows,...($('lang').value==='python'?HSSearch.actions:[])].map(d=>({...d,n:{type:d.type,fields:d.fields||{},inputs:{}}}));const enriched=globalThis.HBSemantic.enrich(initial,ctx,ws);const prepared=globalThis.HSContextRules.prepare(Blockly,ws,enriched,ctx,destination,rows);const ranked=globalThis.HSContextRules.rank(prepared,ctx,q,(query,items)=>query?HSSearch.rank(query,items):items);
 const supported=new Set(rows.map(d=>d.type));
 function available(n){return supported.has(n.type)&&Object.values(n.inputs||{}).every(available)}
 rows=(q||before?ranked:HSContextIntent.rank(ranked,owner,target,ctx)).filter(d=>available(d.n)).slice(0,80).map(d=>({...d,type:d.n.type,fields:d.n.fields,inputs:d.n.inputs}));}else if(q){const extra=$('lang').value==='python'?HSSearch.actions.map(d=>({...d,cat:'Списки'})):[];rows=HSSearch.rank(q,[...rows,...extra]).slice(0,50)}else if(category)rows=rows.filter(d=>d.cat===category);else if(mode==='context'&&owner){rows=[]}
if(!q&&category==='Переменные'&&$('lang').value==='python')rows=rows.filter(d=>d.type!=='math_change');
let lastPack=null;
for(const d of rows){
 if(!q&&!target&&category==='Расширения'&&d.packId&&d.packId!==lastPack){
  const heading=document.createElement('h3');heading.className='packHeading';heading.textContent=d.packName;
  $('results').append(heading);lastPack=d.packId;
 }
 const [symbol,color]=categoryMeta[d.cat]||['›','#839ab8'];blockAction(d,d.fields?d.label:cleanLabel(d),()=>add(d.type,null,d.fields,d.inputs))}if(!$('results').children.length)$('results').textContent=HSLocale.t('Ничего не найдено');if(mode==='context'&&!q&&owner){action('Свернуть / развернуть',()=>{owner.setCollapsed(!owner.isCollapsed());$('sheet').close()})}}
function open(m,requested=null){mode=m;category='';target=null;contextOwner=m==='context'?(ws.getBlockById(selected)||null):null;$('sheetTitle').textContent=HSLocale.t(m==='context'?'Контекст':'Блоки');$('search').value='';$('categories').replaceChildren();for(const name of new Set(catalog().map(d=>d.cat))){const b=document.createElement('button');b.dataset.category=name;const [symbol,color]=categoryMeta[name]||['›','#839ab8'];const i=document.createElement('span');i.textContent=symbol;i.style.color=color;i.className='catIcon';const t=document.createElement('span');t.textContent=HSLocale.t(name);b.append(i,t);b.onclick=()=>{category=category===name?'':name;for(const el of $('categories').children)el.classList.toggle('active',el.dataset.category===category);render()};$('categories').append(b)}const owner=contextOwner;$('deleteBlock').hidden=!owner;$('sockets').replaceChildren();if(m==='context'&&owner){const sockets=socketsOf(owner);target=requested||sockets[0]?.[1]||null;for(const [name,c] of sockets){const b=document.createElement('button');b.textContent=name;b.classList.toggle('active',c===target);b.onclick=()=>{target=c;for(const el of $('sockets').children)el.classList.toggle('active',el===b);render()};$('sockets').append(b)}}render();$('sheet').showModal();scheduleMarkers()}
$('blocks').onclick=()=>open('all');$('context').onclick=()=>open('context');$('searchOpen').onclick=()=>{open('all');$('search').focus()};$('closeSheet').onclick=()=>$('sheet').close();$('search').oninput=render;
new ResizeObserver(()=>Blockly.svgResize(ws)).observe($('workspace'));

function generate(){const lang=$('lang').value;const wrong=ws.getAllBlocks(false).find(b=>lang==='python'?b.type.startsWith('js_')||jsCore.specs.some(d=>d.type===b.type&&b.type.startsWith('hbp_')):b.type.startsWith('hs_')||pyCore.specs.some(d=>d.type===b.type&&b.type.startsWith('hbp_')));if(wrong)throw Error('Блок '+wrong.type+' относится к другому языку');const names=new Map();if(lang==='python'){pythonGenerator.init(ws);for(const v of ws.getVariableMap().getAllVariables())names.set(v.getId(),pythonGenerator.getVariableName(v.getId()));}let code=(lang==='python'?pythonGenerator:javascriptGenerator).workspaceToCode(ws);if(lang==='python'){const blocks=ws.getAllBlocks(false);if(!blocks.some(b=>/^(hs_raw|hs_expr)$/.test(b.type))){for(const v of ws.getVariableMap().getAllVariables()){const refs=blocks.filter(b=>(b.getVarModels?.()||[]).some(m=>m.getId()===v.getId())||b.getFieldValue('VAR')===v.getId());if(!refs.length||!refs.every(b=>/^(controls_for|controls_forEach|hs_foreach)$/.test(b.type)&&globalThis.HSContextRules.scopeOf(b)))continue;const name=names.get(v.getId())||v.name;if(/^[A-Za-z_][A-Za-z0-9_]*$/.test(name))code=code.replace(new RegExp('^'+name+' = None\\n','m'),'');}}}return lang==='javascript'?code.replace(/^var ([\w$, ]+);$/m,'let $1;'):code}
let runner=null,runTimer=null,waiting=false;
function armTimer(){clearTimeout(runTimer);runTimer=setTimeout(()=>stop('Остановлено: лимит выполнения 30 секунд'),30000)}
function log(t){$('terminal').textContent+=String(t)+'\n';$('terminal').scrollTop=$('terminal').scrollHeight}
function stop(message){if(runner)runner.terminate();runner=null;waiting=false;clearTimeout(runTimer);$('stdinRow').hidden=true;$('stopRun').hidden=true;if(message)log(message)}
function dependenciesForProject(code){
 const entries=JSON.parse(localStorage.getItem('hbp:python')||'[]');
 const imports=new Set(code.split('\n').map(line=>/^(?:import ([\w.]+)$|from ([\w.]+) import )/.exec(line.trim())?.slice(1).find(Boolean)));
 return entries.map(e=>e.pack).filter(p=>p.library&&imports.has(p.library)).map(({library,distribution})=>({library,distribution}));
}
function installDependency(pack){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./runner.js',import.meta.url),{type:'module'});
  const finish=error=>{clearTimeout(timer);worker.terminate();error?reject(Error(error)):resolve()};
  const timer=setTimeout(()=>finish('Истекло время установки '+pack.library),120000);
  worker.onerror=e=>finish(e.message||'Ошибка загрузки Python');
  worker.onmessage=({data})=>{if(data.kind==='done')finish();else if(data.kind==='error')finish(data.text)};
  worker.postMessage({lang:'python',installOnly:true,dependencies:[{library:pack.library,distribution:pack.distribution}]});
 });
}
function run(){stop();$('terminal').textContent='';$('copy').textContent=HSLocale.t('Копировать');if($('preview').open)$('preview').close();if(!$('console').open)$('console').showModal();let code;try{code=generate()}catch(e){log('Ошибка генерации: '+e.message);return}log('Запуск '+$('lang').value+'…');$('stopRun').hidden=false;runner=new Worker(new URL('./runner.js',import.meta.url),{type:'module'});runner.onmessage=e=>{const m=e.data;if(m.kind==='ready'){armTimer()}else if(m.kind==='input'){clearTimeout(runTimer);waiting=true;log(m.text);$('stdinRow').hidden=false;$('stdin').focus()}else if(m.kind==='done'){stop('Программа завершена')}else if(m.kind==='error'){log('Ошибка: '+m.text);stop()}else log(m.text)};runner.onerror=e=>stop('Ошибка среды: '+e.message);const lang=$('lang').value,dependencies=lang==='python'?dependenciesForProject(code):[];runner.postMessage({lang,code,dependencies});if(dependencies.length)runTimer=setTimeout(()=>stop('Истекло время установки Python-пакета'),120000);else armTimer()}
$('run').onclick=run;$('runCode').onclick=run;$('stopRun').onclick=()=>stop('Остановлено');$('closeConsole').onclick=()=>{stop();$('console').close()};$('console').addEventListener('cancel',()=>stop());$('sendInput').onclick=()=>{if(!runner||!waiting)return;const value=$('stdin').value;const bytes=new TextEncoder().encode(value);if(bytes.length>65536){log('Слишком длинный ввод');return}runner.postMessage({input:value});waiting=false;log('> '+value);$('stdin').value='';$('stdinRow').hidden=true;armTimer()};$('stdin').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('sendInput').click()}});

function download(name,data){const url=URL.createObjectURL(new Blob([data]));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('exportProject').onclick=()=>{const lang=$('lang').value;download('project'+(lang==='javascript'?'-js':'')+'.hybrid.json',JSON.stringify({version:lang==='javascript'?3:2,...(lang==='javascript'?{language:lang}:{}),workspace:Blockly.serialization.workspaces.save(ws)},null,2))};
$('exportCode').onclick=()=>{try{download($('lang').value==='python'?'main.py':'main.js',generate())}catch(e){alert(e.message)}};
$('importProject').onclick=()=>$('projectFile').click();$('projectFile').onchange=async()=>{const f=$('projectFile').files[0];if(!f)return;const backup=Blockly.serialization.workspaces.save(ws);const oldLang=$('lang').value;try{const d=JSON.parse(await f.text());const lang=d.format==='hybrid-mobile'?d.lang:d.language||(d.version===2?'python':null);if(!d.workspace||!['python','javascript'].includes(lang))throw Error('Неподдерживаемый формат проекта');if(!confirm('Заменить текущий проект?'))return;const probe=new Blockly.Workspace();try{Blockly.serialization.workspaces.load(d.workspace,probe)}finally{probe.dispose()}Blockly.serialization.workspaces.load(d.workspace,ws);$('lang').value=lang;localStorage.setItem('hs-lang',lang);localStorage.setItem('hs-mobile',JSON.stringify(Blockly.serialization.workspaces.save(ws)));ws.clearUndo();$('projectSheet').close()}catch(e){Blockly.serialization.workspaces.load(backup,ws);$('lang').value=oldLang;alert('Импорт: '+e.message)}finally{$('projectFile').value=''}};

$('hbpImport').onclick=()=>$('hbpFile').click();
$('hbpFile').onchange=async()=>{const button=$('hbpImport'),old=button.textContent;try{const file=$('hbpFile').files[0];if(!file)return;const data=JSON.parse(await file.text()),pack=globalThis.HBP.validate(data.pack||data),locale=data.locale||{};globalThis.HBP.validateLocale(pack,locale);if(pack.language==='javascript'&&pack.library)throw Error('Node.js модули недоступны в мобильной среде');const k='hbp:'+pack.language,entries=JSON.parse(localStorage.getItem(k)||'[]');if(entries.some(e=>e.pack.id===pack.id))throw Error('Пакет уже установлен');if(pack.language==='python'&&pack.library){
 button.disabled=true;button.textContent='Установка '+(pack.distribution||pack.library)+'…';
 try{await installDependency(pack)}catch(e){throw Error('Не удалось установить '+(pack.distribution||pack.library)+': '+e.message)}
 }const [g,o,c]=pack.language==='python'?[pythonGenerator,PyOrder,pyCore]:[javascriptGenerator,JsOrder,jsCore];globalThis.HBP.register(pack,Blockly,g,o,c.specs,locale);entries.push({pack,locale});localStorage.setItem(k,JSON.stringify(entries));refreshPackTranslations();alert('Пакет установлен: '+pack.id)}catch(e){alert(e.message)}finally{button.disabled=false;button.textContent=old;$('hbpFile').value=''}};
$('hbpTemplate').onclick=()=>download('template.hbp.json',JSON.stringify(globalThis.HBP.template($('lang').value),null,2));

function installedPacks(){return JSON.parse(localStorage.getItem('hbp:'+$('lang').value)||'[]')}
function refreshPackTranslations(){
 const select=$('packLocaleTarget'),previous=select.value;
 const entries=installedPacks();
 select.replaceChildren(...entries.map(e=>new Option(e.locale?._meta?.name||e.pack.id,e.pack.id)));
 if(entries.some(e=>e.pack.id===previous))select.value=previous;
 $('packLocaleControls').hidden=!entries.length;
}
$('project').addEventListener('click',refreshPackTranslations);
$('packLocaleExport').onclick=()=>{
 const entry=installedPacks().find(e=>e.pack.id===$('packLocaleTarget').value);
 if(entry)download(entry.pack.id+'.translation.json',JSON.stringify(HBP.translationTemplate(entry.pack,entry.locale),null,2));
};
$('packLocaleImport').onclick=()=>$('packLocaleFile').click();
$('packLocaleFile').onchange=async e=>{
 try{
  const file=e.target.files[0];if(!file)return;
  const entries=installedPacks(),entry=entries.find(e=>e.pack.id===$('packLocaleTarget').value);
  if(!entry)return;
  entry.locale=HBP.validateLocale(entry.pack,JSON.parse(await file.text()));
  localStorage.setItem('hbp:'+$('lang').value,JSON.stringify(entries));
  location.reload();
 }catch(error){alert(error.message)}finally{e.target.value=''}
};

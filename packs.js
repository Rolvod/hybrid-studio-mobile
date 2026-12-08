/* Declarative Hybrid Block Packs v1. No executable extension scripts. */
(function(root){
const ident=/^[A-Za-z_][A-Za-z0-9_]*$/, dotted=/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/;
const types={number:'Number',integer:'Number',string:'String',boolean:'Boolean',array:'Array',any:null,void:null};
function validate(p){
 if(!p||p.format!=='hybrid-block-pack'||![1,2].includes(p.version)||!dotted.test(p.id||'')||!['python','javascript'].includes(p.language)||!Array.isArray(p.blocks)||!p.blocks.length||p.blocks.length>500)throw Error('Invalid HBP v1');
 if(p.library&&!dotted.test(p.library))throw Error('Invalid library');
 if(p.language==='javascript'&&p.library&&!ident.test(p.library))throw Error('JS library must be a simple identifier');
 const seen=new Set();
 for(const b of p.blocks){if(!ident.test(b.id||'')||seen.has(b.id)||!dotted.test(b.function||'')||!Array.isArray(b.parameters)||b.parameters.length>20||!Object.hasOwn(types,b.returns))throw Error('Invalid block: '+b.id);seen.add(b.id);
 const names=new Set();for(const a of b.parameters){if(!ident.test(a.name||'')||names.has(a.name)||!Object.hasOwn(types,a.type)||a.type==='void')throw Error('Invalid parameter');names.add(a.name);}
 if(b.kind!==undefined&&!['function','constructor','method','property'].includes(b.kind))throw Error('Invalid kind');
 if(b.receiverType!==undefined&&!dotted.test(b.receiverType))throw Error('Invalid receiver type');
 if(b.resultType!==undefined&&(!dotted.test(b.resultType)||b.returns==='void'))throw Error('Invalid result type');
 if(['method','property'].includes(b.kind)&&(!b.receiverType||!ident.test(b.function)||b.kind==='property'&&(b.parameters.length||b.returns==='void')))throw Error('Invalid member');
 if(p.library&&!['method','property'].includes(b.kind)&&!b.function.startsWith(p.library+'.'))throw Error('Function must belong to library');
 }
 if(p.startWith!==undefined&&(!Array.isArray(p.startWith)||p.startWith.some(id=>!seen.has(id))||new Set(p.startWith).size!==p.startWith.length))throw Error('startWith должен содержать уникальные ID блоков из этого пакета');
 return p;
}
const key=p=>'hbp_'+p.id.replace(/\./g,'_d_')+'_';
function translationTemplate(p,locale={}){
 const out={_meta:{name:locale._meta?.name||p.id,description:locale._meta?.description||''}};
 for(const b of p.blocks){const t=locale[b.id]||{};out[b.id]={name:t.name||b.function,description:t.description||b.function,parameters:Object.fromEntries(b.parameters.map(a=>[a.name,t.parameters?.[a.name]||a.name])),example:t.example||b.example||'',output:t.output||b.output||'',keywords:Array.isArray(t.keywords)?t.keywords:[b.function]};}
 return out;
}
function validateLocale(p,l){
 if(!l||typeof l!=='object'||Array.isArray(l))throw Error('Неверный формат перевода');
 for(const [id,t] of Object.entries(l)){if(!t||typeof t!=='object'||Array.isArray(t))throw Error('Неверный перевод: '+id);
 if(id!=='_meta'&&!p.blocks.some(b=>b.id===id))throw Error('Неизвестный ID блока: '+id);
 for(const k of ['name','description','example','output'])if(t[k]!==undefined&&typeof t[k]!=='string')throw Error('Ожидается текст: '+id+'.'+k);
 if(t.keywords!==undefined&&(!Array.isArray(t.keywords)||t.keywords.some(k=>typeof k!=='string')))throw Error('Неверные ключевые слова: '+id);
 if(t.parameters!==undefined){if(!t.parameters||typeof t.parameters!=='object'||Array.isArray(t.parameters))throw Error('Неверные параметры: '+id);const b=p.blocks.find(b=>b.id===id);for(const [k,v] of Object.entries(t.parameters))if(!b?.parameters.some(a=>a.name===k)||typeof v!=='string')throw Error('Неверный параметр: '+id+'.'+k);}
 }return l;
}
// Explicit IDs are the author's recommended path. Existing packs use API names
// and object relationships, independent of translated labels and generated IDs.
const beginnerPaths={
 requests:['requests.get','Response.status_code','Response.text','Response.json','Response.raise_for_status','requests.post'],
 bs4:['bs4.BeautifulSoup','BeautifulSoup.find','BeautifulSoup.select_one','Tag.get_text','BeautifulSoup.find_all','BeautifulSoup.select'],
 flask:['flask.Flask','Flask.route','Flask.get','flask.jsonify','Flask.run'],
 pygame:['pygame.init','pygame.display.set_mode','pygame.event.get','pygame.display.flip','pygame.quit'],
 numpy:['numpy.array','numpy.arange','numpy.zeros','numpy.mean'],
 random:['random.randint','random.choice','random.shuffle']
};
// Optional pack-level example: "startWith": ["get_page", "read_text"].
function catalogOrder(pack){
 const first=new Map((pack.startWith||[]).map((id,index)=>[id,index]));
 const receivers=new Set(pack.blocks.map(b=>b.receiverType).filter(Boolean));
 function rank(b){
  if(first.has(b.id))return [0,first.get(b.id)];
  const library=(pack.library||b.function).split('.')[0];
  const name=b.receiverType?b.receiverType.split('.').pop()+'.'+b.function:b.function;
  const known=pack.language==='python'&&Object.hasOwn(beginnerPaths,library)?beginnerPaths[library].indexOf(name):-1;
  if(known>=0)return [1,known];
  if(b.kind==='constructor'||(b.resultType&&receivers.has(b.resultType)&&!b.receiverType))return [2,b.parameters.length];
  if(!b.receiverType)return [3,b.parameters.length];
  return [4,b.parameters.length];
 }
 return pack.blocks.map((block,index)=>({block,index,rank:rank(block)}))
  .sort((a,b)=>a.rank[0]-b.rank[0]||a.rank[1]-b.rank[1]||a.index-b.index)
  .map(item=>item.block);
}

function register(p,B,G,O,specs,locale={},original=false){
 validate(p);for(const b of p.blocks){const type=key(p)+b.id;if(B.Blocks[type])throw Error('Duplicate block '+type);}
 const ordered=catalogOrder(p);
 for(const b of ordered){const type=key(p)+b.id,t=Object.hasOwn(locale,b.id)&&locale[b.id]?locale[b.id]:{},label=String((!original&&t.name)||b.function).replace(/%/g,'%%'),params=b.parameters;
 globalThis.HSBlockHelp?.register(type,b,original?{}:t);
 const member=['method','property'].includes(b.kind),offset=member?1:0;
 const message=(member?'Объект %1 · ':'')+label+params.map((a,i)=>' '+String((!original&&t.parameters?.[a.name])||a.name).replace(/%/g,'%%')+' %'+(i+1+offset)).join('');
 if(globalThis.HBSemantic){HBSemantic.metadata[type]=Object.fromEntries(params.map((a,i)=>['ARG'+i,{name:a.name,type:a.type}]));if(member)HBSemantic.metadata[type].OBJ={name:'объект '+b.receiverType,type:'class:'+b.receiverType};HBSemantic.results[type]=b.resultType?'class:'+b.resultType:b.returns;HBSemantic.members[type]=member?{receiver:b.receiverType,name:b.function,label:(!original&&t.name)||b.function}:null;}
 B.defineBlocksWithJsonArray([{type,message0:message,args0:[...(member?[{type:'input_value',name:'OBJ'}]:[]),...params.map((a,i)=>({type:'input_value',name:'ARG'+i,check:types[a.type]}))],colour:195,inputsInline:false,tooltip:String((!original&&t.description)||b.function),...(b.returns==='void'?{previousStatement:null,nextStatement:null}:{output:types[b.returns]})}]);
 G.forBlock[type]=(block,g)=>{if(p.library){const lib=p.library;if(p.language==='python')g.definitions_['hbp_import_'+lib]='import '+lib;else g.definitions_['hbp_import_'+lib]='const '+lib+' = require('+JSON.stringify(lib)+');';}
 const args=params.map((a,i)=>g.valueToCode(block,'ARG'+i,O.NONE)||(p.language==='python'?'None':'undefined'));const receiver=member?g.valueToCode(block,'OBJ',O.NONE):'';if(member&&!receiver)throw Error('Подключите объект для '+b.function);const base=member?'('+receiver+').'+b.function:b.function;const call=b.kind==='property'?base:(b.kind==='constructor'&&p.language==='javascript'?'new ':'')+base+'('+args.join(', ')+')';return b.returns==='void'?call+(p.language==='javascript'?';':'')+'\n':[call,O.ATOMIC];};
 specs.push({type,packId:p.id,packName:(!original&&locale._meta?.name)||p.id,cat:'Расширения',label:message,keywords:[b.function,t.name,t.description,...params.map(a=>a.name),...Object.values(t.parameters||{}),...(Array.isArray(t.keywords)?t.keywords:[])].join(' '),example:b.function});
 }return ordered.map(b=>({kind:'block',type:key(p)+b.id}));
}
function read(lang){try{const a=JSON.parse(localStorage.getItem('hbp:'+lang)||'[]');return Array.isArray(a)?a:[]}catch{return []}}
function boot(lang,B,G,O,specs){globalThis.HSBlockHelp?.setGenerator(lang,G);const groups=[],original=localStorage.getItem('hbp:original:'+lang)==='1';for(const entry of read(lang)){try{if(entry.pack.language!==lang)continue;groups.push({kind:'category',name:(!original&&entry.locale?._meta?.name)||entry.pack.id,colour:195,contents:register(entry.pack,B,G,O,specs,entry.locale||{},original)})}catch(e){console.error('HBP',e)}}return groups;}
function template(lang){
 const t=value=>root.HSLocale?.t(value)??value;
 const py=lang==='python', library=py?'math':'Math';
 const blocks=py?[
 {id:'sqrt',function:'math.sqrt',parameters:[{name:'x',type:'number'}],returns:'number'},
 {id:'pow',function:'math.pow',parameters:[{name:'a',type:'number'},{name:'b',type:'number'}],returns:'number'},
 {id:'today',function:'math.isfinite',parameters:[{name:'x',type:'number'}],returns:'boolean'}
 ]:[
 {id:'sqrt',function:'Math.sqrt',parameters:[{name:'x',type:'number'}],returns:'number'},
 {id:'pow',function:'Math.pow',parameters:[{name:'a',type:'number'},{name:'b',type:'number'}],returns:'number'},
 {id:'random',function:'Math.random',parameters:[],returns:'number'}
 ];
 if(py)blocks[2].id='isfinite';
 const pack={format:'hybrid-block-pack',version:2,id:py?'python.math.example':'javascript.math.example',language:lang,library:py?library:'',blocks,
 _guide:{purpose:'Generate a valid HBP v1 JSON for the requested library using real documented API names. Remove this optional guide in the final pack.',types:['number','integer','string','boolean','array','any','void'],rules:['Use unique ASCII identifier block IDs and parameter names. Pack ID and function names may be dotted identifiers.','One pack per language and library. For Python library is the import path; for JavaScript it is a simple CommonJS module identifier or empty for globals.','Functions must start with library plus a dot when library is set.','Positional calls only. HBP v2 supports kind constructor, method, property; methods/properties use simple function name and receiverType (qualified class name), constructors use qualified function name, resultType identifies returned class. No executable templates.','Use void only for statement results, never parameters. Empty parameters array means no arguments.','Do not invent API functions. Missing inputs generate None or undefined. Libraries must already be installed in the runtime.','Return a separate localization JSON keyed by block ID. Do not translate function or parameter identifiers.'],localizationExample:{sqrt:{name:t('Квадратный корень'),description:t('Возвращает квадратный корень числа'),parameters:{x:t('число')},keywords:[t('корень'),'sqrt']}}}};
 const language=root.HSLocale?.language;
 if(language==='en'||language==='kk'){
  pack._guide.translationInstructions=language==='kk'
   ? 'Аударма JSON файлында name, description, parameters және keywords мәндерін таңдаған тілде жазыңыз. Блок ID, функция атауы және параметр кілттері өзгермеуі керек.'
   : 'Write name, description, parameter labels and keywords in the chosen translation language. Keep block IDs, function identifiers and parameter keys unchanged.';
 }
 return pack;
}

function manager(lang){
 const button=document.createElement('button');button.textContent=root.HSLocale?.t('Расширения')??'Расширения';document.querySelector('header').append(button);
 button.onclick=()=>{
 if(document.getElementById('hbpManager'))return;
 const panel=document.createElement('section');panel.id='hbpManager';panel.className='smartPanel hbpManager';
 const el=(tag,text,parent=panel)=>{const n=document.createElement(tag);if(text)n.textContent=text;parent.append(n);return n};
 const btn=(text,fn,parent=panel)=>{const n=el('button',root.HSLocale?.t(text)??text,parent);n.onclick=fn;return n};
 const field=(label,value='',parent=panel)=>{el('label',label,parent);const n=el('input','',parent);n.value=value;return n};
 const select=(label,values,parent)=>{el('label',label,parent);const n=el('select','',parent);for(const v of values){const o=el('option',v,n);o.value=v}return n};
 const area=(label,rows)=>{el('label',label);const n=el('textarea');n.rows=rows;return n};
 const download=(name,data)=>{const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
 const entries=read(lang);el('h2','Hybrid Block Packs · '+lang);btn('Закрыть',()=>panel.remove());
 const original=localStorage.getItem('hbp:original:'+lang)==='1';btn(original?'Показать переводы':'Показать оригинальные названия',()=>{localStorage.setItem('hbp:original:'+lang,original?'0':'1');location.reload()});el('small','Переключение меняет только отображение. Поиск учитывает оба варианта.');const status=el('p');const fail=e=>{status.textContent=e.message||String(e)};
 const list=el('div');el('h3','Установленные пакеты',list);
 btn('Скачать шаблон JSON для ИИ',()=>download('hybrid-'+lang+'.template.json',template(lang)));btn('Скачать шаблон перевода',()=>download('hybrid-'+lang+'.ru.json',template(lang)._guide.localizationExample));el('small','Шаблон содержит рабочие примеры, допустимые типы и правила генерации.');
 const input=area('JSON пакета',10),loc=area('Отдельный JSON перевода',5);
 function load(entry){input.value=JSON.stringify(entry.pack,null,2);loc.value=JSON.stringify(entry.locale||{},null,2)}
 function active(pack){const prefix=key(pack);const saved=localStorage.getItem(lang==='python'?'hybrid-v2':'hybrid-js-v1')||'';return saved.includes('"type":"'+prefix)}
 function persist(next){localStorage.setItem('hbp:'+lang,JSON.stringify(next));location.reload()}
 for(const entry of entries){const row=el('div','',list);row.className='hbpRow';el('strong',(entry.locale?._meta?.name||entry.pack.id)+' · '+entry.pack.id,row);btn('Редактировать',()=>load(entry),row);btn('JSON',()=>download(entry.pack.id+'.hbp.json',entry.pack),row);btn('Перевод',()=>download(entry.pack.id+'.translation.json',entry.locale||{}),row);btn('Шаблон всех блоков',()=>download(entry.pack.id+'.translation.json',translationTemplate(entry.pack,entry.locale)),row);btn('Удалить',async()=>{try{if(active(entry.pack))throw Error('Сначала уберите блоки пакета из текущего проекта и сохраните резервную копию.');if(await studio.confirm('Удалить '+entry.pack.id+'? Другие проекты могут требовать этот пакет.'))persist(entries.filter(x=>x!==entry))}catch(e){fail(e)}},row)}
 if(!entries.length)el('p','Нет расширений',list);
 function file(label,target){el('label',label);const f=el('input');f.type='file';f.accept='.json';f.onchange=async()=>{try{if(f.files[0])target.value=await f.files[0].text()}catch(e){fail(e)}}}
 file('Загрузить пакет',input);file('Загрузить перевод',loc);
 function parsed(){const pack=validate(JSON.parse(input.value));if(pack.language!==lang)throw Error('Неверный язык');const locale=loc.value.trim()?JSON.parse(loc.value):{};if(!locale||typeof locale!=='object'||Array.isArray(locale)||Object.values(locale).some(v=>!v||typeof v!=='object'||Array.isArray(v)))throw Error('Неверный формат перевода');return {pack,locale:validateLocale(pack,locale)}}
 btn('Шаблон перевода текущего пакета',()=>{try{const e=parsed();download(e.pack.id+'.translation.json',translationTemplate(e.pack,e.locale))}catch(e){fail(e)}});el('small','Для ИИ: переведите только значения name, description, parameters и keywords. Не меняйте ключи JSON. _meta задаёт название и описание категории.');btn('Сохранить только перевод',()=>{try{const p=validate(JSON.parse(input.value)),old=entries.find(x=>x.pack.id===p.id);if(!old)throw Error('Сначала установите пакет');const locale=validateLocale(old.pack,JSON.parse(loc.value||'{}'));persist(entries.map(x=>x===old?{pack:old.pack,locale}:x))}catch(e){fail(e)}});btn('Проверить',()=>{try{parsed();status.textContent='JSON корректен'}catch(e){fail(e)}});
 btn('Экспорт JSON',()=>{try{const e=parsed();download(e.pack.id+'.hbp.json',e.pack);download(e.pack.id+'.translation.json',e.locale)}catch(e){fail(e)}});
 btn('Установить / обновить',async()=>{try{const e=parsed(),old=entries.find(x=>x.pack.id===e.pack.id);if(entries.some(x=>x!==old&&key(x.pack)===key(e.pack)))throw Error('Конфликт ID');if(old&&active(old.pack)&&JSON.stringify(old.pack)!==JSON.stringify(e.pack))throw Error('Сначала уберите блоки пакета из текущего проекта. Перевод можно обновлять отдельно.');if(old&&!await studio.confirm('Обновить '+e.pack.id+'?'))return;persist([...entries.filter(x=>x!==old),e])}catch(e){fail(e)}});
 const auto=el('details');el('summary','Автоматический импорт библиотеки',auto);const moduleName=field('Имя библиотеки',lang==='python'?'statistics':'example',auto);el('small',lang==='python'?'Чтение исходников Python без импорта модуля.':'Выберите локальный файл деклараций .d.ts. Поддерживаются простые экспортируемые функции.',auto);
 const scan=btn('Найти функции',async()=>{scan.disabled=true;try{const requested=moduleName.value.trim(),data=await studio.discover(lang,requested);if(!data)return;const lib=data.module||requested;if(!data.blocks.length)throw Error('Поддерживаемые функции не найдены. Используйте шаблон или конструктор.');const pack=validate({format:'hybrid-block-pack',version:1,id:lang+'.'+lib+'.auto',language:lang,library:lib,blocks:data.blocks});load({pack,locale:data.locale});status.textContent='Найдено: '+data.blocks.length+'. Пропущено: '+data.skipped.length+'. Проверьте JSON перед установкой. Варианты _full включают необязательные позиционные аргументы. Именованные и вариативные аргументы пока не добавляются. '+data.skipped.slice(0,8).join('; ')+''}catch(e){fail(e)}finally{scan.disabled=false}},auto);
 const builder=el('details');el('summary','Конструктор блоков',builder);const pid=field('ID пакета','custom.demo',builder),lib=field('Библиотека (необязательно)','',builder),rows=el('div','',builder);
 function addRow(){const row=el('fieldset','',rows);const id=field('ID блока','',row),fn=field('Имя функции','',row),ret=select('Результат',Object.keys(types),row),params=field('Параметры: имя:тип через запятую','',row),name=field('Название блока','',row),desc=field('Описание / подсказка','',row);params.placeholder='a:number, b:number';const hint=document.createElement('small');hint.textContent='Например: a:number, b:number';hint.style.color='#aab8cc';params.after(hint);ret.value='any';btn('Убрать блок',()=>row.remove(),row);row.read=()=>({block:{id:id.value.trim(),function:fn.value.trim(),returns:ret.value,parameters:params.value.trim()?params.value.split(',').map(x=>{const [name,type='any']=x.trim().split(':');return {name:name.trim(),type:type.trim()}}):[]},translation:{name:name.value,description:desc.value}})}
 btn('Добавить блок',addRow,builder);addRow();
 btn('Создать JSON',()=>{try{const data=Array.from(rows.children).map(x=>x.read());const pack=validate({format:'hybrid-block-pack',version:1,id:pid.value.trim(),language:lang,library:lib.value.trim(),blocks:data.map(x=>x.block)});load({pack,locale:Object.fromEntries(data.map(x=>[x.block.id,x.translation]))});status.textContent='JSON создан. Проверьте и установите пакет.'}catch(e){fail(e)}},builder);
 document.body.append(panel);
 };
}
const api={validate,register,boot,manager,template,translationTemplate,validateLocale};if(typeof module!=='undefined')module.exports=api;else root.HBP=api;
})(globalThis);

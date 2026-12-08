// All examples are display-only, including text supplied by an extension.
(function(root){
const tr=value=>root.HSLocale?.t(value)??value;
const packs=new Map(), generators=new Map();
const types={string:'текст',number:'число',integer:'целое число',boolean:'истина или ложь',array:'список',any:'произвольное значение',void:'выполняет действие',String:'текст',Number:'число',Boolean:'истина или ложь',Array:'список'};
const libraryLessons={
 'Tag.get_text':{description:'Собирает текст внутри найденного HTML-тега. Параметр strip=True убирает пробелы по краям текстовых фрагментов.',returns:'Строка с текстом.'},

 'Response.text':{description:'Берёт тело HTTP-ответа в виде строки. Эту строку можно передать в парсер HTML.',returns:'Текст страницы.'},
 'BeautifulSoup.select_one':{description:'Ищет первый элемент по CSS-селектору. Например, h1 означает первый заголовок h1.',returns:'Найденный тег или None, если совпадений нет.'},

 'requests.get':{description:'Запрашивает страницу по адресу. Сохрани ответ в переменную, чтобы посмотреть статус или прочитать HTML.',returns:'Response — объект ответа. Поле .text содержит текст страницы.'},
 'bs4.BeautifulSoup':{description:'Разбирает строку HTML в дерево, по которому можно искать элементы.',returns:'BeautifulSoup — разобранный документ.'},
 'flask.Flask':{description:'Создаёт приложение Flask. Затем к нему можно привязать адрес и функцию, которая отвечает посетителю.',returns:'Flask — объект приложения.'},
};
function builtin(type,lang){
 if(/_scope_def$|^lua_def$/.test(type))return {description:'Описывает функцию, которую можно вызвать по имени.'};
 if(/_scope_return$|^lua_return$/.test(type))return {description:'Возвращает значение в место вызова функции.'};
 if(/_scope_each$|^lua_each$|^controls_forEach$/.test(type))return {description:'Выполняет команды внутри цикла для каждого элемента коллекции.'};
 if(['controls_repeat_ext','lua_repeat'].includes(type))return {description:'Повторяет всё, что ты поставишь внутрь блока, указанное число раз. После последнего повтора программа переходит к следующему блоку.'};
 if(['hs_print','text_print','lua_print','js_print'].includes(type))return {description:'Показывает переданное значение в терминале.'};
 if(['controls_if','lua_if'].includes(type))return {description:'Проверяет условие. Когда оно истинно, выполняет блоки внутри ветки «если».'};
 if(['controls_whileUntil','lua_while'].includes(type))return {description:'Перед каждым повтором проверяет условие. В режиме «пока» цикл продолжается, пока условие истинно.'};
 if(type==='math_arithmetic')return {description:'Вычисляет результат выбранной операции над двумя числами.'};
 if(type==='variables_set'||type==='variables_get')return {description:type==='variables_set'?'Записывает значение под именем. Позже его можно получить по этому имени.':'Читает текущее значение переменной.'};
}
function section(parent,title,value){
 if(typeof value!=='string'||!value.trim())return;
 const h=document.createElement('h3'),v=document.createElement('pre');h.textContent=tr(title);v.textContent=value;parent.append(h,v);
}
function blockPreview(B,dialog,node,lang,close){
 const title=document.createElement('h3'),scroll=document.createElement('div'),host=document.createElement('div');
 title.textContent=tr('Блоки');scroll.className='hsHelpScroll';host.className='hsHelpCanvas';
 const pair=document.createElement('div'),blocks=document.createElement('section'),source=document.createElement('section');
 pair.className='hsHelpPair';blocks.append(title,scroll);scroll.append(host);pair.append(blocks,source);close.after(pair);
 const code=document.createElement('pre'),heading=document.createElement('h3');
 heading.textContent=({python:'Python',javascript:'JavaScript',lua:'Lua'})[lang];source.append(heading,code);
 const tabs=document.createElement('div');tabs.className='hsHelpTabs';pair.before(tabs);
 for(const [view,label] of [['blocks','Блоки'],['code',heading.textContent]]){
  const button=document.createElement('button');button.type='button';button.textContent=tr(label);
  button.setAttribute('aria-pressed',String(view==='blocks'));button.onclick=()=>{
   pair.dataset.view=view;for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab===button));
  };tabs.append(button);
 }
 pair.dataset.view='blocks';
 let output;
 let w;
 try{
  w=B.inject(host,{readOnly:true,renderer:'zelos',sounds:false,scrollbars:false,zoom:{startScale:.8}});
  const lua=lang==='lua',prefix=lang==='javascript'?'js_':'hs_';
  const printer=lua?'lua_print':B.Blocks[prefix+'print']?prefix+'print':'text_print';
  const make=(type,fields={})=>{
   const b=w.newBlock(type);
   for(const [key,value] of Object.entries(fields))if(b.getField(key)&&key!=='VAR')b.setFieldValue(value,key);
   b.initSvg();b.render();return b;
  };
  function plug(parent,slot,child){
   const dest=parent.getInput(slot)?.connection,src=child.outputConnection||child.previousConnection;
   if(dest&&src&&!dest.isConnected()&&w.connectionChecker.canConnect(dest,src,false)){dest.connect(src);return true}
   child.dispose(false);return false;
  }
  const num=n=>make('math_number',{NUM:n}),str=s=>make('text',{TEXT:s});
  const print=value=>{const b=make(printer);plug(b,printer==='text_print'?'TEXT':'X',value);return b};
  const variable=name=>{
   const model=w.getVariableMap().getVariable(name)||w.getVariableMap().createVariable(name);
   const b=make('variables_get');b.setFieldValue(model.getId(),'VAR');return b;
  };
  const b=make(node.type,node.fields),pack=packs.get(node.type)?.block;
  const textInput=(i)=>{
   const param=pack?.parameters?.[Number(i.name.replace('ARG',''))];
   if(pack?.function==='requests.get' && i.name==='ARG0')return str('https://example.org');
   if(pack?.function==='bs4.BeautifulSoup' && i.name==='ARG0')return str('<h1>Привет</h1>');
   if(pack?.function==='bs4.BeautifulSoup' && i.name==='ARG1')return str('html.parser');
   if(pack?.function==='flask.Flask' && i.name==='ARG0')return str('demo');
   if(pack?.function==='select_one' && i.name==='ARG0')return str('h1');
   if(i.name==='OBJ')return variable(({Response:'response',BeautifulSoup:'page',Tag:'title'})[pack?.receiverType?.split('.').pop()]||'object');
   const kind=i.connection.getCheck()?.[0]||param?.type;
   if(['Boolean','boolean'].includes(kind))return make('logic_boolean');
   if(['Array','array'].includes(kind))return make('lists_create_with');
   if(['Number','number','integer'].includes(kind)||['A','B','TIMES','N','FROM','TO','BY'].includes(i.name)&&!pack)return num(i.name==='B'?3:2);
   if(!kind||['String','string','any','Any'].includes(kind))return str('Привет');
  };
  const loop=['controls_repeat_ext','lua_repeat'].includes(b.type);
  const each=['hs_scope_each','js_scope_each','lua_each','hs_foreach','controls_forEach'].includes(b.type);
  const ret=b.type.endsWith('_scope_return')||b.type==='lua_return';
  const def=b.type.endsWith('_scope_def')||b.type==='lua_def';
  let top=b;
  function assign(name,value){
   const get=variable(name),set=make('variables_set');
   set.setFieldValue(get.getFieldValue('VAR'),'VAR');get.dispose(false);plug(set,'VALUE',value);return set;
  }
  function link(a,b){a.nextConnection.connect(b.previousConnection);return b}
  const fn=pack?.function,receiver=pack?.receiverType?.split('.').pop();
  const bs4=lang==='python'&&(fn==='bs4.BeautifulSoup'||fn==='get_text'&&receiver==='Tag'||fn==='select_one'&&receiver==='BeautifulSoup');
  if(bs4){
   function exampleCall(name,owner,args,fallback){
    const entry=[...packs].find(([type,{block}])=>B.Blocks[type]&&block.function===name&&(!owner||block.receiverType?.split('.').pop()===owner));
    const call=name===fn?b:entry?make(entry[0]):null;
    if(!call)return make('hs_expr',{CODE:fallback});
    if(owner)plug(call,'OBJ',variable(owner==='Tag'?'title':'page'));
    const parameters=(packs.get(call.type)?.block.parameters)||[];
    parameters.forEach((p,i)=>{
     const value=args[i]??(p.type==='boolean'?false:'');
     plug(call,'ARG'+i,typeof value==='boolean'?make('logic_boolean',{BOOL:value?'TRUE':'FALSE'}):str(value));
    });return call;
   }
   const html='<h1>Привет</h1>';
   const parse=exampleCall('bs4.BeautifulSoup',null,[html,'html.parser'],'bs4.BeautifulSoup("<h1>Привет</h1>", "html.parser")');
   top=assign('page',parse);
   const title=link(top,assign('title',exampleCall('select_one','BeautifulSoup',['h1'],'page.select_one("h1")')));
   const test=link(title,make('controls_if'));plug(test,'IF0',variable('title'));
   plug(test,'DO0',print(exampleCall('get_text','Tag',[],'title.get_text()')));output='Привет';
  }else if(lang==='python'&&(fn==='requests.get'||fn==='text'&&receiver==='Response')){
   const url='https://example.org';
   if(fn==='requests.get'){
    plug(b,'ARG0',str(url));if(b.getInput('ARG1')&&pack.parameters[1]?.name==='timeout')plug(b,'ARG1',num(10));
    top=assign('response',b);link(top,print(make('hs_expr',{CODE:'response.status_code'})));
    output='200 при ответе HTTP 200';
   }else{
    top=assign('response',make('hs_expr',{CODE:'requests.get("https://example.org")'}));
    plug(b,'OBJ',variable('response'));link(top,print(b));output='HTML, полученный от сервера';
   }
  }else if(lang==='python'&&fn==='flask.Flask'){
   plug(b,'ARG0',str('demo'));top=assign('app',b);link(top,print(make('hs_expr',{CODE:'app.name'})));output='demo';
  }else if(loop){
   output='Привет\nПривет\nПривет';
   plug(b,lua?'N':'TIMES',num(3));plug(b,lua?'BODY':'DO',print(str('Привет')));
  }else if(/^(?:hs_scope_call|js_scope_call|lua_call)\d+(?:_stmt)?$/.test(b.type)){
   const args=b.inputList.filter(i=>i.connection),params=args.map((_,i)=>'x'+(i+1));
   top=make(lua?'lua_def':prefix+'scope_def',{NAME:'score',PARAMS:params.join(', ')});
   b.setFieldValue('score','NAME');const statement=b.type.endsWith('_stmt');
   const value=params.length?make(lua?'lua_arg':prefix+'scope_get',{NAME:params[0]}):num(4);
   if(statement)plug(top,'BODY',print(value));
   else{const exit=make(lua?'lua_return':prefix+'scope_return');plug(exit,lua?'X':'VALUE',value);plug(top,'BODY',exit)}
   args.forEach((input,i)=>plug(b,input.name,num(4+i)));link(top,statement?b:print(b));output='4';
  }else if(def||ret){
   output='8';
   const fn=def?b:make(lua?'lua_def':prefix+'scope_def');
   fn.setFieldValue('double','NAME');fn.setFieldValue('x','PARAMS');
   const exit=ret?b:make(lua?'lua_return':prefix+'scope_return');
   const times=make('math_arithmetic',{OP:'MULTIPLY'});
   plug(times,'A',make(lua?'lua_arg':prefix+'scope_get',{NAME:'x'}));plug(times,'B',num(2));
   plug(exit,lua?'X':'VALUE',times);plug(fn,'BODY',exit);
   const call=make(lua?'lua_call1':prefix+'scope_call1',{NAME:'double'});
   plug(call,lua?'A':'A0',num(4));fn.nextConnection.connect(print(call).previousConnection);top=fn;
  }else if(each){
   output='ключ\nщит';
   const list=make('lists_create_with');list.loadExtraState({itemCount:2});
   plug(list,'ADD0',str('ключ'));plug(list,'ADD1',str('щит'));
   plug(b,b.type==='hs_foreach'?'X':lua?'T':'LIST',list);
   const item=b.getField('VAR')?variable(b.getField('VAR').getText()):make(lua?'lua_arg':prefix+'scope_get',{NAME:b.getFieldValue('NAME')});
   plug(b,b.getInput('BODY')?'BODY':'DO',print(item));
  }else if(b.type==='controls_if'||b.type==='lua_if'){
   const cond=make('logic_compare',{OP:'GT'});plug(cond,'A',num(5));plug(cond,'B',num(2));
   plug(b,lua?'COND':'IF0',cond);plug(b,lua?'YES':'DO0',print(str('Да')));output='Да';
  }else if(b.type==='controls_whileUntil'||b.type==='lua_while'){
   const count=()=>variable('n');top=assign('n',num(2));
   const condition=make('logic_compare',{OP:b.getFieldValue('MODE')==='UNTIL'?'LTE':'GT'});
   plug(condition,'A',count());plug(condition,'B',num(0));plug(b,lua?'COND':'BOOL',condition);
   const line=print(count()),minus=make('math_arithmetic',{OP:'MINUS'});
   plug(minus,'A',count());plug(minus,'B',num(1));link(line,assign('n',minus));plug(b,lua?'BODY':'DO',line);link(top,b);output='2\n1';
  }else if(b.type==='variables_set'||b.type==='variables_get'){
   const value=variable('score'),id=value.getFieldValue('VAR');b.setFieldValue(id,'VAR');
   if(b.type==='variables_set'){plug(b,'VALUE',num(5));link(b,print(value))}
   else{value.dispose(false);top=assign('score',num(5));link(top,print(b))}output='5';
  }else if(b.type.endsWith('_oop_constructor')){
   const cls=make(prefix+'oop_class',{NAME:'Player'}),name='name';
   b.setFieldValue(name,'PARAMS');const assign=make(prefix+'oop_self_set',{NAME:name});
   plug(assign,'VALUE',make(prefix+'oop_param',{NAME:name}));plug(b,'BODY',assign);plug(cls,'BODY',b);top=cls;
  }else{
   for(const i of [...b.inputList]){
    if(!i.connection)continue;
    if(i.type===B.inputs.inputTypes.STATEMENT)plug(b,i.name,print(str('Привет')));
    else{const value=textInput(i);if(value)plug(b,i.name,value)}
   }
   if(b.outputConnection){
    if(pack?.resultType||pack?.function==='requests.get'||pack?.function==='bs4.BeautifulSoup'){
     const name=pack.function==='requests.get'?'response':pack.function==='bs4.BeautifulSoup'?'page':'result';
     const set=make('variables_set');
     const model=w.getVariableMap().getVariable(name)||w.getVariableMap().createVariable(name);
     set.setFieldValue(model.getId(),'VAR');plug(set,'VALUE',b);top=set;
    }else{
     const out=make(printer),socket=out.getInput(printer==='text_print'?'TEXT':'X').connection;
     if(w.connectionChecker.canConnect(socket,b.outputConnection,false)){socket.connect(b.outputConnection);top=out}
     else out.dispose(false);
    }
   }
  }
  try{
   const generator=generators.get(lang)||(lang==='lua'?G:null);
   code.textContent=generator.workspaceToCode(w).trim()||'Этот блок сам по себе не создаёт строку кода.';
   if(output)section(source,'Вывод примера',output);
  }catch(error){code.textContent='Для генерации кода требуется контекст проекта.';console.warn(node.type,error)}
  top.render();top.moveBy(8,8);
  B.renderManagement?.finishQueuedRenders?.().then(()=>{if(dialog.open)size()});
  function size(){
   const bounds=top.getHeightWidth(),available=scroll.clientWidth||300;
   const scale=Math.min(.85,Math.max(.62,(available-18)/Math.max(1,bounds.width)));
   w.setScale(scale);host.style.width=Math.max(available,Math.ceil((bounds.width+18)*scale))+'px';
   host.style.height=Math.ceil((bounds.height+20)*scale)+'px';B.svgResize(w);
  }
  size();
  dialog.addEventListener('close',()=>w.dispose(),{once:true});
 }catch(error){w?.dispose();console.warn('Block help preview',node.type,error);scroll.textContent='Не удалось отобразить блок.'}
}
function show(B,node,label,lang){
 const dialog=document.createElement('dialog');dialog.className='hsBlockHelp';
 const heading=document.createElement('h2'),close=document.createElement('button');heading.textContent=label||node.type;close.textContent=tr('Закрыть');close.onclick=()=>dialog.close();
 dialog.setAttribute('aria-label','Справка о блоке');dialog.append(heading,close);
 const meta=packs.get(node.type),lesson=builtin(node.type,lang)||libraryLessons[meta?.block.function]||libraryLessons[(meta?.block.receiverType||'').split('.').pop()+'.'+meta?.block.function]||{};
 const w=new B.Workspace();
 try{
  const b=w.newBlock(node.type);
  for(const [k,v] of Object.entries(node.fields||{}))if(k!=='VAR'&&b.getField(k))b.setFieldValue(v,k);
  const t=meta?.translation||{},p=meta?.block;
  const describe=x=>tr(types[x]||x);
  const tooltip=b.getTooltip();
  section(dialog,'Что делает',[t.description,p?.description,tr(lesson.description),tooltip,label].find(x=>typeof x==='string'&&x.trim()&&x!==p?.function)||p?.function);
  const inputs=p?[...(p.receiverType?['Объект · '+p.receiverType]:[]),...p.parameters.map(a=>(t.parameters?.[a.name]||a.name)+' · '+describe(a.type))]:b.inputList.filter(i=>i.connection).map(i=>i.name+' · '+(i.type===B.inputs.inputTypes.STATEMENT?'действия внутри блока':(i.connection.getCheck()||['значение']).map(describe).join(' / ')));
  section(dialog,'Что подключить',inputs.join('\n'));
  section(dialog,'Что возвращает',lesson.returns||describe(p?.resultType||p?.returns)||(b.outputConnection?(b.outputConnection.getCheck()||['значение для другого блока']).map(describe).join(' / '):tr('Выполняет действие. Следующий блок продолжает программу.')));
 }finally{w.dispose()}
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 document.body.append(dialog);dialog.showModal();blockPreview(B,dialog,node,lang,close);close.focus({preventScroll:true});dialog.scrollTop=0;
}
function row(button,B,node,label,lang){
 const group=document.createElement('div'),info=document.createElement('button');
 group.className='hsHelpRow';info.className='hsHelpButton';info.type='button';info.textContent='?';info.setAttribute('aria-label','Справка: '+label);
 info.onclick=()=>show(B,node,label,lang);group.append(button,info);return group;
}
function workspaceMenu(B,getLanguage){
 B.ContextMenuRegistry.registry.register({
  id:'hsBlockHelp',weight:2,scopeType:B.ContextMenuRegistry.ScopeType.BLOCK,
  displayText:tr('Справка о блоке'),preconditionFn:s=>s.block?'enabled':'hidden',
  callback:s=>show(B,{type:s.block.type},s.block.toString(70),getLanguage())
 });
}
root.HSBlockHelp={setGenerator:(lang,g)=>generators.set(lang,g),row,show,workspaceMenu,register:(type,block,translation)=>packs.set(type,{block,translation})};
})(globalThis);

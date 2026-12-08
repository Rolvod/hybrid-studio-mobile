// All examples are display-only, including text supplied by an extension.
(function(root){
const packs=new Map();
const types={string:'текст',number:'число',integer:'целое число',boolean:'истина или ложь',array:'список',any:'произвольное значение',void:'выполняет действие',String:'текст',Number:'число',Boolean:'истина или ложь',Array:'список'};
const html='from bs4 import BeautifulSoup\nsoup = BeautifulSoup("<h1>Привет</h1>", "html.parser")';
const libraryLessons={
 'Tag.get_text':{description:'Собирает текст внутри найденного HTML-тега. Параметр strip=True убирает пробелы по краям текстовых фрагментов.',returns:'Строка с текстом.',code:html+'\nheading = soup.select_one("h1")\nif heading:\n    print(heading.get_text(strip=True))',output:'Привет'},

 'Response.text':{description:'Берёт тело HTTP-ответа в виде строки. Эту строку можно передать в парсер HTML.',returns:'Текст страницы.',code:'import requests\nr = requests.get("https://example.org", timeout=10)\nprint(r.text[:80])',output:'Первые 80 символов ответа. Текст зависит от страницы.'},
 'BeautifulSoup.select_one':{description:'Ищет первый элемент по CSS-селектору. Например, h1 означает первый заголовок h1.',returns:'Найденный тег или None, если совпадений нет.',code:html+'\nheading = soup.select_one("h1")\nif heading:\n    print(heading.get_text())',output:'Привет'},

 'requests.get':{description:'Запрашивает страницу по адресу. Сохрани ответ в переменную, чтобы посмотреть статус или прочитать HTML.',returns:'Response — объект ответа. Поле .text содержит текст страницы.',code:'import requests\nresponse = requests.get("https://example.org", timeout=10)\nresponse.raise_for_status()\nprint(response.status_code)',output:'200 при успешном ответе со статусом 200.',next:'Передай response.text в BeautifulSoup вместе с "html.parser".'},
 'bs4.BeautifulSoup':{description:'Разбирает строку HTML в дерево, по которому можно искать элементы.',returns:'BeautifulSoup — разобранный документ.',code:html+'\nheading = soup.select_one("h1")\nif heading:\n    print(heading.get_text(strip=True))',output:'Привет',next:'Для загруженной страницы подставь response.text вместо строки HTML.'},
 'flask.Flask':{description:'Создаёт приложение Flask. Затем к нему можно привязать адрес и функцию, которая отвечает посетителю.',returns:'Flask — объект приложения.',code:'from flask import Flask\napp = Flask(__name__)\n\n@app.get("/")\ndef home():\n    return "Привет"\n\nwith app.test_client() as client:\n    print(client.get("/").get_data(as_text=True))',output:'Привет',next:'В примере test_client отправляет запрос внутри программы. Для отдельного сервера на ПК используй app.run().'}
};
const pageTitleExample = [
 'import requests',
 'from bs4 import BeautifulSoup',
 '',
 'response = requests.get("https://example.org", timeout=10)',
 'response.raise_for_status()',
 'page = BeautifulSoup(response.text, "html.parser")',
 'title = page.select_one("title")',
 'print(title.get_text(strip=True) if title else "Без заголовка")'
].join('\n');
const collectionCode={
 python:'items = ["ключ", "щит"]\nfor item in items:\n    print(item)',
 javascript:'const items = ["ключ", "щит"];\nfor (const item of items) {\n  console.log(item);\n}',
 lua:'local items = {"ключ", "щит"}\nfor i, item in ipairs(items) do\n  print(item)\nend'
};
function chainLesson(type,lang){
 const collection=['lists_create_with','hs_scope_each','js_scope_each','controls_forEach','hs_foreach','lua_each','lua_table'];
 if(collection.includes(type)){
  const create=['lists_create_with','lua_table'].includes(type);
  return {
   description:create?'Собирает элементы в одну коллекцию в заданном порядке.':'Берёт очередной элемент коллекции, даёт ему имя item и выполняет вложенные команды. Для пустой коллекции тело пропускается.',
   returns:create?(lang==='lua'?'Таблица со значениями.':lang==='javascript'?'Массив со значениями.':'Список со значениями.'):'Цикл выполняет действия для каждого элемента.',
   steps:['Создай коллекцию с текстами «ключ» и «щит».','Подключи её во вход цикла «для каждого». Назови текущий элемент item.','Внутрь цикла поставь вывод и подключи к нему значение item.'],
   code:collectionCode[lang],output:'ключ\nщит'
  };
 }
 const call=/^(?:(?:hs|js)_scope_call|lua_call)(\d+)(_stmt)?$/.exec(type);
 const def=['hs_scope_def','js_scope_def','lua_def'].includes(type);
 const ret=['hs_scope_return','js_scope_return','lua_return'].includes(type);
 if(!def&&!ret&&!call)return;
 const count=call?Number(call[1]):1,stmt=Boolean(call?.[2]),js=lang==='javascript',lua=lang==='lua';
 const args=Array.from({length:count},(_,i)=>count===1?'x':'x'+(i+1));
 const values=args.map((_,i)=>String(4+i));
 const expression=count===1?'x * 2':args.join(' + ')||'8';
 const name=count===1?'double':'score';
 const print=v=>js?'console.log('+v+');':'print('+v+')';
 const body=stmt?print(expression):'return '+expression+(js?';':'');
 const signature=name+'('+args.join(', ')+')',invoke=name+'('+values.join(', ')+')';
 const code=(js?'function '+signature+' {\n  '+body+'\n}':lua?'function '+signature+'\n  '+body+'\nend':'def '+signature+':\n    '+body)+'\n'+(stmt?invoke+(js?';':''):print(invoke));
 return {
  description:def?'Описывает функцию. Команды внутри выполняются, когда программа вызывает её по имени.':ret?'Завершает текущий вызов и передаёт значение туда, где вызвали функцию.':stmt?'Запускает функцию как отдельный шаг программы.':'Вызывает функцию и подставляет возвращённое значение в подключённый блок.',
  returns:def?'Определение создаёт функцию.':ret?'Значение из входа «вернуть» получает вызывающий блок.':stmt?'Результат вызова здесь не используется.':'Значение, переданное командой return.',
  steps:['Создай функцию '+signature+'.',stmt?'Помести внутрь вывод выражения '+expression+'.':'Помести внутрь «вернуть» и подключи выражение '+expression+'.',stmt?'После определения поставь отдельный вызов '+invoke+'.':'После определения поставь вывод и вставь в него вызов '+invoke+'.'],
  code,output:String(count<=1?8:values.reduce((a,b)=>a+Number(b),0))
 };
}
function steps(parent,items){
 if(!items)return;
 const heading=document.createElement('h3'),list=document.createElement('ol');
 heading.textContent='Как собрать из блоков';
 for(const text of items){const item=document.createElement('li');item.textContent=text;list.append(item)}
 parent.append(heading,list);
}

function builtin(type,lang){
 const chain=chainLesson(type,lang);if(chain)return chain;
 const js=lang==='javascript',lua=lang==='lua';
 const print=s=>js?'console.log('+s+');':'print('+s+')';
 if(['controls_repeat_ext','lua_repeat'].includes(type))return {description:'Повторяет всё, что ты поставишь внутрь блока, указанное число раз. После последнего повтора программа переходит к следующему блоку.',code:js?'for (let i = 0; i < 3; i++) {\n  console.log("Привет");\n}':lua?'for i = 1, 3 do\n  print("Привет")\nend':'for i in range(3):\n    print("Привет")',output:'Привет\nПривет\nПривет',next:'Поставь число 3 в поле повторений, а внутрь цикла — блок вывода с текстом «Привет».'};
 if(['hs_print','text_print','lua_print','js_print'].includes(type))return {description:'Показывает переданное значение в терминале.',code:print('"Привет"'),output:'Привет'};
 if(['controls_if','lua_if'].includes(type))return {description:'Проверяет условие. Когда оно истинно, выполняет блоки внутри ветки «если».',code:js?'if (5 > 2) { console.log("Да"); }':lua?'if 5 > 2 then print("Да") end':'if 5 > 2:\n    print("Да")',output:'Да'};
 if(['controls_whileUntil','lua_while'].includes(type))return {description:'Перед каждым повтором проверяет условие. В режиме «пока» цикл продолжается, пока условие истинно.',code:js?'let n = 2;\nwhile (n > 0) { console.log(n); n--; }':lua?'local n = 2\nwhile n > 0 do\n  print(n)\n  n = n - 1\nend':'n = 2\nwhile n > 0:\n    print(n)\n    n -= 1',output:'2\n1',next:'Измени переменную внутри цикла, чтобы условие могло стать ложным.'};
 if(type==='math_arithmetic')return {description:'Вычисляет результат выбранной операции над двумя числами.',code:print('2 + 3'),output:'5',next:'Вставь результат в вывод или присваивание.'};
 if(type==='variables_set'||type==='variables_get')return {description:type==='variables_set'?'Записывает значение под именем. Позже его можно получить по этому имени.':'Читает текущее значение переменной.',code:(js?'let ':lua?'local ':'')+'score = 5'+(js?';':'')+'\n'+print('score'),output:'5'};
}
function section(parent,title,value){
 if(typeof value!=='string'||!value.trim())return;
 const h=document.createElement('h3'),v=document.createElement('pre');h.textContent=title;v.textContent=value;parent.append(h,v);
}
function blockPreview(B,dialog,node,lang,close){
 const title=document.createElement('h3'),scroll=document.createElement('div'),host=document.createElement('div');
 title.textContent='Пример сборки';scroll.className='hsHelpScroll';host.className='hsHelpCanvas';
 close.after(title,scroll);scroll.append(host);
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
  if(loop){
   plug(b,lua?'N':'TIMES',num(3));plug(b,lua?'BODY':'DO',print(str('Привет')));
  }else if(def||ret){
   const fn=def?b:make(lua?'lua_def':prefix+'scope_def');
   fn.setFieldValue('double','NAME');fn.setFieldValue('x','PARAMS');
   const exit=ret?b:make(lua?'lua_return':prefix+'scope_return');
   const times=make('math_arithmetic',{OP:'MULTIPLY'});
   plug(times,'A',make(lua?'lua_arg':prefix+'scope_get',{NAME:'x'}));plug(times,'B',num(2));
   plug(exit,lua?'X':'VALUE',times);plug(fn,'BODY',exit);
   const call=make(lua?'lua_call1':prefix+'scope_call1',{NAME:'double'});
   plug(call,lua?'A':'A0',num(4));fn.nextConnection.connect(print(call).previousConnection);top=fn;
  }else if(each){
   const list=make('lists_create_with');list.loadExtraState({itemCount:2});
   plug(list,'ADD0',str('ключ'));plug(list,'ADD1',str('щит'));
   plug(b,b.type==='hs_foreach'?'X':lua?'T':'LIST',list);
   const item=b.getField('VAR')?variable(b.getField('VAR').getText()):make(lua?'lua_arg':prefix+'scope_get',{NAME:b.getFieldValue('NAME')});
   plug(b,b.getInput('BODY')?'BODY':'DO',print(item));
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
 const heading=document.createElement('h2'),close=document.createElement('button');heading.textContent=label||node.type;close.textContent='Закрыть';close.onclick=()=>dialog.close();
 dialog.setAttribute('aria-label','Справка о блоке');dialog.append(heading,close);
 const meta=packs.get(node.type),lesson=builtin(node.type,lang)||libraryLessons[meta?.block.function]||libraryLessons[(meta?.block.receiverType||'').split('.').pop()+'.'+meta?.block.function]||{};
 const w=new B.Workspace();
 try{
  const b=w.newBlock(node.type);
  for(const [k,v] of Object.entries(node.fields||{}))if(k!=='VAR'&&b.getField(k))b.setFieldValue(v,k);
  const t=meta?.translation||{},p=meta?.block;
  const describe=x=>types[x]||x;
  const tooltip=b.getTooltip();
  section(dialog,'Что делает',[t.description,p?.description,lesson.description,tooltip,label].find(x=>typeof x==='string'&&x.trim()&&x!==p?.function)||p?.function);
  const inputs=p?[...(p.receiverType?['Объект · '+p.receiverType]:[]),...p.parameters.map(a=>(t.parameters?.[a.name]||a.name)+' · '+describe(a.type))]:b.inputList.filter(i=>i.connection).map(i=>i.name+' · '+(i.type===B.inputs.inputTypes.STATEMENT?'действия внутри блока':(i.connection.getCheck()||['значение']).map(describe).join(' / ')));
  section(dialog,'Что подключить',inputs.join('\n'));
  section(dialog,'Что возвращает',lesson.returns||describe(p?.resultType||p?.returns)||(b.outputConnection?(b.outputConnection.getCheck()||['значение для другого блока']).map(describe).join(' / '):'Выполняет действие. Следующий блок продолжает программу.'));
  steps(dialog,lesson.steps);
  const example=t.example||p?.example;
  if(example||lesson.code){
   section(dialog,'Пример кода',example||lesson.code);
   section(dialog,'Вывод примера',example?(t.output||(example===p?.example?p?.output:null)):lesson.output);
  }else if(p){
   const fn=p.receiverType?'object.'+p.function:p.function;
   section(dialog,'Форма вызова',fn+(p.kind==='property'?'':'('+p.parameters.map(a=>a.name).join(', ')+')'));
  }
  let next=lesson.next;
  if(p&&!next&&!lesson.steps){
   if(p.returns==='void')next='Поставь этот блок в цепочку действий. Следующую команду подключи снизу.';
   else if(p.returns==='boolean')next='Вставь этот блок в условие «если». Внутрь добавь действие для случая, когда функция вернёт истину.';
   else if(p.returns==='array')next='Подключи результат ко входу коллекции в цикле «для каждого». Внутри цикла можно вывести текущий элемент.';
   else if(p.resultType)next='Сохрани результат в переменную. Её можно подключить как объект к блоку, который принимает '+p.resultType+'.';
   else next='Сохрани результат в переменную или подключи к выводу, чтобы увидеть значение при запуске.';
  }
  section(dialog,'Как использовать',next);
  if(p && ['requests.get','bs4.BeautifulSoup','Response.text','BeautifulSoup.select_one','Tag.get_text'].some(key=>lesson===libraryLessons[key])){
   const details=document.createElement('details'),summary=document.createElement('summary');
   summary.textContent='Пример: получить заголовок страницы';
   details.append(summary);
   steps(details,['Вызови requests.get с адресом и сохрани объект ответа в response. Проверь его методом raise_for_status().','Возьми свойство response.text и передай строку в BeautifulSoup с парсером html.parser.','Вызови select_one("title") у документа. Если тег найден, выведи его get_text(strip=True). Иначе выведи «Без заголовка».']);
   section(details,'Код Python',pageTitleExample);
   section(details,'Пример вывода','Для HTML <title>Привет</title> вывод будет «Привет». Если тега title нет — «Без заголовка».');
   dialog.append(details);
  }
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
  displayText:'Справка о блоке',preconditionFn:s=>s.block?'enabled':'hidden',
  callback:s=>show(B,{type:s.block.type},s.block.toString(70),getLanguage())
 });
}
root.HSBlockHelp={row,show,workspaceMenu,register:(type,block,translation)=>packs.set(type,{block,translation})};
})(globalThis);

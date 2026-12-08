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
function loopPreview(B,dialog,type,lang){
 if(!['controls_repeat_ext','lua_repeat'].includes(type))return;
 const title=document.createElement('h3'),host=document.createElement('div');
 title.textContent='Пример сборки';host.className='hsHelpCanvas';dialog.append(title,host);
 let w;
 try{
  w=B.inject(host,{readOnly:true,renderer:'zelos',sounds:false,scrollbars:false,zoom:{startScale:.75}});
  const lua=type==='lua_repeat',printer=lua?'lua_print':lang==='javascript'?'js_print':'hs_print';
  const output=B.Blocks[printer]?printer:'text_print';
  const state={type,inputs:{
   [lua?'N':'TIMES']:{block:{type:'math_number',fields:{NUM:3}}},
   [lua?'BODY':'DO']:{block:{type:output,inputs:{[output==='text_print'?'TEXT':'X']:{block:{type:'text',fields:{TEXT:'Привет'}}}}}}
  }};
  const sample=B.serialization.blocks.append(state,w);
  sample.moveBy(12,8);host.style.height=Math.ceil(sample.getHeightWidth().height*.75+20)+'px';B.svgResize(w);
  dialog.addEventListener('close',()=>w.dispose(),{once:true});
 }catch{w?.dispose();host.remove();title.remove()}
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
 document.body.append(dialog);dialog.showModal();loopPreview(B,dialog,node.type,lang);close.focus();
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

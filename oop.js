/* Shared declarative OOP blocks, Python and JavaScript. */
(function(root){
function install(lang,B,G,O,specs){
 const py=lang==='python',prefix=py?'hs_oop_':'js_oop_', member='HS_CLASS_MEMBER';
 const F=(name,text)=>({type:'field_input',name,text}),V=name=>({type:'input_value',name}),S=(name,check=null)=>({type:'input_statement',name,check});
 const reserved=new Set((py?'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield':'await break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof let new null return super switch this throw true try typeof var void while with yield').split(' '));
 function id(s){s=String(s).trim();if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(s)||reserved.has(s))throw Error('Недопустимое имя ООП: '+s);return s}
 function path(s){return String(s).split('.').map(id).join('.')}
 function variadic(s,id){const a=String(s).trim()?String(s).split(',').map(x=>x.trim()):[],seen=new Set();let star=false,kw=false;for(const x of a){const m=/^(\*{0,2})(.+)$/.exec(x);if(!m||kw)throw Error('Неверный порядок аргументов');const n=id(m[2]);if(seen.has(n))throw Error('Повтор аргумента');seen.add(n);if(m[1]==='*'){if(star)throw Error('Повтор *args');star=true}if(m[1]==='**')kw=true;}return a}
function args(s){if(py){const a=variadic(s,id);if(a.some(x=>x.replace(/^\*+/,'')==='self'))throw Error('self уже добавлен');return a.join(', ')}const a=String(s).trim()?String(s).split(',').map(id):[];if(new Set(a).size!==a.length||py&&a.includes('self'))throw Error('Повторяющийся или зарезервированный параметр');return a.join(', ')}
 function inside(b,ids){for(let p=b.getSurroundParent?.();p;p=p.getSurroundParent?.())if(ids.includes(p.type))return true;return false}
 function requireMethod(b){if(!inside(b,[prefix+'constructor',prefix+'method']))throw Error('self/this и super доступны внутри метода или конструктора')}
 function receiver(x){return /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/.test(x)?x:'('+x+')'}
 const tips={class:'Класс — шаблон объекта. Например Player. Поле наследования можно оставить пустым.',constructor:'Выполняется при создании объекта. Например name, hp — переданные значения.',method:'Действие объекта. Например hello или heal. Параметры через запятую.',param:'Читает значение, переданное в текущий метод или конструктор.',self:'Объект, с которым сейчас работает метод.',self_get:'Читает сохранённые данные этого объекта, например name.',self_set:'Сохраняет данные в этом объекте, например hp = 100.',get:'Читает свойство другого объекта.',set:'Меняет свойство другого объекта.'};
 function add(name,label,fields,shape,fn,keywords){label=globalThis.HSLocale?.t(label)??label;
 const type=prefix+name, output=shape==='value', m=shape==='member';
 B.defineBlocksWithJsonArray([{type,message0:label,args0:fields,colour:285,inputsInline:fields.length<=2&&!fields.some(x=>x.type==='input_statement'),...(output?{output:null}:{previousStatement:m?member:null,nextStatement:m?member:null}),tooltip:tips[name]||label.replace(/%\d+/g,'')}]);
 G.forBlock[type]=(b,g)=>{const f=n=>b.getFieldValue(n),v=(n,d=py?'None':'undefined')=>g.valueToCode(b,n,O.NONE)||d,s=n=>g.statementToCode(b,n)||(py?'    pass\n':'');const code=(py&&name==='method'&&b.getInput?.('DECORATORS')?g.statementToCode(b,'DECORATORS').replace(/^  +/gm,''):'')+fn(b,f,v,s);return output?[code,/^[A-Za-z_][A-Za-z0-9_]*$/.test(code)?O.ATOMIC:(O.MEMBER??O.FUNCTION_CALL??O.ATOMIC)]:code.endsWith('\n')?code:code+'\n'};
 specs.push({type,cat:'ООП',label:label.replace(/%\d+/g,'').trim(),keywords,example:label.replace(/%\d+/g,'')});
 }
 add('class','класс %1 родитель %2 методы %3',[F('NAME','Player'),F('BASE',''),S('BODY',member)],'statement',(b,f,v,s)=>{const n=id(f('NAME')),base=f('BASE').trim()?path(f('BASE')):'';return py?'class '+n+(base?'('+base+')':'')+':\n'+s('BODY'):'class '+n+(base?' extends '+base:'')+' {\n'+s('BODY')+'}\n'},'класс class наследование extends ооп');
 add('constructor','конструктор %1 выполнить %2',[F('PARAMS','name'),S('BODY')],'member',(b,f,v,s)=>{const a=args(f('PARAMS'));return py?'def __init__(self'+(a?', '+a:'')+'):\n'+s('BODY'):'constructor('+a+') {\n'+s('BODY')+'}\n'},'конструктор init constructor');
 add('method','метод %1 аргументы %2'+(py?' декораторы %3 выполнить %4':' выполнить %3'),[F('NAME','hello'),F('PARAMS',''),...(py?[S('DECORATORS','HS_DECORATOR')]:[]),S('BODY')],'member',(b,f,v,s)=>{const n=id(f('NAME')),a=args(f('PARAMS'));return py?'def '+n+'(self'+(a?', '+a:'')+'):\n'+s('BODY'):n+'('+a+') {\n'+s('BODY')+'}\n'},'метод method функция класса');
 add('param','получить переданный аргумент %1',[F('NAME','name')],'value',(b,f)=>{requireMethod(b);return id(f('NAME'))},'параметр аргумент local');
 add('self',py?'этот объект (self)':'этот объект (this)',[],'value',b=>{requireMethod(b);return py?'self':'this'},'self this текущий объект');
 add('self_get','получить данные этого объекта %1',[F('NAME','name')],'value',(b,f)=>{requireMethod(b);return (py?'self.':'this.')+id(f('NAME'))},'self this свойство поле атрибут');
 add('self_set','сохранить данные этого объекта %1 = %2',[F('NAME','name'),V('VALUE')],'statement',(b,f,v)=>{requireMethod(b);return (py?'self.':'this.')+id(f('NAME'))+' = '+v('VALUE')+(py?'':';')},'self this присвоить свойство');
 add('get','объект %1 свойство %2',[V('OBJ'),F('NAME','name')],'value',(b,f,v)=>receiver(v('OBJ'))+'.'+id(f('NAME')),'получить свойство attribute property');
 add('set','объект %1 свойство %2 = %3',[V('OBJ'),F('NAME','name'),V('VALUE')],'statement',(b,f,v)=>receiver(v('OBJ'))+'.'+id(f('NAME'))+' = '+v('VALUE')+(py?'':';'),'изменить свойство attribute property');
 function sockets(n){return Array.from({length:n},(_,i)=>V('A'+i))}
 function callArgs(v,n){return Array.from({length:n},(_,i)=>v('A'+i)).join(', ')}
 for(let n=0;n<=4;n++){
 const suffix=n?' аргументы '+Array.from({length:n},(_,i)=>'%'+(i+2)).join(' '):'';
 add('new'+n,'создать объект класса %1'+suffix,[F('NAME','Player'),...sockets(n)],'value',(b,f,v)=>(py?'':'new ')+path(f('NAME'))+'('+callArgs(v,n)+')','создать экземпляр new instance class');
 const label='объект %1 вызвать метод %2'+(n?' аргументы '+Array.from({length:n},(_,i)=>'%'+(i+3)).join(' '):'');
 for(const output of [true,false])add('call'+n+(output?'':'_stmt'),label+(output?' (результат)':''),[V('OBJ'),F('NAME','hello'),...sockets(n)],output?'value':'statement',(b,f,v)=>receiver(v('OBJ'))+'.'+id(f('NAME'))+'('+callArgs(v,n)+')'+(!output&&!py?';':''),'вызвать метод call method');
 add('super'+n,'вызвать конструктор родителя'+(n?' '+Array.from({length:n},(_,i)=>'%'+(i+1)).join(' '):''),sockets(n),'statement',(b,f,v)=>{requireMethod(b);return (py?'super().__init__(':'super(')+callArgs(v,n)+')'+(py?'':';')},'super родитель конструктор наследование');
 }
 add('return','вернуть из метода %1',[V('VALUE')],'statement',(b,f,v)=>{requireMethod(b);return 'return '+v('VALUE')+(py?'':';')},'return вернуть результат метод');
}
const api={install};if(typeof module!=='undefined')module.exports=api;else root.HSOOP=api;
})(globalThis);

(function(root){
const f=(b,k)=>b?.getFieldValue?.(k),child=(b,k)=>b?.getInputTargetBlock?.(k),node=(type,fields={},inputs={})=>({type,fields,inputs});
const norm=t=>({int:'number',float:'number',integer:'number',str:'string',bool:'boolean',list:'array',tuple:'array',dict:'object',set:'array'}[t]||t||'?');
function type(n,env){if(!n)return '?';const t=n.type;if(root.HBSemantic?.results?.[t])return norm(root.HBSemantic.results[t]);if(t==='variables_get')return env.get(n.fields?.VAR)||'?';if(/_oop_new\d+$/.test(t))return 'class:'+n.fields.NAME;if(/^(math_number_property|logic_(boolean|compare|operation|negate)|hs_even|hs_in|js_includes|lists_isEmpty|text_isEmpty)$/.test(t))return 'boolean';if(/^(hs_len|hs_intinput|hs_floatinput|hs_math|math_|lists_length|text_length|js_(number|length|indexof|random|sqrt|abs|floor|ceil|round))/.test(t))return 'number';if(/^(lists_create|lists_repeat|hs_zip|js_(split|keys|sort|reverse))/.test(t))return 'array';if(/^(text|hs_input|hs_read|hs_replace|js_(input|string|upper|lower|trim|replace|join))/.test(t))return 'string';if(/^(hs_dict|js_object)$/.test(t))return 'object';if(t==='hs_textop')return n.fields?.OP==='split'?'array':'string';return '?'}
function fromBlock(b){return b?{type:b.type,fields:Object.fromEntries(['VAR','NAME','OP'].map(k=>[k,f(b,k)]))}:null}
function scope(b){for(let x=b;x;x=x.getSurroundParent?.())if(/_oop_(method|constructor)$|^procedures_def|_scope_def$/.test(x.type))return x;return null}
function analyze(ws,owner,target,lang){const prefix=lang==='python'?'hs_oop_':'js_oop_',all=ws.getAllBlocks(false),classes=new Map(),env=new Map(),sets=new Map(),sc=scope(owner);
for(const b of all){if(b.type===prefix+'class'){const c={name:f(b,'NAME'),args:[],methods:new Map(),props:new Set(),base:f(b,'BASE')};for(let m=child(b,'BODY');m;m=m.getNextBlock()){const args=String(f(m,'PARAMS')||'').split(',').map(x=>x.trim()).filter(Boolean);if(m.type===prefix+'constructor')c.args=args;if(m.type===prefix+'method')c.methods.set(f(m,'NAME'),args);for(const d of child(m,'BODY')?.getDescendants(false)||[])if(d.type===prefix+'self_set'||d.type===prefix+'set'&&child(d,'OBJ')?.type===prefix+'self')c.props.add(f(d,'NAME'));}classes.set(c.name,c)}
if(b.type==='variables_set'&&(!scope(b)||scope(b)===sc)){const id=f(b,'VAR');if(!sets.has(id))sets.set(id,[]);sets.get(id).push(fromBlock(child(b,'VALUE')))}}
for(let pass=0;pass<3;pass++)for(const [id,ns] of sets){const ts=new Set(ns.map(n=>type(n,env)));env.set(id,ts.size===1?[...ts][0]:'?')}
const slot=owner?.inputList?.find(i=>i.connection===target)?.name||'',t=owner?.type||'',checks=target?.getCheck?.()||[];let want='?',member='',hint='Выбрать значение';
if(t.startsWith(prefix)&&slot==='OBJ'){want='instance';member=f(owner,'NAME');hint='Выбрать объект'+(member?' · '+member:'')}
else if(checks.length===1)want=norm(checks[0].toLowerCase());
else if(/^(logic_|controls_if|controls_whileUntil)/.test(t)&&/^(IF\d*|BOOL|A|B)$/.test(slot)&&t!=='logic_compare')want='boolean';
else if(/^(hs_math|math_arithmetic|math_single|controls_repeat_ext|hs_even|math_number_property)/.test(t))want='number';
else if(/^(I|INDEX|AT|TIMES)$/.test(slot))want='number';
else if(/^(hs_listop|hs_sort|hs_insert|js_push|js_sort|lists_)/.test(t)&&/^(X|A|LIST)$/.test(slot))want='array';
else if(/^(hs_read|hs_write|hs_textop|hs_replace|js_upper|js_lower|js_trim|js_split)/.test(t)&&/^(X|PATH|FILE)$/.test(slot))want='string';
else if(/^hs_dict/.test(t)&&slot==='X')want='object';
const hbp=root.HBSemantic?.metadata?.[t]?.[slot];if(hbp){want=norm(hbp.type);hint='Аргумент: '+hbp.name}
const names={number:'Числовое значение',string:'Текстовое значение',boolean:'Логическое условие',array:'Список или массив',object:'Объект или словарь'};if(hint==='Выбрать значение'&&names[want])hint=names[want];
return {prefix,classes,env,sc,want,member,hint,slot,owner,lang}}
function enrich(rows,ctx,ws){const {prefix,classes,env,sc,want,member}=ctx;const add=(label,example,n,keywords='')=>rows.push({label,example,n,keywords,type:n.type});
if(sc&&sc.type.endsWith('_scope_def')){for(const name of String(f(sc,'PARAMS')||'').split(',').map(x=>x.trim()).filter(Boolean))add('Получить аргумент '+name,name,node(ctx.lang==='python'?'hs_scope_get':'js_scope_get',{NAME:name}),'локальный аргумент');}
if(sc&&sc.type.startsWith(prefix)){for(const name of String(f(sc,'PARAMS')||'').split(',').map(x=>x.trim()).filter(Boolean))add('Получить аргумент '+name,name,node(prefix+'param',{NAME:name}),'параметр локальная переменная');add('Этот объект',ctx.lang==='python'?'self':'this',node(prefix+'self'),'объект self this')}
for(const v of ws.getVariableMap().getAllVariables()){const id=v.getId(),t=env.get(id)||'?',c=classes.get(t.slice(6));if(t.startsWith('class:')&&!c)add('Получить '+v.name+' · '+t.slice(6),v.name,node('variables_get',{VAR:id}),'объект '+t.slice(6));if(c)add('Получить '+v.name+' · '+c.name,v.name,node('variables_get',{VAR:id}),'объект переменная '+c.name)}
for(const c of classes.values())if(c.args.length<=4)add('Создать '+c.name,c.name+'('+c.args.join(', ')+')',node(prefix+'new'+c.args.length,{NAME:c.name}),'объект класс конструктор');
return rows}
function score(r,c){const n=r.n||{},t=type(n,c.env);if(c.want==='?')return 0;if(c.want.startsWith('class:'))return t===c.want?120:t==='?'?0:-60;if(c.want==='instance'){if(t.startsWith('class:')){let cls=c.classes.get(t.slice(6)),seen=new Set();while(cls&&!seen.has(cls.name)){seen.add(cls.name);if(!c.member||cls.methods.has(c.member)||cls.props.has(c.member))return 100;cls=c.classes.get(cls.base)}return 45}return t==='?'?0:-60}return t===c.want?80:t==='?'?0:-35}
function rank(rows,c,q,search){const a=search(q,rows);return a.map((r,i)=>({r,i,s:score(r,c)})).sort((x,y)=>y.s-x.s||x.i-y.i).map(x=>x.r)}
const api={analyze,enrich,rank,score,type,metadata:{},results:{},members:{}};if(typeof module!=='undefined')module.exports=api;else root.HBSemantic=api;
})(globalThis);
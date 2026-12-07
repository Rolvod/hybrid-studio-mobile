(function(root){
const labels={hs_oop_constructor:'Создать конструктор',js_oop_constructor:'Создать конструктор',hs_oop_method:'Создать метод',js_oop_method:'Создать метод',math_number:'Число',text:'Текст',logic_boolean:'Истина / ложь',logic_compare:'Сравнить значения',math_arithmetic:'Вычисление',controls_if:'Если условие',controls_repeat_ext:'Повторить',controls_whileUntil:'Пока условие',variables_set:'Задать общую переменную'};
const cache=new Map();
function shape(B,type){if(cache.has(type))return cache.get(type);const w=new B.Workspace();let result=null;try{const b=w.newBlock(type);const c=b.outputConnection||b.previousConnection;if(c)result={type:c.type,checks:c.getCheck()||[]}}catch{}finally{w.dispose()}cache.set(type,result);return result}
function compatible(B,target,s){if(!s)return false;const C=B.ConnectionType;if(target.type===C.INPUT_VALUE?s.type!==C.OUTPUT_VALUE:s.type!==C.PREVIOUS_STATEMENT)return false;const a=target.getCheck()||[];return !a.length||!s.checks.length||a.some(x=>s.checks.includes(x))}
function classBody(owner,target){return /_oop_class$/.test(owner?.type||'')&&owner.getInput('BODY')?.connection===target}
function scopeOf(b){for(let x=b;x;x=x.getSurroundParent?.())if(/_scope_def$|_oop_(method|constructor)$|^procedures_def/.test(x.type))return x;return null}
function bindings(owner){const result=new Map(),sc=scopeOf(owner);if(sc){for(const name of [...(sc.getVars?.()||[]),...String(sc.getFieldValue('PARAMS')||'').split(',')].map(x=>x.trim()).filter(Boolean))result.set(name.replace(/^\*+/,''),name.startsWith('**')?'Словарь аргументов':name.startsWith('*')?'Кортеж аргументов':'Аргумент');for(const b of sc.getDescendants(false))if(scopeOf(b)===sc&&/^(hs_local_set|hs_local_change|hs_scope_set|js_scope_set)$/.test(b.type)){const n=b.getFieldValue('NAME');if(n&&!result.has(n))result.set(n,'Локальная переменная')}}
for(let x=owner;x&&x!==sc;x=x.getSurroundParent?.())if(/_scope_(for|each)$|^hs_local_foreach$/.test(x.type)){const n=x.getFieldValue('NAME');if(n)result.set(n,'Счётчик')}
return result}
function legacy(t){return /^(hs_return|hs_local_(get|set|change|foreach)|(?:hs|js)_oop_return)$/.test(t)}
function classDirectBody(member,owner,target){
  return owner===member && target===member.getInput('BODY')?.connection ||
    owner.getSurroundParent()===member && target===owner.nextConnection;
}
function prepare(B,ws,rows,ctx,target,catalog=[]){
if(!target)return rows;
const p=ctx.lang==='python'?'hs_':'js_',oop=p+'oop_',sc=p+'scope_',body=classBody(ctx.owner,target),value=target.type===B.ConnectionType.INPUT_VALUE;
const node=(type,fields={},inputs={})=>({type,fields,inputs});
const add=(label,type,fields={},inputs={})=>rows.push({label,example:label,n:node(type,fields,inputs),keywords:label,type});
if((target.getCheck()||[]).includes('HS_DECORATOR')){ctx.hint='Добавить декоратор';return [{label:'Добавить декоратор',example:'@decorator',n:node('hs_scope_decorator'),type:'hs_scope_decorator',keywords:'декоратор decorator'}]}if(body || target.getCheck()?.includes('HS_CLASS_MEMBER')){
  ctx.hint='Добавить в класс';
  const cls=body?ctx.owner:ctx.owner.getSurroundParent();
  let hasConstructor=ctx.owner.type===oop+'constructor';
  for(let m=cls?.getInputTargetBlock('BODY');m;m=m.getNextBlock())if(m.type===oop+'constructor')hasConstructor=true;
  return (hasConstructor?['method']:['constructor','method']).map(k=>({label:labels[oop+k],example:k==='constructor'?'__init__ / constructor':'method(...)',n:node(oop+k),keywords:labels[oop+k],type:oop+k}));
}
const constructor=ctx.sc?.type===oop+'constructor'?ctx.sc:null;
if(constructor && !value && (classDirectBody(constructor,ctx.owner,target))){
  const assigned=new Set();
  let calledSuper=false;
  // Only statements before this insertion point have initialized the object.
  for(let b=ctx.owner;b && b!==constructor;b=b.getPreviousBlock()){
    if(b.type===oop+'self_set')assigned.add(b.getFieldValue('NAME'));
    if(b.type.startsWith(oop+'super'))calledSuper=true;
  }
  const params=String(constructor.getFieldValue('PARAMS')||'').split(',').map(s=>s.trim().replace(/^\*+/, '')).filter(s=>/^[A-Za-z_]\w*$/.test(s));
  const base=constructor.getSurroundParent()?.getFieldValue('BASE')?.trim();
  const special=(label,example,n)=>rows.unshift({label,example,n,type:n.type,keywords:label+' '+example,constructorAction:true});
  ctx.constructorBody=true;
  ctx.hint='Инициализация объекта';
  if(!base || calledSuper || ctx.lang==='python'){
    special('Задать свойство объекта',ctx.lang==='python'?'self.property = …':'this.property = …',node(oop+'self_set'));
    for(const name of [...new Set(params)].reverse()){
      if(assigned.has(name))continue;
      const example=(ctx.lang==='python'?'self.':'this.')+name+' = '+name;
      special('Сохранить '+name+' в свойстве '+name,example,node(oop+'self_set',{NAME:name},{VALUE:node(oop+'param',{NAME:name})}));
    }
  }
  if(base && !calledSuper){
    const args=ctx.classes.get(base)?.args||[];
    if(args.length<=4){
      const inputs={};
      args.forEach((name,i)=>{if(params.includes(name))inputs['A'+i]=node(oop+'param',{NAME:name})});
      special('Вызвать конструктор '+base,'super'+(ctx.lang==='python'?'().__init__':'')+'('+args.join(', ')+')',node(oop+'super'+args.length,{},inputs));
    }
  }
}
const seen=new Set(rows.map(r=>r.n?.type));
for(const d of catalog)if(!seen.has(d.type)){add(d.label.replace(/%\d+/g,'□'),d.type);seen.add(d.type)}
if(ctx.sc?.type===oop+'method' && !value && classDirectBody(ctx.sc,ctx.owner,target)){
  const cls=ctx.sc.getSurroundParent();
  const props=ctx.classes.get(cls?.getFieldValue('NAME'))?.props||[];
  for(const name of props)add('Вернуть свойство '+name,sc+'return',{}, {VALUE:node(oop+'self_get',{NAME:name})});
}
if(!value && ctx.sc?.type===sc+'def' && ctx.owner===ctx.sc && target===ctx.sc.getInput('BODY')?.connection){
  for(const [name,kind] of bindings(ctx.owner))if(kind!=='Локальная переменная')add('Вернуть '+name,sc+'return',{}, {VALUE:node(sc+'get',{NAME:name})});
}
const names=bindings(ctx.owner);if(value){for(const [name,kind] of names)add(kind+' '+name,sc+'get',{NAME:name});}
if(!value){add('Если условие','controls_if');add('Повторить','controls_repeat_ext');add('Задать переменную','variables_set');if(ctx.sc){add('Задать локальную',sc+'set');add('Вернуть результат',sc+'return')}}
const unique=new Set();return rows.filter(r=>{const t=r.n?.type;if(!t||legacy(t)||!compatible(B,target,shape(B,t)))return false;if(/^hs_scope_(keyword|unpack|unpack_kw)$/.test(t)&&(!/^(A|ARG)\d+$/.test(ctx.owner?.inputList?.find(i=>i.connection===target)?.name||'')||!/^hs_(scope_call|oop_(call|new|super))\d+|^hbp_/.test(ctx.owner?.type||'')))return false;if(t===sc+'get'&&!names.has(r.n.fields?.NAME))return false;if(t===sc+'set'&&!ctx.sc)return false;if(/_oop_(self|self_get|self_set|param|super\d+)$/.test(t)&&!/_oop_(method|constructor)$/.test(ctx.sc?.type||''))return false;if(/_oop_(method|constructor)$/.test(t))return (target.getCheck()||[]).includes('HS_CLASS_MEMBER');if((target.getCheck()||[]).includes('HS_CLASS_MEMBER'))return false;if(/_scope_return$|^hs_return$/.test(t)&&!ctx.sc)return false;if(/_scope_get$|_scope_set$/.test(t)&&!ctx.sc&&!r.n.fields?.NAME)return false;const key=JSON.stringify(r.n);if(unique.has(key))return false;unique.add(key);return true});
}
function rank(rows,ctx,q,search){const a=search(q,rows);return a.map((r,i)=>{let score=root.HBSemantic.score(r,ctx);const t=r.n?.type||'';if(q.trim() && (/_scope_get$|_oop_param$/.test(t)) && r.n.fields?.NAME?.toLowerCase()===q.trim().toLowerCase())score+=300;
if(r.knownConstructor&&ctx.want==='?')score+=110;if(!q.trim()){if(/_scope_get$/.test(t))score+=150;else if(t==='variables_get')score+=35;if(/^(controls_if|controls_repeat_ext|variables_set|hs_print|js_print)$/.test(t))score+=25;if(/^(hs_listop|hs_insert|js_push)$/.test(t))score-=25;}return {r,i,score}}).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.r)}
const api={prepare,rank,compatible,classBody,bindings,scopeOf,legacy};if(typeof module!=='undefined')module.exports=api;else root.HSContextRules=api;
})(globalThis);
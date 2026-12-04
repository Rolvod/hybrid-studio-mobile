export function rewriteJS(source,parse){
 const ast=parse(source,{ecmaVersion:'latest',sourceType:'script',allowAwaitOutsideFunction:true});
 const functions=new Map(),calls=[],edits=[];
 function walk(n,owner=null){
  if(!n||typeof n.type!=='string')return;
  if(n.type==='FunctionDeclaration'){owner=n;functions.set(n.id.name,n)}
  else if(n.type==='FunctionExpression'||n.type==='ArrowFunctionExpression')owner=n;
  if(n.type==='CallExpression'){
   const c=n.callee;const name=c.type==='Identifier'?c.name:c.type==='MemberExpression'&&!c.computed&&c.object.name==='window'&&c.property.name==='prompt'?'prompt':null;
   if(name)calls.push({n,owner,name});
  }
  for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(x=>walk(x,owner));else if(v&&typeof v==='object')walk(v,owner)}
 }
 walk(ast);
 const asyncNames=new Set(['prompt','hsInput']);
 let changed=true;
 while(changed){changed=false;for(const c of calls){if(asyncNames.has(c.name)&&c.owner?.type==='FunctionDeclaration'&&!asyncNames.has(c.owner.id.name)){asyncNames.add(c.owner.id.name);changed=true}}}
 // Desktop input helper uses Node fs; replace it only in the execution copy.
 const helper=functions.get('hsInput');
 const fs=ast.body.find(n=>n.type==='VariableDeclaration'&&n.declarations.some(d=>d.id.name==='hsReadline'));
 if(helper&&fs){edits.push([helper.start,helper.end,'async function hsInput(prompt){return await _hs_read(prompt)}'],[fs.start,fs.end,'']);}
 const marked=new Set();
 for(const c of calls){
  if(helper&&fs&&c.n.start>=helper.start&&c.n.end<=helper.end)continue;
  if(!asyncNames.has(c.name))continue;
  if(c.owner&&!c.owner.async&&!marked.has(c.owner)){if(c.owner.type!=='FunctionDeclaration')throw Error('Ввод внутри анонимной функции пока не поддерживается');edits.push([c.owner.start,c.owner.start,'async ']);marked.add(c.owner)}
  edits.push([c.n.start,c.n.start,'(await '],[c.n.end,c.n.end,')']);
 }
 edits.sort((a,b)=>b[0]-a[0]||b[1]-a[1]);for(const [a,b,t] of edits)source=source.slice(0,a)+t+source.slice(b);
 return source;
}

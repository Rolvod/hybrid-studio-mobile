import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import * as B from 'blockly';
import 'blockly/blocks';
import {pythonGenerator,Order as pyOrder} from 'blockly/python';
import {javascriptGenerator,Order as jsOrder} from 'blockly/javascript';
import {HSContextIntent} from '../context-intent.mjs';
import {HSBlockRoles} from '../block-roles.mjs';
import {registerPython} from '../core-python.js';
import {registerJS} from '../core-js.js';
for(const file of ['scope','oop','semantic','context-rules']){
  Function(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'))();
}
const standard=['logic_compare','logic_operation','logic_negate','logic_boolean','math_number','math_arithmetic','math_round','math_single','text','text_join','text_length','lists_create_with','lists_length','lists_getIndex','lists_setIndex','controls_if','controls_repeat_ext','controls_for','controls_forEach','controls_whileUntil','math_random_int','text_print','text_prompt_ext','lists_sort','procedures_defreturn','procedures_defnoreturn','variables_set','variables_get','math_change'];
for(const [lang,p,gen,order,register] of [['python','hs_',pythonGenerator,pyOrder,registerPython],['javascript','js_',javascriptGenerator,jsOrder,registerJS]]){
  const {specs}=register(B,gen,order);
  HSScope.install(lang,B,gen,order,specs);
  HSOOP.install(lang,B,gen,order,specs);
  const types=new Set([...standard,...specs.map(row=>row.type)].filter(t=>!HSContextRules.legacy(t)));
  const ws=new B.Workspace();
  for(const type of types){
    const b=ws.newBlock(type);
    assert(HSBlockRoles.profile(type),type);
    for(const i of b.inputList.filter(i=>i.connection))assert(HSBlockRoles.role(type,i.name,b),type+'.'+i.name);
    if(b.nextConnection)assert(HSBlockRoles.role(type,'NEXT',b),type+'.NEXT');
    b.dispose();
  }
  const oop=p+'oop_';
  const project=JSON.parse(readFileSync(new URL('./'+lang+'.hybrid.json',import.meta.url),'utf8'));
  B.serialization.workspaces.load(project.workspace,ws);
  const ctor=ws.getBlockById('demo-ctor');
  function suggestions(owner,target){
    const ctx=HBSemantic.analyze(ws,owner,target,lang);
    const rows=HBSemantic.enrich([],ctx,ws);
    const prepared=HSContextRules.prepare(B,ws,rows,ctx,target,specs);
    return HSContextIntent.rank(HSContextRules.rank(prepared,ctx,'',(_,r)=>r),owner,target,ctx);
  }
  const matches=[{n:{type:'math_number'}},{n:{type:p+'scope_get',fields:{NAME:'x'}}}];
  assert.equal(HSContextRules.rank(matches,{want:'number',env:new Map()},'x',(_,r)=>r)[0],matches[1]);
  const first=suggestions(ctor,ctor.getInput('BODY').connection)[0].n;
  assert.equal(first.type,oop+'self_set');
  assert.deepEqual(suggestions(ctor,ctor.nextConnection).map(r=>r.n.type),[oop+'method']);
  function insert(node){
    const block=ws.newBlock(node.type);
    for(const [k,v] of Object.entries(node.fields||{}))block.setFieldValue(v,k);
    for(const [k,v] of Object.entries(node.inputs||{}))block.getInput(k).connection.connect(insert(v).outputConnection);
    return block;
  }
  ctor.getInput('BODY').connection.connect(insert(first).previousConnection);
  const source=gen.workspaceToCode(ws);
  assert.match(source,lang==='python'?/self\.name = name/:/this\.name = name/);
  if(process.argv[2])writeFileSync(process.argv[2]+'/'+lang+'-mobile.hybrid.json',JSON.stringify({...project,workspace:B.serialization.workspaces.save(ws)}));
  const copy=new B.Workspace();
  B.serialization.workspaces.load(B.serialization.workspaces.save(ws),copy);
  assert.equal(gen.workspaceToCode(copy),source);
  copy.dispose();ws.dispose();
  console.log(lang,types.size,'block profiles; constructor insertion and serialization passed');
}

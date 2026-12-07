import * as Blockly from 'blockly';
import {HSBlockRoles} from './block-roles.mjs';
// Refine compatible suggestions using the selected value socket and its lexical surroundings.
const HSContextIntent = (() => {
  const literals = {number:'math_number', string:'text', boolean:'logic_boolean', array:'lists_create_with'};
  const simpleTypes = new Map(Object.entries({
    math_number:'number', math_arithmetic:'number', hs_math:'number', lua_math:'number',
    lua_length:'number', lua_random:'number', text_length:'number', lists_length:'number',
    text:'string', lua_concat:'string', lua_input:'string', lua_join:'string',
    logic_boolean:'boolean', logic_compare:'boolean', text_isEmpty:'boolean', lists_isEmpty:'boolean',
    lists_create_with:'array', lists_repeat:'array', lua_table:'array', lua_empty:'array'
  }));
  function blockType(block, env){
    if(!block)return;
    if(block.type==='variables_get')return env?.get(block.getFieldValue('VAR'));
    return simpleTypes.get(block.type) || block.outputConnection?.getCheck()?.[0]?.toLowerCase();
  }
  // Ordered families across the three toolboxes. Preserve existing semantic order within a family.
  const choices={
    method: /_scope_return$|_oop_self_set$/,
    functionBody: /_scope_return$|^lua_return$|_scope_set$|^lua_local$/,
    loop: /_scope_set$|^hs_change$|^lua_append$|^controls_if$|^lua_if$/,
    branch: /_scope_return$|^lua_return$|^variables_set$|^lua_local$/,
    handler: /^(hs_print|hs_raise)$/, protected: /^(hs_read|hs_write|variables_set)$/,
    entry: /_call\d+_stmt$|^variables_set$/, afterImport: /_call\d+_stmt$|^hbp_|^variables_set$/,
    afterClass: /^variables_set$|_oop_class$/, afterFunction: /_call\d+_stmt$|^lua_call_stmt$/,
    afterCollection: /^(hs_sort|js_sort|lua_sort|hs_listop|js_push|lua_append|hs_scope_each|js_scope_each|lua_each)$/,
    afterField: /_oop_self_set$|_scope_return$/, afterAssignment: /_call\d+_stmt$|^(hs_change|lua_call_stmt)$/,
    afterOutput: /^(hs_print|js_print|lua_print|variables_set)$/,
    afterCall: /^(variables_set|lua_local)$|_scope_return$/,
    afterLoop: /^(hs_print|js_print|lua_print|variables_set)$/,
    afterBranch: /_scope_return$|^(variables_set|lua_return)$/,
    continuation: /^(variables_set|lua_local)$|_call\d+_stmt$/,
    object: /^(hs_dict|hs_dictpair|js_object|lua_empty)$/, set: /^hs_collection$/,
    collection: /^(lists_create_with|lua_table|hs_dict|text)$/, call: /_call\d+$|^lua_call\d+$/,
    receiver: /^(variables_get)$|_oop_self$/, argument: /_scope_get$|_oop_param$|^lua_arg$|^variables_get$/,
    fieldValue: /_oop_param$|_scope_get$|^variables_get$/,
    result: /_scope_get$|_oop_param$|_oop_self_get$|^lua_arg$|^variables_get$/,
    item: /^(variables_get|text|math_number)$/, value: /^(variables_get|math_number|text)$/,
    key: /^(text|math_number|variables_get)$/, path: /^text$/
  };
  function rank(rows, owner, target, semantic){
    if(!owner || !target)return rows;
    const input=owner.inputList.find(item=>item.connection===target);
    const role=HSBlockRoles.role(owner.type,input?.name || 'NEXT',owner);
    if(role==='terminal')return [];
    if(semantic?.constructorBody){
      return rows.filter(r=>r.constructorAction).sort((a,b)=>{
        const priority=r=>r.n.type.includes('_super')?2:r.n.inputs?.VALUE?1:0;
        return priority(b)-priority(a);
      });
    }
    const family=choices[role];
    if(family){
      const preferred=[],rest=[];
      for(const row of rows)(family.test((row.n||row).type)?preferred:rest).push(row);
      if(role==='method' || role==='functionBody'){
        const bound=row=>Object.keys((row.n||row).inputs||{}).length>0;
        preferred.sort((a,b)=>Number(bound(b))-Number(bound(a)));
      }
      rows=preferred.concat(rest);
    }
    if(target===owner.nextConnection && ['variables_set','lua_local'].includes(owner.type)){
      const id=owner.getFieldValue('VAR');
      // Prefer actions with the assigned variable already connected to an argument.
      function usesAssignedValue(node){
        if(node.type==='variables_get')return node.fields?.VAR===id;
        return Object.values(node.inputs||{}).some(usesAssignedValue);
      }
      const relevant=[], rest=[];
      for(const row of rows)(usesAssignedValue(row.n||row)?relevant:rest).push(row);
      return relevant.concat(rest);
    }
    if(!input || input.type!==Blockly.inputs.inputTypes.VALUE)return rows;
    const slot=input.name, type=owner.type;
    const comparison=type==='logic_compare' && ['A','B'].includes(slot);
    const print=['lua_print','hs_print','js_print','text_print'].includes(type);
    let want=['boolean','number','string','array'].includes(role)?role:semantic?.want;
    if(comparison)want=blockType(owner.getInputTargetBlock(slot==='A'?'B':'A'),semantic?.env);
    else if(type==='lua_repeat'&&slot==='N' || ['math_arithmetic','lua_random','lua_math'].includes(type))want='number';
    else if(type.startsWith('lua_')&&slot==='T')want='array';
    else if(type==='lua_concat' || type==='lua_join'&&slot==='X')want='string';
    else if(['lua_if','lua_while'].includes(type)&&slot==='COND')want='boolean';
    const peer=comparison?owner.getInputTargetBlock(slot==='A'?'B':'A'):null;
    if(!literals[want] && !print && peer?.type!=='variables_get')return rows;

    // The closest preceding assignment wins. Do not visit sibling branches or later statements.
    const recent=new Map();
    let remaining=32;
    for(let level=owner;level && remaining>0;level=level.getSurroundParent()){
      for(let prev=level.getPreviousBlock();prev && remaining>0;prev=prev.getPreviousBlock()){
        remaining--;
        if(!['lua_local','variables_set'].includes(prev.type))continue;
        const id=prev.getFieldValue('VAR');
        if(!recent.has(id))recent.set(id,{order:recent.size,
          type:blockType(prev.getInputTargetBlock(prev.type==='lua_local'?'X':'VALUE'),semantic?.env)});
      }
      remaining--;
    }
    if(peer?.type==='variables_get')want=recent.get(peer.getFieldValue('VAR'))?.type || want;
    const count=type==='lua_repeat'&&slot==='N' || type==='controls_repeat_ext'&&slot==='TIMES';
    const commonOutput=['text','math_number','lists_create_with'];
    const scored=rows.map((row,index)=>{
      const n=row.n||row, assigned=n.type==='variables_get'?recent.get(n.fields?.VAR):null;
      let score=0;
      if(want && n.type===literals[want])score=count?110:80;
      else if(assigned && (print||assigned.type===want))score=(assigned.order<3?100:50)-Math.min(assigned.order,15);
      else if(print && commonOutput.includes(n.type))score=70-commonOutput.indexOf(n.type);
      else if(want && simpleTypes.get(n.type)===want)score=20;
      return {row,index,score};
    });
    return scored.sort((a,b)=>b.score-a.score || a.index-b.index).map(item=>item.row);
  }
  return {rank};
})();
export {HSContextIntent};

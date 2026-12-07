// Roles describe the purpose of a socket. Sharing a role preserves language-specific block types.
const HSBlockRoles=(()=>{
  const profiles=new Map();
  function define(types,signature=''){
    const slots=Object.fromEntries(signature.split(' ').filter(Boolean).map(pair=>pair.split(':')));
    for(const type of types.split(' ')){
      if(profiles.has(type))throw Error('Duplicate KOE profile: '+type);
      profiles.set(type,slots);
    }
  }
  define('math_number text logic_boolean logic_null variables_get hs_dict hs_mathconst hs_expr js_expr js_object lua_empty lua_input lua_arg lua_call0 controls_flow_statements');
  define('math_arithmetic','A:number B:number');
  define('logic_compare','A:operand B:operand');
  define('logic_operation','A:boolean B:boolean');
  define('logic_negate','BOOL:boolean');
  define('controls_if','IF#:boolean DO#:branch ELSE:branch NEXT:afterBranch');
  define('controls_repeat_ext','TIMES:number DO:loop NEXT:afterLoop');
  define('controls_whileUntil','BOOL:boolean DO:loop NEXT:afterLoop');
  define('math_single math_round','NUM:number');
  define('math_number_property','NUMBER_TO_CHECK:number DIVISOR:number');
  define('text_isEmpty text_length','VALUE:string');
  define('text_join','ADD#:string');
  define('lists_create_with','ADD#:item');
  define('lists_repeat','ITEM:item NUM:number');
  define('lists_getIndex','VALUE:array AT:number');
  define('lists_setIndex','LIST:array AT:number TO:item NEXT:afterCollection');
  define('lists_length lists_isEmpty','VALUE:array');
  define('variables_set','VALUE:value NEXT:afterAssignment');
  define('hs_math hs_divmod hs_random js_random lua_random','A:number B:number');
  define('hs_change','X:number NEXT:afterAssignment');
  define('hs_print js_print lua_print','X:output NEXT:afterOutput');
  define('hs_input hs_intinput hs_floatinput js_input','X:string');
  define('hs_even hs_mathlib js_abs js_floor js_ceil js_round js_sin js_cos js_sqrt lua_math','X:number');
  define('hs_rounddigits','X:number N:number');
  define('hs_in','A:item B:collection');
  define('hs_range','A:number B:number C:number');
  define('hs_len','X:collection');
  define('hs_index hs_pop','X:array I:number');
  define('hs_setindex hs_insert','X:array I:number Y:item NEXT:afterCollection');
  define('hs_listop','X:array Y:item NEXT:afterCollection');
  define('hs_sort hs_shuffle','X:array NEXT:afterCollection');
  define('hs_slice','X:collection A:number B:number C:number');
  define('hs_sorted hs_listcopy hs_choice hs_builtin hs_collection','X:collection');
  define('hs_listquery','X:array Y:item');
  define('hs_join','X:array Y:string');
  define('hs_textcheck hs_textop js_upper js_lower js_trim lua_string','X:string');
  define('hs_textarg js_split','X:string Y:string');
  define('hs_replace js_replace','X:string A:string B:string');
  define('hs_cast hs_type js_boolean js_number js_string lua_number','X:value');
  define('hs_dictget','X:object K:key');
  define('hs_dictset','X:object K:key Y:item NEXT:afterCollection');
  define('hs_dictpair','K:key X:item');
  define('hs_dictview','X:object');
  define('hs_dictdel','X:object K:key NEXT:afterCollection');
  define('hs_dictdefault','X:object K:key D:value');
  define('hs_setop','A:set B:set');
  define('hs_setchange','X:set Y:item NEXT:afterCollection');
  define('hs_zip','A:collection B:collection');
  define('hs_unary','X:number');
  define('hs_read js_require lua_require','X:path');
  define('hs_write','X:output Y:path NEXT:afterOutput');
  define('hs_try','BODY:protected HANDLER:handler NEXT:afterBranch');
  define('hs_raise','X:string NEXT:terminal');
  define('hs_import hs_project_import js_project_import','NEXT:afterImport');
  define('hs_project_entry js_project_entry','BODY:entry NEXT:afterBranch');
  define('hs_raw js_raw js_project_export','NEXT:continuation');
  define('js_push js_unshift','A:array X:item NEXT:afterCollection');
  define('js_remove','A:array X:number NEXT:afterCollection');
  define('js_pop js_shift js_reverse js_sort','A:array');
  define('js_clear','A:array NEXT:afterCollection');
  define('js_length','A:collection');
  define('js_index','A:array I:number');
  define('js_set','A:array I:number X:item NEXT:afterCollection');
  define('js_includes js_indexof','A:array X:item');
  define('js_concat','A:array X:array');
  define('js_join','A:array X:string');
  define('js_get','A:object K:key');
  define('js_keys','A:object');
  define('js_put','A:object K:key X:item NEXT:afterCollection');
  define('lua_table','A:item B:item C:item');
  define('lua_get','T:array I:key');
  define('lua_set','T:array I:key X:item NEXT:afterCollection');
  define('lua_length','X:collection');
  define('lua_concat','A:string B:string');
  define('lua_local','X:value NEXT:afterAssignment');
  define('lua_def','BODY:functionBody NEXT:afterFunction');
  define('lua_call1 lua_call2','A:argument B:argument');
  define('lua_call_stmt','X:call NEXT:afterCall');
  define('lua_return','X:result NEXT:terminal');
  define('lua_append','T:array X:item NEXT:afterCollection');
  define('lua_remove','T:array I:number NEXT:afterCollection');
  define('lua_each lua_pairs','T:array BODY:loop NEXT:afterLoop');
  define('lua_repeat','N:number BODY:loop NEXT:afterLoop');
  define('lua_while','COND:boolean BODY:loop NEXT:afterLoop');
  define('lua_if','COND:boolean YES:branch NO:branch NEXT:afterBranch');
  define('lua_sort','T:array NEXT:afterCollection');
  define('lua_join','T:array X:string');
  define('lua_member','T:object');

  for(const lang of ['hs','js']){
    const oop=lang+'_oop_', scope=lang+'_scope_';
    define(oop+'class','BODY:classMembers NEXT:afterClass');
    define(oop+'constructor','BODY:constructor NEXT:classMembers');
    define(oop+'method','DECORATORS:decorator BODY:method NEXT:classMembers');
    define(oop+'self '+oop+'self_get '+oop+'param '+scope+'get');
    define(oop+'self_set','VALUE:fieldValue NEXT:afterField');
    define(oop+'get','OBJ:receiver');
    define(oop+'set','OBJ:receiver VALUE:fieldValue NEXT:afterField');
    define(scope+'def','DECORATORS:decorator BODY:functionBody NEXT:afterFunction');
    define(scope+'each','LIST:collection BODY:loop NEXT:afterLoop');
    define(scope+'for','FROM:number TO:number BODY:loop NEXT:afterLoop');
    define(scope+'set','VALUE:value NEXT:afterAssignment');
    define(scope+'return','VALUE:result NEXT:terminal');
    for(let arity=0;arity<=6;arity++){
      define(scope+'call'+arity,'A#:argument');
      define(scope+'call'+arity+'_stmt','A#:argument NEXT:afterCall');
      if(arity>4)continue;
      define(oop+'call'+arity,'OBJ:receiver A#:argument');
      define(oop+'call'+arity+'_stmt','OBJ:receiver A#:argument NEXT:afterCall');
      define(oop+'super'+arity,'A#:argument NEXT:afterField');
      define(oop+'new'+arity,'A#:argument');
    }
  }
  define('hs_scope_decorator','EXPR:call NEXT:decorator');
  define('hs_scope_keyword','VALUE:argument');
  define('hs_scope_unpack','VALUE:array');
  define('hs_scope_unpack_kw','VALUE:object');
  // Additional standard and legacy blocks still present in the Pocket toolbox.
  define('controls_for','FROM:number TO:number BY:number DO:loop NEXT:afterLoop');
  define('controls_forEach','LIST:collection DO:loop BODY:loop NEXT:afterLoop');
  define('hs_foreach','X:collection BODY:loop NEXT:afterLoop');
  define('math_random_int','FROM:number TO:number');
  define('math_change','DELTA:number NEXT:afterAssignment');
  define('text_print','TEXT:output NEXT:afterOutput');
  define('text_prompt_ext','TEXT:string');
  define('lists_sort','LIST:array');
  define('procedures_defnoreturn procedures_defreturn','STACK:functionBody RETURN:result');
  define('procedures_callreturn procedures_callnoreturn','ARG#:argument NEXT:afterCall');
  define('hs_call_result','ARG#:argument');
  function role(type,slot,owner){
    if(type==='hs_unary' && ['sum','min','max'].includes(owner?.getFieldValue('OP')))return 'collection';
    if(type==='hs_listop' && slot==='Y' && owner?.getFieldValue('OP')==='extend')return 'collection';
    const profile=profiles.get(type);
    return profile?.[slot] || profile?.[slot.replace(/\d+$/,'#')];
  }
  return {profile:type=>profiles.has(type),role};
})();
export {HSBlockRoles};

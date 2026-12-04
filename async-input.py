import ast as _hs_ast
import inspect as _hs_inspect

async def _hs_input(prompt=''):
    return str(await _hs_read(str(prompt)))

_hs_tree = _hs_ast.parse(_hs_source)
_hs_names = {n.name for n in _hs_ast.walk(_hs_tree) if isinstance(n, (_hs_ast.FunctionDef, _hs_ast.AsyncFunctionDef))}
# Propagate suspension only through functions that call input or another suspending function.
_hs_async = set()
while True:
    _hs_old = set(_hs_async)
    for _hs_node in _hs_ast.walk(_hs_tree):
        if isinstance(_hs_node, (_hs_ast.FunctionDef, _hs_ast.AsyncFunctionDef)):
            if any(isinstance(c, _hs_ast.Call) and isinstance(c.func, _hs_ast.Name) and c.func.id in (_hs_async | {'input'}) for c in _hs_ast.walk(_hs_node)):
                _hs_async.add(_hs_node.name)
    if _hs_old == _hs_async:
        break

class _HSRewrite(_hs_ast.NodeTransformer):
    def visit_FunctionDef(self, node):
        self.generic_visit(node)
        if node.name in _hs_async:
            return _hs_ast.copy_location(_hs_ast.AsyncFunctionDef(**{f:getattr(node,f) for f in node._fields}),node)
        return node
    def visit_Call(self,node):
        self.generic_visit(node)
        if isinstance(node.func,_hs_ast.Name):
            if node.func.id == 'input':
                node.func.id = '_hs_input'
                return _hs_ast.copy_location(_hs_ast.Await(value=node),node)
            if node.func.id in _hs_async:
                return _hs_ast.copy_location(_hs_ast.Await(value=node),node)
        return node

_hs_tree = _hs_ast.fix_missing_locations(_HSRewrite().visit(_hs_tree))
_hs_compiled = compile(_hs_tree,'<hybrid>','exec',flags=_hs_ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)
_hs_result = eval(_hs_compiled,globals())
if _hs_inspect.isawaitable(_hs_result):
    await _hs_result

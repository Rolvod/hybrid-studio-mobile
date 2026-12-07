// Keep downloaded wheel responses for future fresh workers. The interpreter remains isolated per run.
let routing;
export async function enableWheelDownloads(){
 if(routing)return routing;
 routing=(async()=>{
  const dir=new URL('/python/',self.location.origin);
  const response=await fetch(new URL('wheel-sources.json',dir));
  if(!response.ok)throw Error('Не удалось открыть каталог Python-пакетов');
  const {mirror,remote}=await response.json(),names=new Set(remote);
  const nativeFetch=self.fetch.bind(self);
  self.fetch=async(input,init)=>{
   const url=new URL(input instanceof Request?input.url:input,dir);
   const file=url.pathname.slice(dir.pathname.length);
   const mapped=url.origin===dir.origin&&url.pathname.startsWith(dir.pathname)&&names.has(file);
   if(!mapped && !(url.origin==='https://files.pythonhosted.org'&&url.pathname.endsWith('.whl')))return nativeFetch(input,init);
   const source=mapped?new URL(file,mirror).href:url.href;
   let cache;
   try{cache=await caches.open('hspe-wheels-v1');const hit=await cache.match(source);if(hit)return hit}catch{}
   const result=await nativeFetch(mapped?source:input,init);
   if(result.ok&&cache)try{await cache.put(source,result.clone())}catch{}
   return result;
  };
 })();
 return routing;
}
export async function ensureLibrary(py,library,distribution){
 if(!/^[A-Za-z_]\w*(\.[A-Za-z_]\w*)*$/.test(library))throw Error('Некорректное имя модуля');
 const root=library.split('.')[0];
 const name=distribution||({bs4:'beautifulsoup4',PIL:'pillow',sklearn:'scikit-learn',cv2:'opencv-python',yaml:'pyyaml'}[root]||root);
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name))throw Error('Некорректное имя пакета PyPI');
 py.globals.set('_hs_module',library);
 py.globals.set('_hs_distribution',name);
 if(!py.runPython("import importlib.util\nimportlib.util.find_spec("+JSON.stringify(root)+") is not None")){
  await enableWheelDownloads();
  await py.loadPackage('micropip');
  await py.runPythonAsync('import micropip\nawait micropip.install(_hs_distribution)');
 }
 await py.runPythonAsync("import importlib\nimportlib.import_module(_hs_module)\nNone");
 if(root==='requests'){
  await enableWheelDownloads();
  await py.loadPackage('micropip');
  await py.runPythonAsync("import micropip\nawait micropip.install('pyodide-http')\nimport pyodide_http\npyodide_http.patch_all()");
 }
}

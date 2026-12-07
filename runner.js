import {loadPyodide} from 'pyodide';
import {ensureLibrary} from './python-deps.js';
import {parse} from 'acorn';
import {rewriteJS} from './async-input.js';
import pythonTransform from './async-input.py?raw';
const send=(kind,text)=>postMessage({kind,text});
let pending=null;
function read(prompt=''){return new Promise(resolve=>{pending=resolve;send('input',String(prompt))})}
self.onmessage=async e=>{
 if('input' in e.data){if(pending){const resolve=pending;pending=null;resolve(e.data.input)}return}
 const {lang,code,dependencies=[],installOnly=false}=e.data;
 try{
 if(lang==='python'){
 send('log','Загрузка Python…');
 const py=await loadPyodide({indexURL:new URL('/python/',self.location.origin).href});
 py.setStdout({batched:t=>send('log',t)});py.setStderr({batched:t=>send('log',t)});
 for(const {library,distribution} of dependencies){
  send('log','Подготовка Python-пакета '+(distribution||library)+'…');
  await ensureLibrary(py,library,distribution);
 }
 if(installOnly){send('done','');return}
 send('ready','');
 py.globals.set('_hs_read',read);py.globals.set('_hs_source',code);
 await py.runPythonAsync(pythonTransform);
 }else{
 const out=(...args)=>send('log',args.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(' '));
 const window={alert:out,prompt:read};const console={log:out,error:out,warn:out};
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 await new AsyncFunction('window','console','alert','prompt','_hs_read',rewriteJS(code,parse))(window,console,out,read,read);
 }
 send('done','');
 }catch(e){send('error',String(e))}
};

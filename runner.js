import {loadPyodide} from 'pyodide';
const send=(kind,text)=>postMessage({kind,text});
let buffer=null;
function read(prompt=''){
 if(!buffer)throw Error('Интерактивный ввод недоступен: WebView не поддерживает общую память. Требуется совместимая версия Android WebView.');
 const state=new Int32Array(buffer,0,2);
 Atomics.store(state,0,0);
 send('input',String(prompt));
 while(Atomics.load(state,0)===0)Atomics.wait(state,0,0);
 return new TextDecoder().decode(new Uint8Array(buffer,8,Atomics.load(state,1)));
}
self.onmessage=async e=>{if('input' in e.data)return;const {lang,code}=e.data;buffer=e.data.buffer;try{
 if(lang==='python'){send('log','Загрузка Python…');const py=await loadPyodide({indexURL:new URL('/python/',self.location.origin).href});py.setStdout({batched:t=>send('log',t)});py.setStderr({batched:t=>send('log',t)});py.globals.set('_hs_read',read);await py.runPythonAsync("import builtins\nbuiltins.input = lambda prompt='': _hs_read(str(prompt))");await py.runPythonAsync(code)}
 else{const out=(...args)=>send('log',args.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(' '));const window={alert:out,prompt:read};const console={log:out,error:out,warn:out};new Function('window','console','alert','prompt',code)(window,console,out,read)}
 send('done','')
 }catch(e){send('error',String(e))}};

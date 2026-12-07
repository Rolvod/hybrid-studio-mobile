// Stage commonly used wheels for offline projects; the lock supplied by Pyodide pins hashes.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const dir='dist/python/';
const {packages,info}=JSON.parse(await readFile(dir+'pyodide-lock.json','utf8'));
const mirror='https://cdn.jsdelivr.net/pyodide/v'+info.version+'/full/';
const staged=new Set();
async function stage(name){
 if(staged.has(name)||!packages[name])return;
 staged.add(name);
 const pkg=packages[name];
 for(const dep of pkg.depends)await stage(dep);
 const file=dir+pkg.file_name;
 execFileSync('curl',['--fail','--silent','--show-error','--location','--retry','3','--output',file,mirror+pkg.file_name]);
 const hash=createHash('sha256').update(await readFile(file)).digest('hex');
 if(hash!==pkg.sha256)throw Error('Bad wheel checksum: '+name);
}
for(const name of ['micropip','requests','beautifulsoup4','pyodide-http'])await stage(name);
await writeFile(dir+'wheel-sources.json',JSON.stringify({mirror,remote:Object.values(packages).filter(p=>!staged.has(p.name.toLowerCase())).map(p=>p.file_name)}));

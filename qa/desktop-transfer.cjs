// Optional cross-edition check: node qa/desktop-transfer.cjs /path/to/hybrid-studio [mobile-export-directory]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const desktop=path.resolve(process.argv[2]);
for(const [lang,file,p] of [['python','index.html','hs_'],['javascript','javascript.html','js_']]){
  const dom=new JSDOM(fs.readFileSync(path.join(desktop,file),'utf8'),{url:'https://desktop.local',runScripts:'outside-only'});
  const w=dom.window;
  try{
    for(const script of w.document.querySelectorAll('script[src]')){
      const name=script.getAttribute('src');
      let code=fs.readFileSync(path.join(desktop,name),'utf8');
      const entry=['editor.js','javascript.js'].includes(name);
      if(entry)code=code.split(/const ws=(?:Blockly|B)\.inject\(/)[0];
      w.eval(code);
      if(entry)break;
    }
    const B=w.Blockly,ws=new B.Workspace(),gen=w[lang][lang+'Generator'];
    const cls=ws.newBlock(p+'oop_class','demo-class'),ctor=ws.newBlock(p+'oop_constructor','demo-ctor');
    ctor.setFieldValue('name','PARAMS');cls.setFieldValue('Player','NAME');
    cls.getInput('BODY').connection.connect(ctor.previousConnection);
    const header=lang==='python'?{version:2}:{version:3,language:lang};
    const filePath=path.join(__dirname,lang+'.hybrid.json');
    const fixture={...header,workspace:B.serialization.workspaces.save(ws)};
    if(!fs.existsSync(filePath))fs.writeFileSync(filePath,JSON.stringify(fixture,null,2)+'\n');
    const load=f=>B.serialization.workspaces.load(JSON.parse(fs.readFileSync(f,'utf8')).workspace,ws);
    load(filePath);
    assert.match(gen.workspaceToCode(ws),/class Player/);
    if(process.argv[3]){
      load(path.join(process.argv[3],lang+'-mobile.hybrid.json'));
      assert.match(gen.workspaceToCode(ws),lang==='python'?/self\.name = name/:/this\.name = name/);
    }
    ws.dispose();
    console.log('Desktop transfer OK:',lang);
  }finally{w.close()}
}

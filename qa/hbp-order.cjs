const assert=require('node:assert/strict');
const H=require('../packs.js');
const type=(id,fn,extra={})=>({id,function:fn,parameters:[],returns:'any',...extra});
function check(pack,expected){
 const before=JSON.stringify(pack),specs=[];
 const B={Blocks:{},defineBlocksWithJsonArray(ds){for(const d of ds)this.Blocks[d.type]=d}};
 const contents=H.register(pack,B,{forBlock:{}},{},specs,{_meta:{name:'Пакет'}});
 assert.deepEqual(contents.map(b=>b.type),expected.map(id=>'hbp_demo_'+id));
 assert.deepEqual(specs.map(s=>s.type),contents.map(b=>b.type));
 assert.equal(JSON.stringify(pack),before);
}
const pack={format:'hybrid-block-pack',version:1,id:'demo',language:'python',library:'requests',blocks:[
 type('post','requests.post'),type('text','text',{kind:'property',receiverType:'requests.Response'}),type('download','requests.get')
]};
check(pack,['download','text','post']);
check({...pack,startWith:['post']},['post','download','text']);
assert.throws(()=>H.validate({...pack,startWith:['missing']}));
assert.throws(()=>H.validate({...pack,startWith:['post','post']}));
check({...pack,library:'bs4',blocks:[type('lookup','select_one',{kind:'method',receiverType:'BeautifulSoup'}),type('parse','bs4.BeautifulSoup')]},['parse','lookup']);
check({...pack,language:'javascript',library:'demo',blocks:[
 type('read','read',{kind:'method',receiverType:'Client'}),type('ping','demo.ping'),type('time','demo.time'),type('open','demo.open',{resultType:'Client'})
]},['open','ping','time','read']);
console.log('HBP starter ordering: toolbox, catalog, author overrides, legacy packs and stable ties OK');

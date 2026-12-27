const {test}=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events'),vm=require('node:vm'),fs=require('node:fs'),{webcrypto}=require('node:crypto');
const script=fs.readFileSync(require('node:path').join(__dirname,'online.js'),'utf8');
test('room encryption and online invitation protocol',async()=>{
 const clients=new Set(),published=[];
 class Client extends EventEmitter{
  constructor(){super();this.connected=false;setImmediate(()=>{this.connected=true;this.emit('connect');});}
  subscribe(topic,opts,cb){this.topic=topic;clients.add(this);setImmediate(()=>cb(null));}
  publish(topic,payload,opts,cb){published.push(payload);for(const c of clients)if(c.topic===topic&&c.connected)setImmediate(()=>c.emit('message',topic,Buffer.from(payload)));if(cb)setImmediate(()=>cb(null));}
  end(){this.connected=false;clients.delete(this);this.emit('close');}
 }
 function context(){const x={crypto:webcrypto,TextEncoder,TextDecoder,btoa,atob,URL,URLSearchParams,setTimeout,clearTimeout,setInterval,clearInterval,mqtt:{connect:()=>new Client()}};vm.createContext(x);vm.runInContext(script,x);return x.GridOnline;}
 const h=context(),g=context();let code,hostConnected=false,guestConnected=false,hostData,guestData,hostErr,guestErr;
 const host=new h.Room({status:()=>{},invite:id=>{code=id;},connected:()=>{hostConnected=true;host.send({type:'state',board:['X',null]});},data:d=>{hostData=d;},error:e=>{hostErr=e;}});
 const guest=new g.Room({status:()=>{},invite:()=>{},connected:()=>{guestConnected=true;guest.send({type:'move',index:4});},data:d=>{guestData=d;},error:e=>{guestErr=e;}});
 const wait=async fn=>{for(let i=0;i<100&&!fn();i++)await new Promise(r=>setTimeout(r,10));assert.ok(fn());};
 try{
  await host.create();await wait(()=>code);assert.match(code,/^gridclash-0-[0-9a-f]{64}$/);assert.equal(g.parseRoom('https://example.com/#room='+code),code);
  await guest.join(code);await wait(()=>hostConnected&&guestConnected&&hostData&&guestData);assert.equal(hostData.index,4);assert.equal(guestData.board[0],'X');
  assert.ok(published.every(p=>!p.includes('"board"')&&!p.includes('"move"')&&JSON.parse(p).ct));
  guest.close();await wait(()=>hostErr);assert.match(hostErr,/saiu/);assert.equal(guestErr,undefined);
 }finally{host.close(false);guest.close(false);}
});

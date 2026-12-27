/* Grid Clash online: encrypted MQTT 3.1.1 messages over a public WSS broker.
   No player names, login or personal information are transmitted. */
(function(root){
  'use strict';
  const pattern=/^gridclash-[01]-[0-9a-f]{64}$/;
  const randomHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('');
  const roomCode=()=> 'gridclash-0-'+randomHex(32);
  function parseRoom(value){
    try{const u=new URL(value);value=new URLSearchParams(u.hash.slice(1)).get('room')||u.searchParams.get('room')||value;}catch{}
    value=value.trim();return pattern.test(value)?value:null;
  }
  const enc=new TextEncoder(),dec=new TextDecoder();
  const hexBytes=s=>Uint8Array.from(s.match(/../g),v=>parseInt(v,16));
  const b64=bytes=>btoa(String.fromCharCode(...bytes));
  const unb64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
  let loading;
  function loadMqtt(){
    if(root.mqtt?.connect)return Promise.resolve(root.mqtt);
    if(!loading)loading=new Promise((resolve,reject)=>{
      const s=document.createElement('script');s.src='https://unpkg.com/mqtt@5.10.4/dist/mqtt.min.js';s.async=true;
      const timer=setTimeout(()=>{s.remove();reject(new Error('Tempo esgotado ao carregar a conexão.'));},12000);
      s.onload=()=>{clearTimeout(timer);root.mqtt?.connect?resolve(root.mqtt):reject(new Error('Biblioteca de conexão indisponível.'));};
      s.onerror=()=>{clearTimeout(timer);s.remove();reject(new Error('Não foi possível carregar o serviço de conexão.'));};
      document.head.append(s);
    }).catch(e=>{loading=null;throw e;});
    return loading;
  }
  class Room{
    constructor(callbacks){
      this.callbacks=callbacks;this.client=null;this.connected=false;this.closed=false;this.timer=null;
      this.heart=null;this.remote=null;this.self=randomHex(12);this.out=Promise.resolve();this.in=Promise.resolve();this.last=0;this.key=null;this.topic=null;this.host=false;
    }
    status(message){if(!this.closed)this.callbacks.status(message);}
    fail(message){if(this.closed)return;this.close(false);this.callbacks.error(message);}
    async create(){await this.initialize(roomCode(),true);}
    async join(code){await this.initialize(code,false);}
    async initialize(code,isHost){
      this.host=isHost;this.status('Conectando ao serviço de salas…');
      let mqtt;try{mqtt=await loadMqtt();this.key=await crypto.subtle.importKey('raw',hexBytes(code.slice(-32)),{name:'AES-GCM'},false,['encrypt','decrypt']);}
      catch(e){this.fail(e.message||'Conexão indisponível.');return;}
      if(this.closed)return;
      this.topic='gridclash/arcade/v2/'+code.slice(-64,-32);
      const servers=['wss://broker.emqx.io:8084/mqtt','wss://test.mosquitto.org:8081/mqtt'];
      const indices=isHost?[0,1]:[Number(code[10])];
      for(const index of indices){
        const endpoint=servers[index];
        if(this.closed)return;
        try{await this.connectBroker(mqtt,endpoint);code=code.replace(/^gridclash-[01]-/,'gridclash-'+index+'-');break;}
        catch{if(this.client)this.client.end(true);this.client=null;}
      }
      if(this.closed)return;
      if(!this.client?.connected){this.fail('Serviço de salas indisponível. Verifique a conexão e tente novamente.');return;}
      this.client.on('message',(_,payload)=>{this.in=this.in.then(()=>this.receive(payload)).catch(()=>{});});
      this.client.on('close',()=>this.fail('Conexão interrompida. Crie uma nova sala.'));
      this.client.on('error',()=>this.fail('Conexão com o serviço de salas interrompida.'));
      if(isHost){this.status('Sala criada. Envie o link e aguarde o segundo jogador.');this.callbacks.invite(code);}
      else{
        this.status('Entrando na sala do anfitrião…');this.publish({type:'hello'});
        this.timer=setTimeout(()=>this.fail('Sala não encontrada. Mantenha o anfitrião com o jogo aberto.'),18000);
      }
    }
    connectBroker(mqtt,endpoint){
      return new Promise((resolve,reject)=>{
        const c=mqtt.connect(endpoint,{clientId:'gc_'+this.self,clean:true,reconnectPeriod:0,connectTimeout:7000,keepalive:15,protocolVersion:4});
        this.client=c;c.on('error',()=>{});let done=false;
        const finish=(err)=>{if(done)return;done=true;clearTimeout(timer);c.removeListener('error',onError);c.removeListener('close',onClose);if(err)reject(err);else resolve();};
        const onError=err=>finish(err),onClose=()=>finish(new Error('Fechado'));
        const timer=setTimeout(()=>finish(new Error('Tempo esgotado')),8500);
        c.once('error',onError);c.once('close',onClose);
        c.once('connect',()=>c.subscribe(this.topic,{qos:1},err=>finish(err)));
      });
    }
    async receive(payload){
      if(this.closed)return;
      let envelope;try{envelope=JSON.parse(payload.toString());if(typeof envelope.iv!=='string'||typeof envelope.ct!=='string'||envelope.ct.length>10000)return;
        const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(envelope.iv)},this.key,unb64(envelope.ct));envelope=JSON.parse(dec.decode(raw));
      }catch{return;}
      if(!envelope||envelope.from===this.self||!envelope.data||typeof envelope.from!=='string'||!/^[0-9a-f]{24}$/.test(envelope.from)||envelope.to&&envelope.to!==this.self)return;
      const {from,data}=envelope;
      if(this.host&&data.type==='hello'){
        if(this.remote&&from!==this.remote){this.publish({type:'full'},from);return;}
        this.remote=from;this.publish({type:'welcome'},from);this.start();return;
      }
      if(!this.host&&data.type==='welcome'&&!this.connected){this.remote=from;this.start();return;}
      if(!this.host&&data.type==='full'&&!this.connected){this.fail('Esta sala já tem dois jogadores.');return;}
      if(!this.connected||from!==this.remote)return;
      this.last=Date.now();
      if(data.type==='bye'){this.fail('O outro jogador saiu. Crie uma nova sala para continuar.');return;}
      if(data.type!=='ping'&&data.type!=='hello'&&data.type!=='welcome')this.callbacks.data(data);
    }
    start(){
      if(this.connected)return;
      clearTimeout(this.timer);this.connected=true;this.last=Date.now();this.status('Conectado! O duelo começou.');this.callbacks.connected();
      this.heart=setInterval(()=>{if(Date.now()-this.last>45000){this.fail('O outro jogador desconectou. Crie uma nova sala.');return;}this.publish({type:'ping'},this.remote);},12000);
    }
    publish(data,to=null){
      if(this.closed||!this.client?.connected||!this.key)return false;
      const client=this.client,key=this.key,topic=this.topic;
      this.out=this.out.then(async()=>{
        if(!client.connected)return;
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify({from:this.self,to,data})));
        const body=JSON.stringify({iv:b64(iv),ct:b64(new Uint8Array(encrypted))});
        client.publish(topic,body,{qos:1,retain:false},err=>{if(err&&!this.closed)this.fail('Falha ao enviar a jogada.');});
      }).catch(()=>{if(!this.closed)this.fail('Falha ao enviar a jogada.');});
      return true;
    }
    send(data){return this.connected&&this.publish(data,this.remote);}
    close(notify=true){
      if(this.closed)return;
      if(notify&&this.connected)this.publish({type:'bye'},this.remote);
      this.closed=true;this.connected=false;clearTimeout(this.timer);clearInterval(this.heart);
      const c=this.client;if(c)this.out.finally(()=>c.end(false));
    }
  }
  root.GridOnline={Room,parseRoom};
})(globalThis);

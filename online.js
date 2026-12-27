/* WebRTC transport via PeerJS Cloud signaling. No account or game database required. */
(function(root){
  'use strict';
  const PREFIX='gridclash-';
  const pattern=/^gridclash-[0-9a-f]{32}$/;
  const roomCode=()=>PREFIX+Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  function parseRoom(value){
    try{value=new URL(value).searchParams.get('room')||value;}catch{}
    value=value.trim();return pattern.test(value)?value:null;
  }
  let loading;
  function loadPeer(){
    if(root.Peer)return Promise.resolve(root.Peer);
    if(!loading)loading=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';script.async=true;
      const timer=setTimeout(()=>{script.remove();reject(new Error('Tempo esgotado ao carregar a conexão.'));},12000);
      script.onload=()=>{clearTimeout(timer);root.Peer?resolve(root.Peer):reject(new Error('Biblioteca de conexão indisponível.'));};
      script.onerror=()=>{clearTimeout(timer);script.remove();reject(new Error('Não foi possível carregar o serviço de conexão.'));};
      document.head.append(script);
    }).catch(e=>{loading=null;throw e;});
    return loading;
  }
  class Room{
    constructor(callbacks){this.callbacks=callbacks;this.peer=null;this.connection=null;this.connected=false;this.closed=false;this.timer=null;}
    status(message){if(!this.closed)this.callbacks.status(message);}
    fail(message){if(this.closed)return;this.close();this.callbacks.error(message);}
    async create(){const id=roomCode();await this.initialize(id,null);return id;}
    async join(id){await this.initialize(null,id);}
    async initialize(id,target){
      this.status('Conectando ao serviço de salas…');
      let Peer;try{Peer=await loadPeer();}catch(e){this.fail(e.message);return;}
      if(this.closed)return;
      try{this.peer=id?new Peer(id):new Peer();}catch{this.fail('Não foi possível iniciar o WebRTC.');return;}
      this.timer=setTimeout(()=>this.fail('Tempo de conexão esgotado. Verifique a internet e tente outra sala.'),25000);
      this.peer.on('open',()=>{
        if(this.closed)return;
        if(id){clearTimeout(this.timer);this.status('Sala criada. Envie o link e aguarde o segundo jogador.');this.callbacks.invite(id);}
        else{this.status('Entrando na sala do anfitrião…');this.attach(this.peer.connect(target,{reliable:true,serialization:'json'}));}
      });
      this.peer.on('connection',conn=>{if(!id||this.connection){conn.on('open',()=>{conn.send({type:'full'});conn.close();});return;}this.attach(conn);});
      this.peer.on('error',err=>{const msg=err?.type==='peer-unavailable'?'Sala não encontrada. O anfitrião deve estar com o jogo aberto.':'Falha no serviço de salas. Verifique a rede e tente novamente.';this.fail(msg);});
      this.peer.on('disconnected',()=>{if(!this.connected)this.fail('Serviço de salas desconectado. Tente novamente.');});
    }
    attach(conn){
      this.connection=conn;clearTimeout(this.timer);
      this.timer=setTimeout(()=>this.fail('Não foi possível estabelecer a conexão direta. Tente outra rede ou outra sala.'),25000);
      conn.on('open',()=>{if(this.closed)return;clearTimeout(this.timer);this.connected=true;this.status('Conectado! O duelo começou.');this.callbacks.connected();});
      conn.on('data',data=>{if(this.closed||!data||typeof data!=='object')return;if(data.type==='full'){this.fail('Esta sala já tem dois jogadores.');return;}this.callbacks.data(data);});
      conn.on('close',()=>{if(!this.closed)this.fail('O outro jogador saiu. Crie uma nova sala para continuar.');});
      conn.on('error',()=>this.fail('Conexão interrompida. Crie uma nova sala.'));
    }
    send(data){if(this.connected&&!this.closed&&this.connection?.open){try{this.connection.send(data);return true;}catch{this.fail('A conexão foi interrompida.');}}return false;}
    close(){this.closed=true;this.connected=false;clearTimeout(this.timer);if(this.connection)this.connection.close();if(this.peer)this.peer.destroy();}
  }
  root.GridOnline={Room,parseRoom};
})(globalThis);

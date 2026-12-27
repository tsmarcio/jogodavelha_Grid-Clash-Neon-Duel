/* Local demo profiles. Password verification uses PBKDF2; this is not server authentication. */
(function(root,factory){
  const create=factory();
  if(typeof module==='object'&&module.exports)module.exports=create;
  else root.GridProfiles=create({storage:root.localStorage,session:root.sessionStorage,crypto:root.crypto});
})(globalThis,function(){
  'use strict';
  const PREFIX='grid-clash-profile-v1:',SESSION='grid-clash-profile-active-v1';
  const rounds=()=>({X:0,O:0,draw:0});
  const totals=()=>({wins:0,losses:0,draws:0,played:0});
  const validName=v=>typeof v==='string'&&/^[a-z0-9._-]{3,24}$/.test(v);
  const normalize=v=>String(v??'').trim().toLowerCase();
  const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
  const score=v=>({X:count(v?.X),O:count(v?.O),draw:count(v?.draw)});
  const history=v=>({wins:count(v?.wins),losses:count(v?.losses),draws:count(v?.draws),played:count(v?.played)});
  const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
  const fromHex=v=>Uint8Array.from(v.match(/../g),x=>parseInt(x,16));
  return function makeProfiles({storage,session,crypto}){
    const encoder=new TextEncoder();
    function get(name){
      if(!validName(name))return null;
      const raw=storage.getItem(PREFIX+name);
      if(!raw)return null;
      let p;try{p=JSON.parse(raw);}catch{return null;}
      if(p?.name!==name||!/^[0-9a-f]{32}$/.test(p.salt)||!/^[0-9a-f]{64}$/.test(p.hash))return null;
      return {name:p.name,salt:p.salt,hash:p.hash,score:score(p.score),history:history(p.history)};
    }
    function write(p){storage.setItem(PREFIX+p.name,JSON.stringify(p));}
    function check(name,password){
      name=normalize(name);
      if(!validName(name))throw new Error('Usuário: use 3 a 24 letras, números, ponto, hífen ou underline.');
      if(typeof password!=='string'||password.length<6||password.length>64)throw new Error('Senha: use de 6 a 64 caracteres.');
      if(!crypto?.subtle)throw new Error('O login exige uma página HTTPS ou localhost.');
      return name;
    }
    async function derive(password,salt){
      const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
      return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:fromHex(salt),iterations:210000},material,256));
    }
    function publicProfile(p){return p?{name:p.name,score:{...p.score},history:{...p.history}}:null;}
    async function register(name,password,activate=true){
      name=check(name,password);if(get(name))throw new Error('Este usuário já existe neste navegador.');
      const salt=hex(crypto.getRandomValues(new Uint8Array(16))),hash=await derive(password,salt);
      if(get(name))throw new Error('Este usuário já existe neste navegador.');
      const p={name,salt,hash,score:rounds(),history:totals()};write(p);
      if(activate)setCurrent(name);return publicProfile(p);
    }
    async function login(name,password,activate=true){
      name=check(name,password);const p=get(name);
      if(!p||await derive(password,p.salt)!==p.hash)throw new Error('Usuário ou senha incorretos neste navegador.');
      if(activate)setCurrent(name);return publicProfile(p);
    }
    function setCurrent(name){if(!get(name))throw new Error('Perfil não encontrado.');session.setItem(SESSION,name);}
    function logout(){session.removeItem(SESSION);}
    function current(){try{return publicProfile(get(session.getItem(SESSION)));}catch{return null;}}
    function saveScore(name,value){
      const p=get(name);if(!p)throw new Error('Perfil não encontrado.');
      const next=score(value);if(JSON.stringify(next)!==JSON.stringify(p.score)){p.score=next;write(p);}return publicProfile(p);
    }
    function addResult(name,kind){
      if(!['win','loss','draw'].includes(kind))throw new Error('Resultado inválido.');
      const p=get(name);if(!p)throw new Error('Perfil não encontrado.');
      const key={win:'wins',loss:'losses',draw:'draws'}[kind];p.history[key]++;p.history.played++;write(p);return publicProfile(p);
    }
    return {register,login,setCurrent,logout,current,saveScore,addResult};
  };
});

/* Temporary player profiles: no authentication server, and no password storage. */
(function(root,factory){
  const create=factory();
  if(typeof module==='object'&&module.exports)module.exports=create;
  else {
    let storage;try{storage=root.sessionStorage;}catch{}
    root.GridProfiles=create({storage});
  }
})(globalThis,function(){
  'use strict';
  const KEY='grid-clash-session-player-v2';
  const rounds=()=>({X:0,O:0,draw:0});
  const totals=()=>({wins:0,losses:0,draws:0,played:0});
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const score=v=>({X:count(v?.X),O:count(v?.O),draw:count(v?.draw)});
  const history=v=>({wins:count(v?.wins),losses:count(v?.losses),draws:count(v?.draws),played:count(v?.played)});
  const copy=p=>p?{name:p.name,score:{...p.score},history:{...p.history}}:null;
  return function makeProfiles({storage}={}){
    let active=null;
    try{const raw=JSON.parse(storage?.getItem(KEY)||'null');if(typeof raw?.name==='string'&&raw.name.trim()&&raw.name.length<=32)active={name:raw.name,score:score(raw.score),history:history(raw.history)};}catch{}
    function persist(){try{if(active)storage?.setItem(KEY,JSON.stringify(active));else storage?.removeItem(KEY);}catch{}}
    function login(name,password){
      name=String(name??'').trim();
      if(!name||name.length>32)throw new Error('Digite um nome de até 32 caracteres.');
      if(typeof password!=='string'||!password.trim())throw new Error('Digite qualquer senha de demonstração.');
      // The password is just a demo form field. It is never stored, transmitted or verified.
      if(active?.name!==name)active={name,score:rounds(),history:totals()};
      persist();return copy(active);
    }
    function current(){return copy(active);}
    function logout(){active=null;persist();}
    function requireActive(name){if(!active||active.name!==name)throw new Error('Sessão de jogador não encontrada.');}
    function saveScore(name,value){requireActive(name);const next=score(value);if(JSON.stringify(next)!==JSON.stringify(active.score)){active.score=next;persist();}return copy(active);}
    function addResult(name,kind){
      requireActive(name);
      if(!['win','loss','draw'].includes(kind))throw new Error('Resultado inválido.');
      const key={win:'wins',loss:'losses',draw:'draws'}[kind];active.history[key]++;active.history.played++;persist();return copy(active);
    }
    return {login,current,logout,saveScore,addResult};
  };
});

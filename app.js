'use strict';
const {empty,result,play,chooseMove}=GridClash;
const $=s=>document.querySelector(s);
const cells=[...document.querySelectorAll('.cell')];
const mode=$('#mode'),difficulty=$('#difficulty');
const names={X:'VEX',O:'KNOX'};
let board=empty(),turn='X',round=1,finished=false,pending=null,session=0;
let activeProfile=GridProfiles.current();
function readGuestScore(){try{const saved=JSON.parse(localStorage.getItem('grid-clash-scores')||'null');if(saved&&['X','O','draw'].every(k=>Number.isSafeInteger(saved[k])&&saved[k]>=0))return saved;}catch{}return {X:0,O:0,draw:0};}
let localScores=activeProfile?{...activeProfile.score}:readGuestScore(),scores=localScores,room=null,role=null,onlineReady=false,waitingAck=false,seq=0,lastSeq=-1;
const pad=n=>String(n).padStart(2,'0');
const online=()=>mode.value==='online';
const myMark=()=>role==='host'?'X':role==='guest'?'O':null;
function score(){
  for(const [mark,id] of [['X','x'],['O','o'],['draw','draw']])$('#score-'+id).textContent=pad(scores[mark]);
  if(!online())try{if(activeProfile){activeProfile=GridProfiles.saveScore(activeProfile.name,scores);}else localStorage.setItem('grid-clash-scores',JSON.stringify(scores));}catch{profileMessage('Não foi possível salvar o placar neste navegador.');}
  renderProfile();
}
function profileMessage(message){$('#profile-message').textContent=message;}
function renderProfile(){
  const logged=Boolean(activeProfile);$('#profile-auth').hidden=logged;$('#profile-dashboard').hidden=!logged;
  const trigger=$('#profile-toggle');trigger.textContent=logged?'👤 '+activeProfile.name+' · Meu score':'👤 Entrar';trigger.title=logged?'Abrir histórico do perfil':'Iniciar sessão temporária';
  if(logged){$('#profile-name').textContent=activeProfile.name;for(const key of ['played','wins','losses','draws'])$('#profile-'+key).textContent=pad(activeProfile.history[key]);}
}
function recordOutcome(outcome){
  if(!activeProfile||!outcome)return;
  const mark=online()?myMark():'X';
  if(!mark)return;
  const kind=outcome.winner==='draw'?'draw':outcome.winner===mark?'win':'loss';
  try{activeProfile=GridProfiles.addResult(activeProfile.name,kind);profileMessage('Resultado salvo no seu histórico.');}catch{profileMessage('Não foi possível salvar o resultado neste navegador.');}
}
function applyProfile(profile){
  activeProfile=profile;localScores=profile?{...profile.score}:readGuestScore();
  if(!online()){scores=localScores;round=1;restart();}
  else renderProfile();
}
function profileAuth(){
  if(!$('#profile-form').reportValidity())return;
  const user=$('#profile-user'),password=$('#profile-password');
  try{
    const profile=GridProfiles.login(user.value,password.value);applyProfile(profile);
    profileMessage('Pronto, '+profile.name+'! Escolha a CPU ou copie o link do duelo para convidar um amigo.');
  }catch(e){profileMessage(e.message||'Não foi possível iniciar a sessão.');}
  finally{password.value='';}
}
function toggleProfile(open){$('#profile-panel').hidden=!open;$('#profile-toggle').setAttribute('aria-expanded',String(open));if(open)renderProfile();}
$('#profile-toggle').addEventListener('click',()=>toggleProfile($('#profile-panel').hidden));
$('#profile-close').addEventListener('click',()=>toggleProfile(false));
$('#profile-form').addEventListener('submit',e=>{e.preventDefault();profileAuth();});
$('#profile-logout').addEventListener('click',()=>{try{GridProfiles.logout();applyProfile(null);profileMessage('Você saiu da sessão. Entre novamente com qualquer nome e senha.');}catch{profileMessage('Não foi possível sair do perfil.');}});

function presentOutcome(outcome){
  if(!outcome){$('#victory').hidden=true;return;}
  $('#victory').hidden=false;
  $('#victory-title').textContent=outcome.winner==='draw'?'EMPATE!':names[outcome.winner]+' WINS!';
  $('#victory-sub').textContent=outcome.winner==='draw'?'ROUND SEM VENCEDOR':'K.O. • TRÊS EM LINHA';
  $('#status').textContent=outcome.winner==='draw'?'Empate! O tabuleiro está completo.':names[outcome.winner]+' venceu o round.';
}
function render(){
  const outcome=result(board),cpu=mode.value==='cpu',net=online(),waiting=cpu&&turn==='O'&&!finished;
  const blocked=net&&(!onlineReady||turn!==myMark()||waitingAck);
  cells.forEach((cell,i)=>{
    const mark=board[i];cell.disabled=Boolean(mark)||finished||waiting||blocked;
    cell.classList.toggle('win',Boolean(outcome?.line.includes(i)));
    if(mark){cell.dataset.mark=mark;cell.firstElementChild.textContent=mark;cell.setAttribute('aria-label','Casa '+(i+1)+': '+names[mark]+' ('+mark+')');}
    else{delete cell.dataset.mark;cell.firstElementChild.textContent=pad(i+1);cell.setAttribute('aria-label','Casa '+(i+1)+': vazia');}
  });
  $('#fighter-x').classList.toggle('active',!finished&&turn==='X'&&(!net||onlineReady));
  $('#fighter-o').classList.toggle('active',!finished&&turn==='O'&&(!net||onlineReady));
  $('#turn-label').textContent=net&&!onlineReady?'AGUARDANDO CONEXÃO':finished?'ROUND ENCERRADO':waiting?'CPU JOGANDO':'VEZ DE '+names[turn];
  $('#turn-label').parentElement.style.color=turn==='X'?'var(--cyan)':'var(--red)';
  $('#mode-label').textContent=net?'ONLINE':cpu?'VS CPU':'P1 VS P2';
  $('#p2-label').textContent=cpu?'CPU':'P2';$('#opponent-label').textContent=net?(role==='guest'?'VOCÊ · ONLINE':'CONVIDADO'):cpu?'COMPUTADOR':'JOGADOR 2';
  $('#fighter-x .tag').textContent=net?(role==='host'?'VOCÊ · ANFITRIÃO':'ANFITRIÃO'):'JOGADOR 1';
  difficulty.disabled=!cpu;$('#round').textContent=pad(round);
  const marks=board.reduce((a,m)=>(m&&(a[m]++),a),{X:0,O:0});
  $('#fighter-x .health div').style.width=Math.max(12,100-marks.O*14)+'%';$('#fighter-o .health div').style.width=Math.max(12,100-marks.X*14)+'%';
  if(!finished)$('#status').textContent=net?(!onlineReady?'Crie ou entre em uma sala para iniciar.':blocked?'Aguardando o movimento do adversário…':'Sua vez! Escolha uma casa vazia.'):waiting?'Knox está preparando o próximo movimento…':names[turn]+': escolha uma casa vazia.';
  const controlsLocked=net&&(!onlineReady||role!=='host');
  $('#restart').disabled=controlsLocked;$('#next-round').disabled=controlsLocked;$('#reset-score').disabled=controlsLocked;
  $('#next-round').firstChild.textContent=net&&role==='guest'?'AGUARDE O ANFITRIÃO ':'PRÓXIMO ROUND ';
  presentOutcome(outcome);score();
}
function move(index){
  if(finished)return false;const next=play(board,index,turn);if(!next)return false;board=next;
  const outcome=result(board);
  if(outcome){finished=true;scores[outcome.winner]++;recordOutcome(outcome);render();return true;}
  turn=turn==='X'?'O':'X';render();
  if(mode.value==='cpu'&&turn==='O'){
    const id=session;pending=setTimeout(()=>{pending=null;if(id!==session||finished||turn!=='O'||mode.value!=='cpu')return;const i=chooseMove(board,difficulty.value);if(i!==null)move(i);},480);
  }
  return true;
}
function restart(advance=false){
  session++;clearTimeout(pending);pending=null;board=empty();turn='X';finished=false;waitingAck=false;if(advance)round++;render();
}
function sendState(){if(role==='host'&&onlineReady)room.send({type:'state',seq:++seq,board:[...board],turn,round,scores:{...scores},finished});}
function validState(s){
  if(!Number.isSafeInteger(s.seq)||s.seq<=lastSeq||!Array.isArray(s.board)||s.board.length!==9||!s.board.every(v=>v===null||v==='X'||v==='O')||!['X','O'].includes(s.turn)||!Number.isSafeInteger(s.round)||s.round<1||typeof s.finished!=='boolean'||!s.scores||!['X','O','draw'].every(k=>Number.isSafeInteger(s.scores[k])&&s.scores[k]>=0))return false;
  const x=s.board.filter(v=>v==='X').length,o=s.board.filter(v=>v==='O').length;
  return (x===o||x===o+1)&&Boolean(result(s.board))===s.finished;
}
function userMove(i){
  if(mode.value==='cpu'&&turn==='O')return;
  if(online()){
    if(!onlineReady||finished||turn!==myMark()||waitingAck||!play(board,i,turn))return;
    if(role==='guest'){waitingAck=true;if(!room.send({type:'move',index:i,seq:lastSeq}))waitingAck=false;render();return;}
    if(move(i))sendState();return;
  }
  move(i);
}
function status(message){$('#online-status').textContent=message;}
let pendingInviteCopy=false;
function updateInviteButton(){
  const button=$('#quick-invite'),creating=role==='host'&&room&&!room.closed&&!$('#invite-link').value;
  button.disabled=Boolean(creating||(role==='guest'&&room&&!room.closed));
  button.textContent=creating?'⏳ Criando sala…':'🔗 Copiar link do duelo';
  button.title=role==='guest'&&room&&!room.closed?'Você entrou como convidado. Saia da sala para criar outra.':'Criar uma sala ou copiar o convite existente';
}
async function copyDuelInvite(){
  const input=$('#invite-link');if(!input.value)return;
  let copied=false;
  try{await navigator.clipboard.writeText(input.value);copied=true;}catch{
    input.focus();input.select();try{copied=document.execCommand('copy');}catch{}
  }
  status(copied?(onlineReady?'Link copiado!':'Link copiado! Envie pelo WhatsApp, e-mail ou onde quiser e aguarde o adversário.'):'Link pronto. Selecione e copie o endereço ou clique em Copiar link novamente.');
}
function quickInvite(){
  if(role==='host'&&room&&!room.closed&&$('#invite-link').value){copyDuelInvite();return;}
  if(!online()){mode.value='online';setMode();}
  openRoom('host',null,true);
}

function resetLobby(){ $('#invite').hidden=true;$('#invite-link').value='';$('#create-room').disabled=false;$('#join-room').disabled=false;$('#join-code').disabled=false;updateInviteButton(); }
function clearInviteURL(){const u=new URL(location.href);const h=new URLSearchParams(u.hash.slice(1));if(h.has('room')||u.searchParams.has('room')){h.delete('room');u.hash=h.toString();u.searchParams.delete('room');history.replaceState(null,'',u);}}
function leaveRoom(clear=false){
  if(room)room.close();room=null;role=null;pendingInviteCopy=false;onlineReady=false;waitingAck=false;lastSeq=-1;seq=0;resetLobby();if(clear)clearInviteURL();
}
function openRoom(kind,code,copyWhenReady=false){
  leaveRoom(false);role=kind;pendingInviteCopy=copyWhenReady;scores={X:0,O:0,draw:0};round=1;restart();
  $('#create-room').disabled=true;$('#join-room').disabled=true;$('#join-code').disabled=true;
  const current=new GridOnline.Room({
    status:msg=>{if(room===current)status(msg);},
    invite:id=>{if(room!==current)return;const link=new URL(location.href);link.hash=new URLSearchParams({room:id}).toString();$('#invite-link').value=link.href;$('#invite').hidden=false;updateInviteButton();if(pendingInviteCopy){pendingInviteCopy=false;copyDuelInvite();}},
    connected:()=>{if(room!==current)return;onlineReady=true;render();if(role==='host')sendState();},
    error:msg=>{if(room!==current)return;onlineReady=false;waitingAck=false;pendingInviteCopy=false;resetLobby();status(msg);render();},
    data:data=>{
      if(room!==current||!onlineReady)return;
      if(role==='host'&&data.type==='move'){
        if(!finished&&turn==='O'&&data.seq===seq&&move(data.index))sendState();
      }else if(role==='guest'&&data.type==='state'&&validState(data)){
        const newlyFinished=data.finished&&(!finished||data.round!==round);lastSeq=data.seq;board=data.board;turn=data.turn;round=data.round;scores=data.scores;finished=data.finished;waitingAck=false;if(newlyFinished)recordOutcome(result(board));render();
      }
    }
  });
  room=current;updateInviteButton();if(kind==='host')current.create();else current.join(code);
}
function setMode(){
  leaveRoom(true);$('#online-lobby').hidden=!online();
  scores=online()?{X:0,O:0,draw:0}:localScores;round=1;
  if(online())status('Copie o link do duelo, envie a um amigo e aguarde a conexão.');
  restart();
}
cells.forEach(cell=>cell.addEventListener('click',()=>userMove(Number(cell.dataset.i))));
function userRestart(advance){if(online()&&(!onlineReady||role!=='host'))return;restart(advance);sendState();}
$('#restart').addEventListener('click',()=>userRestart(finished));$('#next-round').addEventListener('click',()=>userRestart(true));mode.addEventListener('change',setMode);difficulty.addEventListener('change',()=>restart());
$('#reset-score').addEventListener('click',()=>{if(online()&&(!onlineReady||role!=='host'))return;scores.X=0;scores.O=0;scores.draw=0;round=1;restart();sendState();});
$('#create-room').addEventListener('click',()=>openRoom('host'));
$('#join-room').addEventListener('click',()=>{const code=GridOnline.parseRoom($('#join-code').value);if(!code){status('Cole um link de convite válido.');return;}openRoom('guest',code);});
$('#leave-room').addEventListener('click',()=>{leaveRoom(true);scores={X:0,O:0,draw:0};round=1;restart();status('Sala encerrada. Crie outra sala ou entre em um novo convite.');});
$('#copy-invite').addEventListener('click',copyDuelInvite);
$('#quick-invite').addEventListener('click',quickInvite);
document.addEventListener('keydown',e=>{if(e.target.matches('select,input,textarea')||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;if(/^[1-9]$/.test(e.key)){e.preventDefault();userMove(Number(e.key)-1);}else if(e.key.toLowerCase()==='r')userRestart(finished);});
const invite=GridOnline.parseRoom(location.href);
if(invite){mode.value='online';$('#online-lobby').hidden=false;openRoom('guest',invite);}else render();

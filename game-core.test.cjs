const test=require('node:test'),assert=require('node:assert/strict');
const {empty,play,result,chooseMove}=require('./game-core.js');
test('detecta oito linhas vencedoras',()=>{for(const line of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]){const b=empty();line.forEach(i=>b[i]='X');assert.deepEqual(result(b),{winner:'X',line});}});
test('detecta empate',()=>assert.equal(result(['X','O','X','X','O','O','O','X','X']).winner,'draw'));
test('impede sobrescrever, índices inválidos e jogadas após vitória',()=>{const b=play(empty(),0,'X');assert.equal(play(b,0,'O'),null);assert.equal(play(b,-1,'O'),null);assert.equal(play(['X','X','X',null,null,null,null,null,null],3,'O'),null);assert.equal(b[0],'X');});
test('CPU normal vence e bloqueia',()=>{assert.equal(chooseMove(['O','O',null,'X',null,null,'X',null,null]),2);assert.equal(chooseMove(['X','X',null,null,'O',null,null,null,null]),2);});
test('CPU imbatível nunca perde perante todas as jogadas possíveis de X',()=>{let states=0;function visit(board){const outcome=result(board);if(outcome){assert.notEqual(outcome.winner,'X');return;}for(let i=0;i<9;i++){const x=play(board,i,'X');if(!x)continue;states++;if(result(x)){assert.notEqual(result(x).winner,'X');continue;}const o=play(x,chooseMove(x,'hard'),'O');visit(o);}}visit(empty());assert.ok(states>100);});

const test = require('node:test');
const assert = require('node:assert/strict');
const makeProfiles = require('./profiles.js');
const memory = () => {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key), data };
};
test('entrada livre sem cadastro e sem armazenamento de senha', () => {
  const storage=memory(), profiles=makeProfiles({storage});
  assert.equal(profiles.login('  Márcio Teles ', '123').name,'Márcio Teles');
  assert.equal(profiles.current().name,'Márcio Teles');
  assert.ok(![...storage.data.values()].some(v=>v.includes('123')));
  assert.throws(()=>profiles.login('','123'), /nome/);
  assert.throws(()=>profiles.login('Jogador',''), /senha de demonstração/);
  profiles.logout();
  assert.equal(profiles.current(),null);
  assert.equal(storage.data.size,0);
  assert.equal(profiles.login('Márcio Teles','x').name,'Márcio Teles');
});
test('score da sessão recuperado durante a aba, zerado ao sair e independente em outra sessão', () => {
  const storage=memory(), first=makeProfiles({storage});
  first.login('Jogador','1');first.addResult('Jogador','win');first.addResult('Jogador','loss');first.addResult('Jogador','draw');
  first.saveScore('Jogador',{X:1,O:1,draw:1});
  const reopened=makeProfiles({storage});
  assert.deepEqual(reopened.current().history,{wins:1,losses:1,draws:1,played:3});
  assert.deepEqual(reopened.current().score,{X:1,O:1,draw:1});
  const other=makeProfiles({storage:memory()});
  assert.deepEqual(other.login('Jogador','1').history,{wins:0,losses:0,draws:0,played:0});
  reopened.logout();
  assert.equal(makeProfiles({storage}).current(),null);
  assert.deepEqual(reopened.login('Jogador','outra').history,{wins:0,losses:0,draws:0,played:0});
});
test('alternativa em memória permite jogar sem sessionStorage',()=>{
  const profiles=makeProfiles({storage:{getItem(){throw new Error('disabled');},setItem(){throw new Error('disabled');}}});
  profiles.login('Guest','a');profiles.addResult('Guest','win');
  assert.equal(profiles.current().history.wins,1);
});

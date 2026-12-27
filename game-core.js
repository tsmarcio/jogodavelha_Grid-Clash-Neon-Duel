/* Grid Clash — reusable pure game rules and minimax CPU. */
(function(root,factory){const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.GridClash=core;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const empty=()=>Array(9).fill(null);
  function result(board){
    for(const line of lines){const [a,b,c]=line;if(board[a]&&board[a]===board[b]&&board[a]===board[c])return {winner:board[a],line};}
    return board.every(Boolean)?{winner:'draw',line:[]}:null;
  }
  const available=board=>board.map((v,i)=>v?null:i).filter(i=>i!==null);
  function play(board,index,mark){if(!Number.isInteger(index)||index<0||index>8||board[index]||result(board)||!['X','O'].includes(mark))return null;const next=board.slice();next[index]=mark;return next;}
  function minimax(board,turn,depth=0){
    const outcome=result(board);
    if(outcome)return outcome.winner==='O'?10-depth:outcome.winner==='X'?depth-10:0;
    const scores=available(board).map(i=>minimax(play(board,i,turn),turn==='O'?'X':'O',depth+1));
    return turn==='O'?Math.max(...scores):Math.min(...scores);
  }
  function chooseMove(board,difficulty='normal',random=Math.random){
    if(result(board))return null;
    const options=available(board);if(!options.length)return null;
    const pick=()=>options[Math.min(options.length-1,Math.floor(random()*options.length))];
    if(difficulty==='easy')return pick();
    if(difficulty==='normal'){
      for(const mark of ['O','X']){const i=options.find(i=>result(play(board,i,mark))?.winner===mark);if(i!==undefined)return i;}
      return random()<.35?pick():options.includes(4)?4:pick();
    }
    return options.map(i=>({i,score:minimax(play(board,i,'O'),'X',1)})).sort((a,b)=>b.score-a.score)[0].i;
  }
  return {empty,result,available,play,minimax,chooseMove};
});

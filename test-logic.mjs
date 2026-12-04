// Mirror of TapeGuard.sol NAND-only logic, exhaustive check.
const nand = (a,b) => !(a&&b);
const notOp = a => nand(a,a);
const andOp = (a,b) => notOp(nand(a,b));
const orOp = (a,b) => nand(notOp(a), notOp(b));
const xorOp = (a,b) => { const nab=nand(a,b); return nand(nand(a,nab), nand(b,nab)); };
const xnorOp = (a,b) => notOp(xorOp(a,b));
let fails = 0;
// truth tables
for (const [a,b] of [[0,0],[0,1],[1,0],[1,1]]) {
  const A=!!a,B=!!b;
  if (xorOp(A,B) !== (A!==B)) fails++;
  if (xnorOp(A,B) !== (A===B)) fails++;
  if (andOp(A,B) !== (A&&B)) fails++;
  if (orOp(A,B) !== (A||B)) fails++;
}
const fullAdder = (a,b,cin) => { const s1=xorOp(a,b); return [xorOp(s1,cin), orOp(andOp(a,b), andOp(s1,cin))]; };
for (let a=0;a<16;a++) for (let b=0;b<16;b++) {
  let carry=false, result=0;
  for (let i=0;i<4;i++) { const [s,c]=fullAdder(!!((a>>i)&1), !!((b>>i)&1), carry); if(s) result|=(1<<i); carry=c; }
  if (result !== (a+b)%16 || carry !== (a+b>=16)) { fails++; console.log("ADDER FAIL", a, b, result, carry); }
}
for (let code=0;code<16;code++) for (let guess=0;guess<16;guess++) {
  let m=true;
  for (let i=0;i<4;i++) m=andOp(m, xnorOp(!!((guess>>i)&1), !!((code>>i)&1)));
  if (m !== (guess===code)) { fails++; console.log("LOCK FAIL", code, guess); }
}
console.log(fails===0 ? "ALL TRUTH-TABLE TESTS PASS (adder 256 combos, lock 256 combos, gates 16)" : `FAILURES: ${fails}`);

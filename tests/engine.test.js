import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFILES, MONTHS, getRecord, DEFAULT_MONTH } from '../data.js';
import { analyze, valueBrlCents, roundedRatio } from '../engine.js';

const scenarios=PROFILES.flatMap(p=>MONTHS.map(m=>[p.id,m]));
const select=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]));
const pending=(s)=>assert.equal(s,'pending');
const verified=(s)=>assert.equal(s,'verified');
const hasIssue=(a,code)=>assert.ok(a.issues.some(i=>i.code===code),JSON.stringify(a.issues));
const sourceRow=(id,date,extra={})=>({id,date,version:1,account:'clara',...extra});

test('o catálogo contém 3 contas fictícias, 12 competências e 36 chaves distintas',()=>{
  assert.equal(PROFILES.length,3);assert.equal(MONTHS.length,12);assert.equal(scenarios.length,36);
  assert.equal(new Set(scenarios.map(([p,m])=>`${p}/${m}`)).size,36);assert.equal(DEFAULT_MONTH,'2026-11');
  assert.throws(()=>getRecord('inexistente'),RangeError);assert.throws(()=>getRecord('clara','2026-12'),RangeError);
});

// Gabarito do patrimônio ancorado no extrato materializado. A auditoria usa outra rota,
// centavos inteiros e confirmação dos sinais diretamente no registro bancário/faturamento.
for(const [profile,month] of scenarios) test(`conciliação integral · ${profile} · ${month}`,()=>{
  const raw=getRecord(profile,month), a=analyze(raw), bill=raw.billing.entries.reduce((s,l)=>s+l.amountCents,0),
    bank=raw.bank.entries.reduce((s,l)=>s+l.amountCents,0), nominal=raw.closing.statement.brlCents;
  verified(a.status.balance);verified(a.status.net);verified(a.status.attribution);assert.deepEqual(a.issues,[]);
  assert.equal(a.opening,raw.opening.statement.brlCents);assert.equal(a.closing,nominal);
  assert.equal(a.net,nominal-raw.opening.statement.brlCents-bank);assert.equal(a.external,bank);assert.equal(a.fees,bill);
  assert.equal(a.asset+a.fx+a.fees,a.net);assert.equal(a.opening+a.external+a.asset+a.fx+a.fees,a.closing);
  assert.equal(a.deposits+a.withdrawals,a.external);assert.ok(a.deposits>=0&&a.withdrawals<=0&&a.fees<=0);
  for(const k of ['opening','closing','deposits','withdrawals','net','asset','fx','fees','closingUsd']){
    assert.ok(Number.isSafeInteger(a[k]),k);assert.ok(a.evidence[k].length,k);assert.ok(a.formulas[k].length,k);
    for(const s of a.evidence[k]) {assert.match(s.id,/\S/);assert.match(s.date,/^\d{4}-\d{2}-\d{2}$/);assert.match(s.title,/\S/);assert.match(s.detail,/\S/);verified(s.status);}
  }
});

test('o fechamento de cada mês é a abertura do seguinte para os três perfis',()=>{
  for(const p of PROFILES) for(let i=1;i<MONTHS.length;i++){
    const prev=getRecord(p.id,MONTHS[i-1]),now=getRecord(p.id,MONTHS[i]);
    assert.deepEqual(prev.closing,now.opening);assert.equal(prev.dates.close,now.dates.open);
  }
});
test('gabarito manual de Clara: sinal oposto, cinco componentes, caixa e duas moedas',()=>{
  const a=analyze(getRecord());
  assert.deepEqual(select(a,['opening','closing','change','deposits','withdrawals','net','asset','fx','fees','closingUsd','closingRate4','signDiverges']),
    {opening:5200000,closing:5590000,change:390000,deposits:500000,withdrawals:0,net:-110000,asset:104000,fx:-204000,fees:-10000,closingUsd:1118000,closingRate4:50000,signDiverges:true});
  assert.equal(a.steps.length,2);assert.deepEqual(a.steps.map(s=>[s.asset,s.fx]),[[52000,0],[52000,-204000]]);
  assert.ok(a.evidence.withdrawals.some(s=>s.detail.includes('Nenhum lançamento de resgates')));
});
test('Rafael em novembro é o segundo caso manual para comparação de entendimento',()=>{
  const a=analyze(getRecord('rafael','2026-11'));
  assert.deepEqual([a.opening,a.closing,a.change,a.external,a.net,a.asset,a.fx,a.fees],[3613700,3785200,171500,250000,-78500,49920,-121920,-6500]);
});
test('resgates são saídas externas e entram com o sinal inverso na memória do resultado',()=>{
  const a=analyze(getRecord('helena','2026-11'));assert.equal(a.withdrawals,-80000);assert.equal(a.deposits,0);assert.equal(a.net,a.change+80000);
  const m=analyze(getRecord('rafael','2026-02'));assert.equal(m.deposits,240000);assert.equal(m.withdrawals,-30000);assert.equal(m.external,210000);
});

test('36 ausências de câmbio intermediário preservam patrimônios, fluxos e líquido',()=>{
  for(const [p,m] of scenarios){
    const raw=getRecord(p,m), normal=analyze(raw), a=analyze(raw,{missingQuote:true});
    for(const k of ['opening','closing','closingUsd','external','deposits','withdrawals','net','knownFees']) assert.equal(a[k],normal[k]);
    verified(a.status.balance);verified(a.status.net);pending(a.status.attribution);verified(a.status.feeSource);
    for(const k of ['asset','fx','fees']) assert.equal(a[k],null);
    assert.equal(a.steps.length,0);hasIssue(a,'MISSING_QUOTE');const absent=a.evidence.fx.find(s=>s.status==='missing');
    assert.equal(absent.date,raw.dates.checkpoint);assert.equal(absent.id,raw.marks[1].quote.id);assert.ok(!absent.detail.includes('5,2000'));
    assert.ok(a.evidence.knownFees.every(s=>s.status==='verified'));assert.ok(a.formulas.knownFees.includes('faturamento'));
  }
});
test('36 rupturas de cobertura externa preservam saldos e retêm classificação, líquido e atribuição',()=>{
  for(const [p,m] of scenarios){const raw=getRecord(p,m),a=analyze(raw,{unknownExternal:true});verified(a.status.balance);pending(a.status.net);pending(a.status.attribution);hasIssue(a,'EXTERNAL_SOURCE');
    for(const k of ['external','deposits','withdrawals','net','asset','fx','fees'])assert.equal(a[k],null);
    assert.equal(a.closing,raw.closing.statement.brlCents);assert.ok(a.evidence.external.some(s=>s.status==='missing'));verified(a.status.feeSource);}
});
test('36 livros com lançamento duplicado são rejeitados e não somam o efeito duas vezes',()=>{
  for(const [p,m] of scenarios){const r=getRecord(p,m), e=r.ledger.entries[0];r.ledger.entries.push({...e});const a=analyze(r);verified(a.status.balance);pending(a.status.attribution);
    if(e.kind==='fee'){verified(a.status.net);hasIssue(a,'FEE_SOURCE');}else{pending(a.status.net);hasIssue(a,'EXTERNAL_SOURCE');}}
});
test('36 desvios de um centavo no extrato final mantêm apenas o último saldo confirmado e sua data',()=>{
  for(const [p,m] of scenarios){const r=getRecord(p,m);r.closing.statement.brlCents+=1;const a=analyze(r);pending(a.status.balance);pending(a.status.net);pending(a.status.attribution);
    assert.equal(a.closing,null);assert.equal(a.closingUsd,null);assert.deepEqual(a.lastConfirmed,{amount:r.opening.statement.brlCents,date:r.dates.open});hasIssue(a,'CLOSING_BALANCE');}
});
test('36 cotações intermediárias fora de data nunca são completadas com o câmbio anterior ou final',()=>{
  for(const [p,m] of scenarios){const r=getRecord(p,m);r.marks[1].quote.date=r.dates.open;const a=analyze(r);verified(a.status.net);pending(a.status.attribution);hasIssue(a,'INVALID_QUOTE');
    assert.equal(a.fx,null);assert.ok(a.evidence.fx.some(s=>s.status==='mismatch'&&s.date===r.dates.checkpoint));}
});

test('mesmo saldo não legitima aporte e taxa trocados por +R$ 1.000 e −R$ 1.000',()=>{
  const r=getRecord();r.ledger.entries.find(e=>e.kind==='deposit').amountCents+=100000;r.ledger.entries.find(e=>e.kind==='fee').amountCents-=100000;
  // Os lançamentos adulterados ainda fecham o mesmo R$ 55.900 se somados mecanicamente.
  assert.equal(5200000+600000+104000-204000-110000,5590000);
  const a=analyze(r);verified(a.status.balance);pending(a.status.net);pending(a.status.attribution);assert.equal(a.external,null);assert.equal(a.knownFees,null);
  hasIssue(a,'EXTERNAL_SOURCE');hasIssue(a,'FEE_SOURCE');assert.ok(a.evidence.deposits.some(s=>s.status==='mismatch'));assert.ok(a.evidence.fees.some(s=>s.status==='mismatch'));
});
test('se os registros de origem também mudam, o agregado de outro histórico de fluxo difere em R$ 1.000',()=>{
  const r=getRecord(),base=analyze(r);r.ledger.entries.find(e=>e.kind==='deposit').amountCents=r.bank.entries[0].amountCents=600000;
  r.ledger.entries.find(e=>e.kind==='fee').amountCents=r.billing.entries[0].amountCents=-110000;
  const b=analyze(r);verified(b.status.attribution);assert.equal(b.closing,base.closing);assert.equal(b.net,-210000);assert.equal(b.net-base.net,-100000);assert.equal(b.asset,base.asset);assert.equal(b.fx,base.fx);
});
test('quando só a cobrança interna diverge o resultado líquido continua verificável',()=>{
  const r=getRecord();r.ledger.entries.find(e=>e.kind==='fee').amountCents-=1;const a=analyze(r);
  verified(a.status.net);pending(a.status.feeSource);pending(a.status.attribution);assert.equal(a.net,-110000);assert.equal(a.knownFees,null);hasIssue(a,'FEE_SOURCE');
});
test('uma linha bancária órfã, uma origem repetida ou referência de outra conta bloqueia fluxo externo',()=>{
  for(const change of [r=>r.ledger.entries.shift(),r=>r.bank.entries.push({...r.bank.entries[0]}),r=>{r.bank.entries[0].account='helena';},r=>{r.bank.entries[0].date='2026-10-31';}]){
    const r=getRecord();change(r);const a=analyze(r);pending(a.status.net);verified(a.status.balance);hasIssue(a,'EXTERNAL_SOURCE');
  }
});
test('em um mesmo fechamento duas cotações possíveis dão atribuições diferentes na própria demonstração',()=>{
  const r=getRecord();const a=analyze(r);r.marks[1].quote.rate4=51000;const b=analyze(r);
  verified(b.status.attribution);assert.deepEqual([a.opening,a.external,a.closing,a.net],[b.opening,b.external,b.closing,b.net]);
  assert.deepEqual([a.asset,a.fx],[104000,-204000]);assert.deepEqual([b.asset,b.fx],[103000,-203000]);
});

function makeTradeHistory(variant) {
  const r=getRecord(),o=r.dates.open,c=r.dates.close,m=r.dates.checkpoint,t='2026-11-23';
  Object.assign(r.opening.holding,{units:10,priceUsdCents:1000,rate4:50000,cashBrlCents:0});r.opening.statement.brlCents=50000;
  Object.assign(r.closing.holding,{units:15,priceUsdCents:2000,rate4:50000,cashBrlCents:0});r.closing.statement.brlCents=150000;
  const info={kind:'deposit',currency:'BRL',amountCents:50000};r.bank.entries=[sourceRow('BAN-MANUAL','2026-11-12',info)];r.ledger.entries=[sourceRow('MOV-MANUAL','2026-11-12',{...info,sourceId:'BAN-MANUAL'})];r.billing.entries=[];
  const tape=variant==='A'?[[o,1000,50000],[m,2000,50000],[t,2000,50000],[c,2000,50000]]:[[o,1000,50000],[m,1000,100000],[t,1000,50000],[c,2000,50000]];
  const payload={asset:r.asset,unitsDelta:5,cashBrlCents:-50000};r.tradeBook.entries=[sourceRow('NOTA-1',m,payload)];
  r.expectedMarks=tape.map(([date])=>date);r.marks=tape.map(([date,usdCents,rate4],i)=>({date,
    price:sourceRow('PRE-'+i,date,{usdCents,currency:'USD',asset:r.asset}),quote:sourceRow('FX-'+i,date,{rate4,base:'USD',terms:'BRL'}),
    trades:i===1?[sourceRow('ORDEM-1',date,{...payload,sourceId:'NOTA-1'})]:[]}));
  return r;
}
test('trajetórias A/B manuais: mesma compra, aportes e saldos; ativos e câmbio diferentes',()=>{
  const A=analyze(makeTradeHistory('A')),B=analyze(makeTradeHistory('B'));
  for(const a of [A,B]){assert.deepEqual(a.issues,[]);verified(a.status.attribution);assert.deepEqual([a.opening,a.external,a.closing,a.net],[50000,50000,150000,50000]);assert.equal(a.steps[0].units,10);assert.equal(a.steps[1].units,15);}
  assert.deepEqual([A.asset,A.fx],[50000,0]);assert.deepEqual([B.asset,B.fx],[75000,-25000]);assert.ok(B.evidence.asset.some(s=>s.id==='NOTA-1'));
});
test('falta da nota de compra bloqueia atribuição mas mantém o saldo e o resultado',()=>{
  const r=makeTradeHistory('B');r.tradeBook.entries=[];const a=analyze(r);verified(a.status.balance);verified(a.status.net);pending(a.status.attribution);hasIssue(a,'TRADE_SOURCE');
});
test('nem uma negociação com nota pode usar quantidade incompatível com o caixa na sua marcação',()=>{
  const r=makeTradeHistory('B');r.marks[1].trades[0].cashBrlCents=r.tradeBook.entries[0].cashBrlCents=-49800;const a=analyze(r);pending(a.status.attribution);hasIssue(a,'PATH_VALUE');
});
test('patrimônio final íntegro sobrevive a uma divergência somente na abertura',()=>{
  const r=getRecord();r.opening.statement.brlCents-=1;const a=analyze(r);verified(a.status.balance);assert.equal(a.closing,5590000);assert.equal(a.opening,null);pending(a.status.net);
});
test('sinal negativo declarado como aporte nas duas tabelas continua inválido',()=>{
  const r=getRecord();r.ledger.entries.find(e=>e.kind==='deposit').amountCents=r.bank.entries[0].amountCents=-500000;pending(analyze(r).status.net);
});
test('cobertura vazia e incompleta não equivale a zero; cobertura completa vazia vale zero',()=>{
  const r=getRecord('rafael','2025-12');assert.equal(analyze(r).external,0);r.bank.complete=false;assert.equal(analyze(r).external,null);
});
test('a lista de marcações esperadas detecta a remoção completa do ponto intermediário',()=>{
  const r=getRecord();r.marks.splice(1,1);const a=analyze(r);pending(a.status.attribution);verified(a.status.net);hasIssue(a,'MARK_SCHEDULE');
  // O corte intermediário também está declarado no calendário do plano.
  r.expectedMarks.splice(1,1);const b=analyze(r);pending(b.status.attribution);hasIssue(b,'MARK_SCHEDULE');
});
test('casos de ausência não alteram o objeto original nem a consulta de outro perfil',()=>{
  const r=getRecord(),keep=structuredClone(r);analyze(r,{missingQuote:true,unknownExternal:true});assert.deepEqual(r,keep);r.bank.entries[0].amountCents=5;assert.equal(getRecord().bank.entries[0].amountCents,500000);
});
test('unidades inteiras, arredondamento simétrico no meio centavo e frações sem double',()=>{
  assert.deepEqual([roundedRatio(1,2),roundedRatio(-1,2),roundedRatio(149,100),roundedRatio(-150,100),roundedRatio(10n,3n)],[1,-1,1,-2,3]);
  assert.equal(valueBrlCents(1,1,5000),1);assert.equal(valueBrlCents(1,1,4999),0);assert.equal(valueBrlCents(100,10200,50000),5100000);
  assert.throws(()=>valueBrlCents(2.5,100,52000),RangeError);assert.throws(()=>roundedRatio(1,0),RangeError);assert.throws(()=>valueBrlCents(Number.MAX_SAFE_INTEGER,10000,50000),RangeError);
});

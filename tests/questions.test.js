import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFILES, MONTHS, getRecord } from '../data.js';
import { analyze } from '../engine.js';
import { answerQuestion } from '../questions.js';

const context={profileId:'clara',month:'2026-11',scenario:'completo'};
const ask=(question,overrides={})=>answerQuestion(question,{...context,...overrides});
const ok=(q,ctx)=>{const r=ask(q,ctx);assert.equal(r.status,'answered',q+' · '+r.message);assert.ok(r.citations.length,q);return r;};
const no=(q,ctx)=>{const r=ask(q,ctx);assert.equal(r.status,'abstained',q);assert.ok(r.message,q);return r;};
const line=(r,id,key)=>assert.ok(r.citations.some(s=>s.id===id&&(!key||s.key===key)),id);
const localReport=(p,m,s)=>analyze(getRecord(p,m),{missingQuote:s==='sem-cotacao',unknownExternal:s==='fluxo-sem-classe'});

test('perguntas mensais em português recuperam valores testemunhados por registros de origem',()=>{
  const cases=[
    ['Qual é meu saldo?',/30\/11\/2026.*R\$ 55\.900,00/,'EXT-CL-20261130','closing'],
    ['Qual era meu patrimônio no início do mês?',/31\/10\/2026.*R\$ 52\.000,00/,'EXT-CL-20261031','opening'],
    ['Qual foi meu saldo em dólares?',/US\$ 11\.180,00 em equivalente/,'POS-CL-20261130','closingUsd'],
    ['Quanto vale meu saldo em dólares?',/US\$ 11\.180,00 em equivalente/,'POS-CL-20261130','closingUsd'],
    ['Quanto meu patrimônio vale em dólares?',/US\$ 11\.180,00 em equivalente/,'POS-CL-20261130','closingUsd'],
    ['Quanto ganhei ou perdi neste mês?',/perda de R\$ 1\.100,00/,'BAN-CL-20261130-AP','net'],
    ['Quanto paguei de taxas neste mês?',/R\$ 100,00 em tarifas/,'FAT-CL-20261130-TA','knownFees'],
    ['Quanto o câmbio afetou meu resultado?',/reduziu o resultado em R\$ 2\.040,00/,'FX-CL-20261116','fx'],
    ['Quanto veio do ativo?',/aumentou o resultado em R\$ 1\.040,00/,'PRE-CL-20261116','asset'],
    ['Quanto aportei?',/R\$ 5\.000,00 em aportes/,'BAN-CL-20261130-AP','deposits'],
    ['Qual foi a movimentação líquida?',/entrada líquida de R\$ 5\.000,00/,'BAN-CL-20261130-AP','external'],
    ['Quanto foi minha taxa de câmbio no fechamento?',/US\$ 1 equivalia a R\$ 5,0000/,'POS-CL-20261130','closing'],
  ];
  const r=analyze(getRecord());
  const negative=(p,m)=>{const row=getRecord(p,m);row.closing.statement.brlCents-=11180000;row.closing.holding.cashBrlCents-=11180000;return analyze(row);};
  assert.match(ok('Qual é meu saldo?',{getReport:negative}).message,/−R\$ 55\.900,00/);
  assert.match(ok('Qual é meu saldo em USD?',{getReport:negative}).message,/−US\$ 11\.180,00/);
  for(const [q,expected,id,key] of cases){
    const a=ok(q);assert.match(a.message,expected);line(a,id,key);
    assert.deepEqual(a.coverage,{from:'2026-11',to:'2026-11',months:['2026-11'],expected:1});
    for(const {profileId,month,key,...source} of a.citations){
      assert.equal(profileId,'clara');assert.equal(month,'2026-11');assert.ok(r.evidence[key].some(e=>Object.keys(source).every(k=>e[k]===source[k])),q);
    }
  }
});

test('saldo que sobe apesar da perda reconcilia aporte, resgate, variação e líquido',()=>{
  const a=ok('Por que meu saldo subiu se perdi dinheiro?');
  for(const text of ['O saldo subiu R$ 3.900,00','R$ 5.000,00 em aportes','não registra resgates','perda de R$ 1.100,00']) assert.ok(a.message.includes(text));
  assert.deepEqual(new Set(a.citations.map(s=>s.key)),new Set(['change','deposits','withdrawals','net']));
  const b=ok('Quanto veio do ativo e do câmbio?');line(b,'PRE-CL-20261116','asset');line(b,'FX-CL-20261116','fx');
});

test('zero exige cobertura bancária e valores pagos ou resgatados têm sentido explícito',()=>{
  const zero=ok('Quanto resgatei?');assert.match(zero.message,/não registra resgates.*R\$ 0,00/);
  assert.ok(zero.citations.some(s=>s.id==='BANCO-CL-20261130'&&s.detail.includes('Nenhum lançamento de resgates')));
  const both=ok('Quanto fiz de aportes e resgates em fevereiro de 2026?',{profileId:'rafael'});
  assert.match(both.message,/R\$ 2\.400,00 em aportes.*R\$ 300,00 em resgates/);
  const h=ok('Quanto saquei?',{profileId:'helena'});assert.match(h.message,/R\$ 800,00 em resgates/);line(h,'BAN-HE-20261123-RE','withdrawals');
});

test('calendário civil e cobertura explícita no exemplo anual da banca',()=>{
  const months=MONTHS.filter(m=>m.startsWith('2026'));
  for(const q of ['Quanto paguei de taxa esse ano?', 'Quanto paguei de taxas em 2026?', 'Quanto paguei de tarifas desde janeiro?', 'Quanto paguei de taxas desde o início do ano?', 'Quanto paguei de custos até novembro de 2026?', 'Quanto paguei de taxas no ano civil até a competência selecionada?']){
    const a=ok(q);assert.match(a.message,/janeiro a novembro de 2026.*11 de 11 meses.*R\$ 605,00/);
    assert.deepEqual(a.coverage,{from:'2026-01',to:'2026-11',months,expected:11});
    assert.deepEqual([...new Set(a.citations.filter(s=>s.id.startsWith('FAT-')).map(s=>s.month))],months);
    assert.ok(a.citations.every(s=>s.profileId==='clara'&&s.key==='knownFees'));
  }
  const a=ok('Quanto rendeu meu plano este ano?');
  assert.match(a.message,/janeiro a novembro de 2026.*perda de R\$ 430,00/);assert.doesNotMatch(a.message,/%/);
  const march=ok('Quanto paguei de taxas neste ano até o mês selecionado?',{month:'2026-03'});
  assert.match(march.message,/janeiro a março de 2026.*3 de 3 meses.*R\$ 145,00/);
  assert.deepEqual(march.coverage.months,['2026-01','2026-02','2026-03']);
});

test('não estende um único fechamento de 2025 nem novembro de 2026 a um ano completo',()=>{
  const a=no('Quanto paguei de taxas em 2025?');assert.match(a.message,/1 de 12 meses.*dezembro de 2025/);
  assert.deepEqual(a.coverage,{from:'2025-01',to:'2025-12',months:['2025-12'],expected:12});assert.deepEqual(a.citations,[]);
  assert.match(no('Quanto paguei de taxas este ano?',{month:'2025-12'}).message,/1 de 12/);
  assert.match(ok('Quanto paguei de taxas em dezembro de 2025?').message,/R\$ 45,00/);
  assert.match(no('Quanto paguei de taxas neste ano inteiro?').message,/dezembro de 2026.*11 de 12/);
  assert.match(no('Quanto paguei de taxas em novembro?',{month:'2026-03'}).message,/depois do corte selecionado/);
  assert.match(ok('Qual foi meu saldo no ano?').message,/30\/11\/2026.*55\.900,00/); // posição no corte, sem somar saldos
  assert.match(ok('Qual foi o saldo de abertura no ano?').message,/31\/12\/2025/);
});

test('mês nomeado, brasileiro, ISO ou anterior mantém a competência e a conta',()=>{
  for(const date of ['no mês de outubro de 2026','em out. de 2026','em 10/2026','em 2026-10','no mês passado']){
    const a=ok('Quanto paguei de taxas '+date+'?',{scenario:'fluxo-sem-classe'});
    assert.deepEqual(a.coverage.months,['2026-10']);assert.match(a.message,/outubro de 2026.*R\$ 55,00/);
    assert.ok(a.citations.every(s=>s.profileId==='clara'&&s.month==='2026-10'));
  }
  assert.match(ok('Quanto paguei de taxas no mês anterior?',{month:'2026-01'}).message,/dezembro de 2025/);
  assert.match(no('Quanto Rafael pagou de taxas?').message,/perfil/);no('Qual foi meu saldo?',{profileId:'desconhecido'});
  no('Quanto rendeu?',{month:'2030-03'});no('Quanto rendeu?',{scenario:'desconhecido'});
});

test('a cotação ausente tem ID e data; resultados independentes continuam consultáveis',()=>{
  const ctx={scenario:'sem-cotacao'};
  for(const q of ['Quanto veio do ativo?', 'Como o câmbio afetou meu resultado?', 'Quanto veio do ativo e do câmbio este ano?']){
    const a=no(q,ctx);assert.match(a.message,/16\/11\/2026.*ausente/);
    assert.ok(a.citations.some(x=>x.id==='FX-CL-20261116'&&x.date==='2026-11-16'&&x.status==='missing'&&x.profileId==='clara'));
    assert.ok(a.citations.every(x=>x.month==='2026-11'&&x.status!=='verified'));
    assert.doesNotMatch(a.message,/R\$|US\$/);
  }
  for(const [q,pattern] of [['Quanto rendeu?',/1\.100,00/],['Quanto paguei de taxas?',/100,00/],['Qual meu saldo em dólares?',/11\.180,00/],['Qual a cotação do dólar?',/5,0000/]])
    assert.match(ok(q,ctx).message,pattern);
});

test('fluxo desconhecido bloqueia o líquido e sua atribuição sem apagar saldos, variação e faturamento',()=>{
  const ctx={scenario:'fluxo-sem-classe'};
  for(const q of ['Quanto aportei?', 'Quanto resgatei?', 'Quanto rendeu no ano?', 'Quanto veio do câmbio?', 'Por que meu saldo subiu se perdi dinheiro?']){
    const a=no(q,ctx);assert.match(a.message,/aportes e resgates|movimento/);assert.doesNotMatch(a.message,/R\$/);
    assert.ok(a.citations.some(s=>s.title==='Movimento sem classificação'&&s.status==='missing'));
    assert.ok(a.citations.every(s=>s.month==='2026-11'&&s.profileId==='clara'));
  }
  assert.match(ok('Qual foi meu saldo?',ctx).message,/55\.900,00/);
  assert.match(ok('Quanto variou meu saldo?',ctx).message,/3\.900,00/);
  assert.match(ok('Quanto paguei de taxas este ano?',ctx).message,/605,00/);
});

test('perguntas fora do cálculo, com filtros não compreendidos ou sobre taxa percentual não produzem números',()=>{
  const unsupported=['',null,'Quanto?','e?','dinheiro?','Qual foi o rendimento em reais ou dólares?', 'Quanto rendi em USD?',
    'Quanto rendeu em dólares?','Qual o saldo inicial em dólares?','Qual meu saldo em euros?', 'Qual a rentabilidade?', 'Quanto rendeu em %?',
    'Qual será meu saldo?', 'Se eu aportar R$ 500, quanto vou ganhar?', 'Quanto paguei de imposto?', 'Quanto paguei de taxa de administração?',
    'Qual foi a taxa em relação ao CDI?', 'Qual a variação do dólar?', 'Qual a taxa?', 'Qual a taxa anual?', 'Qual foi minha maior tarifa?', 'Qual foi a média dos meus resgates?',
    'Por que paguei taxas?', 'Quanto vou pagar de tarifas?', 'Qual foi o saldo de João?', 'Quanto ganhei e quanto perdi este ano?',
    'Quanto ganhei sem aportes sem impostos?', 'Paguei R$ 2.026 em taxas?', 'Paguei 2026 em taxas?', 'Paguei cinco mil reais em taxas?',
    'Qual foi meu saldo em 30/11/2026?', 'Quanto rendeu em 2026-11-16?', 'Quanto rendeu em 16 de novembro?',
    'Quanto rendeu nos últimos 12 meses?', 'Quanto rendeu em setembro e outubro?', 'Quanto rendeu este ano e em outubro?',
    'Quanto paguei por mês em 2026?', 'Quanto rendeu desde fevereiro?', 'Quanto rendeu em 2026-13?', 'Quantas taxas paguei?', 'Quando paguei taxas?'];
  for(const q of unsupported){const a=no(q);assert.deepEqual(a.citations,[],q);}
});

test('cada total usa os relatórios do próprio perfil, a simulação só no corte e nenhuma soma parcial',()=>{
  const calls=[], cb=(p,m,s)=>{calls.push([p,m,s]);return localReport(p,m,s);};
  const a=ok('Quanto paguei de taxas este ano?',{profileId:'rafael',month:'2026-03',scenario:'sem-cotacao',getReport:cb});
  assert.match(a.message,/Rafael Costa.*R\$ 113,00/);
  assert.deepEqual(calls,[['rafael','2026-01','completo'],['rafael','2026-02','completo'],['rafael','2026-03','sem-cotacao']]);
  const wrong=(p,m,s)=>localReport('helena',m,s);
  const fail=no('Quanto paguei de taxas este ano?',{getReport:wrong});assert.deepEqual(fail.citations,[]);
  const gap=(p,m,s)=>m==='2026-03'?null:localReport(p,m,s);assert.doesNotMatch(no('Quanto rendeu este ano?',{getReport:gap}).message,/R\$/);
  const noSource=(p,m,s)=>({...localReport(p,m,s),evidence:{}});no('Quanto resgatei?',{getReport:noSource});
});

test('36 fechamentos mantêm fonte, sinal e perfil no resultado em reais',()=>{
  for(const p of PROFILES) for(const m of MONTHS){
    const a=ok('Quanto ganhei ou perdi em reais?',{profileId:p.id,month:m}), r=analyze(getRecord(p.id,m));
    const n=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Math.abs(r.net)/100).replaceAll('\u00a0',' ');
    assert.ok(a.message.includes(n)&&a.message.includes(r.net<0?'perda':r.net>0?'ganho':'0,00'),m);
    assert.ok(a.citations.every(x=>x.profileId===p.id&&x.month===m&&x.status==='verified'&&r.evidence.net.some(y=>y.id===x.id&&y.date===x.date)),m);
  }
});

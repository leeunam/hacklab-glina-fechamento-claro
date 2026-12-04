/** Adaptador de quatro famílias de arquivos fictícios. Uma competência nova em cada chamada. */
import { CUSTODY_RATES, HOLDINGS, STATEMENT_BALANCES } from './fixtures/custody.js';
import { BANK_STATEMENTS, BILLING_STATEMENTS } from './fixtures/bank-and-billing.js';
import { POSTINGS } from './fixtures/operations.js';
import { INTERMEDIATE_RATES, QUOTED_PRICES, QUOTED_RATES } from './fixtures/market.js';

export const DATA_VERSION = '1.0.0-sintetica';
export const DEFAULT_PROFILE = 'clara';
export const DEFAULT_MONTH = '2026-11';
export const PROFILES = Object.freeze([
  { id:'clara', name:'Clara Martins', initials:'CM', plan:'Plano Horizonte', description:'Acumulação com aportes em reais', asset:'Cota Horizonte USD', code:'CL' },
  { id:'rafael', name:'Rafael Costa', initials:'RC', plan:'Plano Travessia', description:'Aportes e resgates ao longo do ano', asset:'Cota Travessia USD', code:'RA' },
  { id:'helena', name:'Helena Rocha', initials:'HR', plan:'Plano Aurora', description:'Resgates mensais para complementar a renda', asset:'Cota Aurora USD', code:'HE' },
].map(Object.freeze));
export const MONTHS = Object.freeze(['2025-12','2026-01','2026-02','2026-03','2026-04','2026-05','2026-06','2026-07','2026-08','2026-09','2026-10','2026-11']);
export const METHODOLOGY = Object.freeze({
  currency:'BRL', rateUnit:'Unidades de 0,0001 BRL por USD',
  attribution:'Em cada intervalo entre duas marcações, aplicamos primeiro o novo preço ao câmbio anterior e depois o novo câmbio ao preço atualizado. A interação fica no efeito cambial. Uma negociação altera a quantidade a partir da sua própria marcação.',
  rounding:'Cada avaliação de posição é arredondada ao centavo mais próximo. No empate, afasta-se de zero. Os efeitos são diferenças entre avaliações arredondadas, com aritmética inteira.',
  net:'Saldo final menos saldo inicial menos aportes mais o valor absoluto dos resgates. Tarifas já estão no patrimônio. O resultado é em dinheiro. Não é uma taxa percentual de retorno.',
  sources:'Base sintética. O extrato total e a posição com caixa vêm de tabelas distintas. Os lançamentos operacionais são confrontados com registros bancários e de faturamento separados. Não houve contato com custodiante ou banco real.',
});

function cutoff(month, shift = 0) {
  const [year, mon] = month.split('-').map(Number);
  return new Date(Date.UTC(year, mon + shift, 0)).toISOString().slice(0,10);
}
const lineId = (prefix,profile,date,suffix='') => `${prefix}-${profile.code}-${date.replaceAll('-','')}${suffix ? '-'+suffix : ''}`;
const src = (prefix,p,date,rest={},suffix='') => ({id:lineId(prefix,p,date,suffix), date, account:p.id, version:1, ...rest});
const bag = (prefix,p,from,to,entries) => src(prefix,p,to,{from,to,complete:true,entries});

/** Construct fresh data for mutation tests and per-view failure simulation. */
export function getRecord(profileId=DEFAULT_PROFILE, month=DEFAULT_MONTH) {
  const p=PROFILES.find(person=>person.id===profileId), i=MONTHS.indexOf(month);
  if (!p || i<0) throw new RangeError('Perfil ou competência ausente da base sintética.');
  const dates={open:cutoff(month,-1), checkpoint:`${month}-16`, close:cutoff(month)};
  const custody=HOLDINGS[p.id], balances=STATEMENT_BALANCES[p.id], quotes=QUOTED_PRICES[p.id];
  const point=(n,date)=>({
    statement:src('EXT',p,date,{brlCents:balances[n],currency:'BRL'}),
    holding:src('POS',p,date,{units:custody.units,priceUsdCents:custody.usdPrices[n],rate4:CUSTODY_RATES[n],asset:p.asset,assetCurrency:'USD',cashBrlCents:custody.cash[n],cashCurrency:'BRL'}),
  });
  const mark=(date,price,rate)=>({date,price:src('PRE',p,date,{usdCents:price,currency:'USD',asset:p.asset}),quote:src('FX',p,date,{rate4:rate,base:'USD',terms:'BRL'}),trades:[]});
  const events=[];
  const copyBook=book=>({...book,entries:book.entries.map(line=>({...line}))});
  // Transferências e tarifas ficam no caixa em BRL. Cada exportação é lida de sua própria tabela.
  const kinds=['deposit','withdrawal','fee'], tags=['AP','RE','TA'];
  const eventDates=[`${month}-20`,`${month}-23`,dates.close];
  // Aporte ilustrativo no último dia dos casos Clara/Rafael em nov/26.
  if(month===DEFAULT_MONTH && (p.id==='clara'||p.id==='rafael')) eventDates[0]=dates.close;
  for(const [j,amount] of POSTINGS[p.id][i].entries()) if(amount!==0) {
    const date=eventDates[j], tag=tags[j], prefix=j<2?'BAN':'FAT';
    events.push(src('MOV',p,date,{kind:kinds[j],amountCents:amount,currency:'BRL',sourceId:lineId(prefix,p,date,tag)},tag));
  }
  return {
    profileId:p.id, month, version:DATA_VERSION, asset:p.asset, dates,
    opening:point(i,dates.open),closing:point(i+1,dates.close),
    expectedMarks:[dates.open,dates.checkpoint,dates.close],
    marks:[mark(dates.open,quotes.cutoff[i],QUOTED_RATES[i]),mark(dates.checkpoint,quotes.checkpoint[i],INTERMEDIATE_RATES[i]),mark(dates.close,quotes.cutoff[i+1],QUOTED_RATES[i+1])],
    ledger:bag('LIV',p,dates.open,dates.close,events), bank:copyBook(BANK_STATEMENTS[p.id][month]),
    billing:copyBook(BILLING_STATEMENTS[p.id][month]), tradeBook:bag('NEG',p,dates.open,dates.close,[]),
  };
}

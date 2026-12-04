/** Motor determinístico de conciliação e atribuição para fontes sintéticas. Sem dependências. */
const int = Number.isSafeInteger;
const knownKinds = ['deposit','withdrawal','fee'];
const isText = v => typeof v === 'string' && v.length > 0;
const array = v => Array.isArray(v) ? v : [];
const countBy = (rows, key) => { const out=new Map(); for(const r of rows) { const k=r?.[key]; out.set(k,(out.get(k)||0)+1); } return out; };
const unique = rows => [...new Map(rows.map(r=>[`${r.id}|${r.title}`,r])).values()];
const localDate = v => typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v) ? v.split('-').reverse().join('/') : 'data pendente';
const brl = n => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n/100).replaceAll('\u00a0',' ');
const usd = n => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'USD'}).format(n/100).replaceAll('\u00a0',' ');
const signed = n => (n>0?'+':'')+brl(n);
const rate = n => (n/10000).toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:4});
function asNumber(b) { const n=Number(b); if(!int(n)) throw new RangeError('Fora da faixa inteira segura.'); return n; }
/** Arredondamento ao inteiro mais próximo. Empates se afastam de zero. */
export function roundedRatio(numerator,denominator) {
  if(typeof numerator!=='bigint' && !int(numerator) || typeof denominator!=='bigint' && !int(denominator)) throw new TypeError('Inteiros necessários.');
  const n=BigInt(numerator),d=BigInt(denominator); if(d<=0n) throw new RangeError('Denominador positivo necessário.');
  const a=n<0n?-n:n; return asNumber((n<0n?-1n:1n)*((a*2n+d)/(d*2n)));
}
export function valueBrlCents(units,priceUsdCents,rate4) {
  if(![units,priceUsdCents,rate4].every(int)||units<0||priceUsdCents<=0||rate4<=0) throw new RangeError('Posição, preço ou câmbio inválido.');
  return roundedRatio(BigInt(units)*BigInt(priceUsdCents)*BigInt(rate4),10000n);
}
const add = (...ns)=>asNumber(ns.reduce((t,n)=>t+BigInt(n),0n));
const total = rows=>add(...rows.map(x=>x.amountCents));
function isoDate(v) { if(typeof v!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false; const d=new Date(v+'T00:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===v; }
function source(s,account,onDate) { return !!s&&isText(s.id)&&s.account===account&&s.date===onDate&&isoDate(s.date)&&int(s.version)&&s.version>0; }
function coverage(book,r) { return !!book&&source(book,r.profileId,r.dates.close)&&book.from===r.dates.open&&book.to===r.dates.close&&book.complete===true&&Array.isArray(book.entries); }
function evidence(s,fallbackId,date,title,detail,status='verified') {
  return {id:(s?.id||fallbackId),date:date||s?.date||'',title,detail,status,version:s?.version??null};
}
function checkPoint(raw,date,r) {
  const s=raw?.statement,h=raw?.holding;
  const goodS=source(s,r.profileId,date)&&s.currency==='BRL'&&int(s.brlCents);
  let goodH=source(h,r.profileId,date)&&h.asset===r.asset&&h.assetCurrency==='USD'&&h.cashCurrency==='BRL'&&int(h.cashBrlCents);
  let holdingValue=null,computed=null;
  if(goodH) try {holdingValue=valueBrlCents(h.units,h.priceUsdCents,h.rate4);computed=add(holdingValue,h.cashBrlCents);} catch {goodH=false;}
  const same=goodS&&goodH&&s.brlCents===computed;
  const refs=[
    evidence(s,'EXT-PENDENTE',date,'Extrato de patrimônio',goodS?`Saldo declarado de ${brl(s.brlCents)} no corte de ${localDate(date)}.`:'Extrato sem valor ou identificação válida para o corte.',!s?'missing':goodS&&(!goodH||same)?'verified':'mismatch'),
    evidence(h,'POS-PENDENTE',date,'Posição e caixa em custódia',goodH?`${h.units} cotas a ${usd(h.priceUsdCents)} × R$ ${rate(h.rate4)} por dólar = ${brl(holdingValue)}. Caixa em reais de ${brl(h.cashBrlCents)}. Total de ${brl(computed)}.`:'A posição ou o caixa está sem confirmação no corte.',!h?'missing':goodH&&(!goodS||same)?'verified':'mismatch'),
  ];
  return {ok:same,balance:same?s.brlCents:null,refs,h,s,holdingValue,computed};
}
const kindName={deposit:'Aporte',withdrawal:'Resgate',fee:'Tarifa'};
const kindPlural={deposit:'aportes',withdrawal:'resgates',fee:'tarifas'};
function checkBook(r, ledger, book, kinds) {
  const ops=array(ledger?.entries).filter(Boolean), ext=kinds.includes('deposit');
  const rows=ops.filter(e=>kinds.includes(e.kind)), origins=array(book?.entries).filter(Boolean);
  const eventIds=countBy(ops,'id'), originIds=countBy(origins,'id'), links=countBy(ops,'sourceId');
  const goodOp=e=>source(e,r.profileId,e.date)&&e.date>r.dates.open&&e.date<=r.dates.close&&e.currency==='BRL'&&int(e.amountCents)&&
    (e.kind==='deposit'?e.amountCents>0:e.amountCents<0);
  const pair=(a,b)=>!!a&&!!b&&a.kind===b.kind&&a.amountCents===b.amountCents&&a.date===b.date&&goodOp(a)&&goodOp(b)&&eventIds.get(a.id)===1&&originIds.get(b.id)===1&&links.get(b.id)===1;
  const bookOK=coverage(book,r)&&origins.length===book.entries.length;
  let ok=coverage(ledger,r)&&bookOK&&ops.length===ledger.entries.length;
  // A complete external bank register and an unclassified internal row can disagree on the perimeter.
  if(ext&&ops.some(e=>!knownKinds.includes(e.kind))) ok=false;
  const matched = new Map();
  for(const e of rows) {const orig=origins.find(b=>b.id===e.sourceId); const m=pair(e,orig); matched.set(e,m); if(!m) ok=false;}
  if(origins.some(b=>!kinds.includes(b.kind)||!rows.some(e=>e.sourceId===b.id&&pair(e,b)))) ok=false;
  const per={};
  for(const k of kinds) {
    const subset=rows.filter(e=>e.kind===k), origSubset=origins.filter(b=>b.kind===k), label=kindPlural[k];
    const refs=[evidence(book,ext?'BANCO-PENDENTE':'FATUR-PENDENTE',r.dates.close,ext?'Extrato bancário do período':'Faturamento do período',
      bookOK?`${localDate(r.dates.open)} a ${localDate(r.dates.close)}, após a abertura até o fechamento. ${origSubset.length===0?`Nenhum lançamento de ${label} na janela completa.`:`${origSubset.length} lançamento(s) de ${label} na janela completa.`}`:'A origem não confirma cobertura completa das movimentações do período.',!book||!book.complete?'missing':bookOK?'verified':'mismatch')];
    for(const e of subset) refs.push(evidence(e,'MOV-PENDENTE',e.date,`${kindName[k]} no livro do plano`,int(e.amountCents)?`${signed(e.amountCents)}. Referência de origem ${e.sourceId||'ausente'}.`:'Valor indisponível no lançamento.',matched.get(e)?'verified':'mismatch'));
    for(const b of origSubset) {const m=rows.some(e=>e.sourceId===b.id&&pair(e,b));refs.push(evidence(b,'ORIGEM-PENDENTE',b.date,k==='fee'?'Cobrança documentada':`${kindName[k]} no banco`,int(b.amountCents)?`${signed(b.amountCents)} no registro ${k==='fee'?'de faturamento':'bancário'} da mesma conta.`:'Valor ausente na origem.',m?'verified':'mismatch'));}
    per[k]={rows:subset,refs};
  }
  if(ext) for(const e of ops.filter(e=>!knownKinds.includes(e.kind))) {
    const missing=evidence(e,'MOV-PENDENTE',e.date,'Movimento sem classificação','A origem não permite confirmar se este movimento é um fluxo externo.','missing');
    for(const k of kinds) per[k].refs.push(missing);
  }
  return {ok,per};
}

function inspectPath(r,opening,closing,option,issues) {
  const raw=array(r.marks), expected=array(r.expectedMarks), acc=r.profileId;
  let valid=expected.length>=2 && raw.length===expected.length && expected[0]===r.dates.open && expected.at(-1)===r.dates.close && (!r.dates.checkpoint || expected.includes(r.dates.checkpoint)) && expected.every((d,i)=>isoDate(d)&&(i===0||d>expected[i-1]));
  if(!valid) issues('MARK_SCHEDULE','As marcações recebidas não cobrem todos os cortes previstos.');
  const refsA=[],refsF=[],marks=[];
  for(const [i,date] of expected.entries()) {
    const m=raw[i], p=m?.price, hidden=option.missingQuote&&i===1&&i<expected.length-1, q=hidden?null:m?.quote;
    const pOk=m?.date===date&&source(p,acc,date)&&p.asset===r.asset&&p.currency==='USD'&&int(p.usdCents)&&p.usdCents>0;
    const qOk=m?.date===date&&source(q,acc,date)&&q.base==='USD'&&q.terms==='BRL'&&int(q.rate4)&&q.rate4>0;
    const phase=i===0?'de abertura':i===expected.length-1?'de fechamento':'intermediária';
    const quoteTitle=i>0&&i<expected.length-1?'Cotação intermediária USD/BRL':`Cotação ${phase} USD/BRL`;
    const pRef=evidence(p,`PRE-${acc}-${date}`,date,'Preço da cota em USD',pOk?`${r.asset}, ${usd(p.usdCents)} por cota em ${localDate(date)}.`:`Preço indisponível ou sem data válida para ${localDate(date)}.`,!p?'missing':pOk?'verified':'mismatch');
    const qRef=evidence(q,m?.quote?.id||`FX-${acc}-${date}`,date,quoteTitle,qOk?`US$ 1 = R$ ${rate(q.rate4)} em ${localDate(date)}.`:!q?`Publicação ausente em ${localDate(date)}. Sem essa marcação, a parcela do ativo e a do câmbio ficam pendentes.`:`Publicação de ${localDate(q.date)} fora do corte ou sem valor válido para ${localDate(date)}.`,!q?'missing':qOk?'verified':'mismatch');
    refsA.push(pRef,qRef);refsF.push(qRef,pRef);
    if(!pOk||!qOk||!Array.isArray(m?.trades)) valid=false;
    if(!pOk) issues('MISSING_PRICE',`O preço não foi confirmado para ${localDate(date)}.`);
    if(!qOk) issues(q?'INVALID_QUOTE':'MISSING_QUOTE',`A cotação ${phase} de ${localDate(date)} ${q?'não confere com o corte':'está ausente'}. A separação entre ativo e câmbio está pendente.`);
    marks.push({p:pOk?p.usdCents:null,q:qOk?q.rate4:null,trades:array(m?.trades),date});
  }
  const ids=[...raw.flatMap(m=>[m?.price,m?.quote].filter(Boolean).map(x=>x.id))];
  if(new Set(ids).size!==ids.length){valid=false;issues('DUPLICATE_MARK','Há identificadores repetidos entre as marcações.');}
  const tradeOrigins=array(r.tradeBook?.entries).filter(Boolean), trades=marks.flatMap(m=>m.trades), idsTrade=countBy(trades,'id'), links=countBy(trades,'sourceId'), origIds=countBy(tradeOrigins,'id');
  const matches=(t,s,date)=>!!t&&!!s&&source(t,acc,date)&&source(s,acc,date)&&t.sourceId===s.id&&idsTrade.get(t.id)===1&&origIds.get(s.id)===1&&links.get(s.id)===1&&t.unitsDelta===s.unitsDelta&&t.cashBrlCents===s.cashBrlCents&&t.asset===r.asset&&s.asset===r.asset&&int(t.unitsDelta)&&t.unitsDelta!==0&&int(t.cashBrlCents);
  let tradesOk=coverage(r.tradeBook,r)&&tradeOrigins.length===array(r.tradeBook?.entries).length&&marks[0]?.trades.length===0&&trades.length===tradeOrigins.length;
  for(const m of marks) for(const t of m.trades) {
    const s=tradeOrigins.find(o=>o.id===t?.sourceId), ok=matches(t,s,m.date); if(!ok) tradesOk=false;
    const ref=evidence(s,t?.sourceId||'NEG-PENDENTE',m.date,'Confirmação de negociação',ok?`${t.unitsDelta>0?'Compra':'Venda'} de ${Math.abs(t.unitsDelta)} cotas. Movimento de caixa de ${signed(t.cashBrlCents)}.`:'O registro de negociação não corresponde à quantidade, ao caixa e à data.',ok?'verified':s?'mismatch':'missing'); refsA.push(ref);refsF.push(ref);
  }
  if(!tradesOk) {valid=false;issues('TRADE_SOURCE','O registro de negociações não confirma as mudanças de posição.');}
  const tradeRef=evidence(r.tradeBook,'NEG-PENDENTE',r.dates.close,'Registro de negociações',tradesOk?`${trades.length===0?'Nenhuma compra ou venda de cotas no período.':`${trades.length} negociação(ões) de cotas no período.`}`:'Registro de negociações incompleto ou divergente.',tradesOk?'verified':'mismatch');refsA.push(tradeRef);refsF.push(tradeRef);
  if(!opening.ok||!closing.ok) valid=false;
  else if(valid&&(marks[0].p!==opening.h.priceUsdCents||marks[0].q!==opening.h.rate4||marks.at(-1).p!==closing.h.priceUsdCents||marks.at(-1).q!==closing.h.rate4)) {
    valid=false;issues('CUSTODY_MARK','A marcação de abertura ou fechamento diverge da posição em custódia.');
  }
  const result={ok:valid,asset:0,fx:0,tradeCash:0,steps:[],refsA,refsF};
  if(!valid) return result;
  try {
    let units=opening.h.units;
    for(let i=1;i<marks.length;i++) {
      const a=marks[i-1],b=marks[i],v0=valueBrlCents(units,a.p,a.q),mid=valueBrlCents(units,b.p,a.q),v1=valueBrlCents(units,b.p,b.q);
      const asset=add(mid,-v0),fx=add(v1,-mid);
      result.asset=add(result.asset,asset);result.fx=add(result.fx,fx);
      result.steps.push({from:a.date,to:b.date,units,oldPrice:a.p,newPrice:b.p,oldRate:a.q,newRate:b.q,asset,fx});
      for(const t of b.trades) {
        const after=add(units,t.unitsDelta);
        if(after<0||t.cashBrlCents!==add(valueBrlCents(units,b.p,b.q),-valueBrlCents(after,b.p,b.q))) throw new Error('TRADE_VALUE');
        units=after;result.tradeCash=add(result.tradeCash,t.cashBrlCents);
      }
    }
    if(units!==closing.h.units) {result.ok=false;issues('UNIT_RECONCILIATION','A quantidade final não confere com as negociações documentadas.');}
  } catch {result.ok=false;issues('PATH_VALUE','Uma avaliação ou negociação não cabe nos valores e quantidades documentados.');}
  return result;
}

/** Publica cada afirmação segundo as suas dependências. Nunca altera o registro de entrada. */
export function analyze(r, options={}) {
  if(!r||!r.dates||!isText(r.profileId)||!isoDate(r.dates.open)||!isoDate(r.dates.close)||r.dates.open>=r.dates.close||!/^\d{4}-\d\d$/.test(r.month)||r.dates.close.slice(0,7)!==r.month) throw new TypeError('Registro sem conta, competência ou datas de corte válidas.');
  const issues=[],issue=(code,message)=>{ if(!issues.some(x=>x.code===code&&x.message===message)) issues.push({code,message}); };
  const o=checkPoint(r.opening,r.dates.open,r),c=checkPoint(r.closing,r.dates.close,r);
  if(!o.ok) issue('OPENING_BALANCE','O patrimônio de abertura não confere com a posição e o caixa no mesmo corte.');
  if(!c.ok) issue('CLOSING_BALANCE','O patrimônio de fechamento não confere com a posição e o caixa no mesmo corte.');
  let ledger=r.ledger,bank=r.bank;
  if(options.unknownExternal) {
    const events=array(ledger?.entries).map(e=>e&&({...e}));
    const target=events.find(e=>e&&(e.kind==='deposit'||e.kind==='withdrawal'));
    const sourceId=target?.sourceId;
    if(target){target.kind='unknown';target.sourceId=null;}
    else events.push({id:`MOV-${r.profileId}-${r.month}-DES`,account:r.profileId,date:r.dates.close,version:1,kind:'unknown',amountCents:null,currency:'BRL',sourceId:null});
    ledger={...ledger,entries:events};bank={...bank,complete:false,entries:array(bank?.entries).filter(e=>e?.id!==sourceId)};
  }
  const ext=checkBook(r,ledger,bank,['deposit','withdrawal']),fee=checkBook(r,ledger,r.billing,['fee']);
  if(!ext.ok) issue('EXTERNAL_SOURCE','As origens dos aportes e resgates não estão inteiramente confirmadas. O resultado líquido fica pendente.');
  if(!fee.ok) issue('FEE_SOURCE','As tarifas do livro e do faturamento não conferem. A cobrança precisa ser revisada.');
  let deposits=null,withdrawals=null,external=null,knownFees=null,change=null,net=null,closingUsd=null;
  if(ext.ok) try{deposits=total(ext.per.deposit.rows);withdrawals=total(ext.per.withdrawal.rows);external=add(deposits,withdrawals);}catch{ext.ok=false;deposits=withdrawals=external=null;issue('EXTERNAL_RANGE','O total de fluxos ultrapassa o limite de cálculo.');}
  if(fee.ok) try{knownFees=total(fee.per.fee.rows);}catch{fee.ok=false;issue('FEE_RANGE','O total de tarifas ultrapassa o limite de cálculo.');}
  if(o.ok&&c.ok) try{change=add(c.balance,-o.balance);if(ext.ok) net=add(change,-external);}catch{issue('NET_RANGE','A variação ou o resultado supera o limite de cálculo.');}
  if(c.ok) try{closingUsd=roundedRatio(BigInt(c.balance)*10000n,BigInt(c.h.rate4));}catch{issue('USD_RANGE','A conversão em dólar ultrapassa o limite de cálculo.');}
  const path=inspectPath(r,o,c,options,issue);
  let att=path.ok&&net!==null&&fee.ok;
  if(att) try {
    if(add(o.h.cashBrlCents,external,knownFees,path.tradeCash)!==c.h.cashBrlCents){att=false;issue('CASH_RECONCILIATION','O caixa final não confere com o caixa inicial, as movimentações e as negociações.');}
    if(add(path.asset,path.fx,knownFees)!==net){att=false;issue('ATTRIBUTION_RECONCILIATION','Os efeitos atribuídos não se somam ao resultado líquido confirmado.');}
  } catch {att=false;issue('ATTRIBUTION_RANGE','Uma soma da atribuição ultrapassa o limite de cálculo.');}
  const asset=att?path.asset:null,fx=att?path.fx:null,fees=att?knownFees:null;
  const status={balance:c.ok?'verified':'pending',net:net!==null?'verified':'pending',attribution:att?'verified':'pending',opening:o.ok?'verified':'pending',external:ext.ok?'verified':'pending',feeSource:fee.ok?'verified':'pending'};
  const evidenceBook=evidence(ledger,'LIV-PENDENTE',r.dates.close,'Livro de movimentos do plano',coverage(ledger,r)?`${array(ledger?.entries).length} lançamento(s) no arquivo operacional do período.`:'Arquivo operacional incompleto ou fora do corte.',coverage(ledger,r)?'verified':'missing');
  const d=ext.per.deposit.refs,w=ext.per.withdrawal.refs,f=fee.per.fee.refs;
  const evidenceMap={
    opening:o.refs,closing:c.refs,change:[...o.refs,...c.refs],
    deposits:unique([evidenceBook,...d]),withdrawals:unique([evidenceBook,...w]),external:unique([evidenceBook,...d,...w]),
    net:unique([...o.refs,...c.refs,evidenceBook,...d,...w]),
    asset:unique([o.refs[1],...path.refsA,c.refs[1]]),fx:unique([o.refs[1],...path.refsF,c.refs[1]]),fees:unique([evidenceBook,...f]),knownFees:unique([evidenceBook,...f]),
    closingUsd:[...c.refs],
  };
  const pending='Aguardando as fontes necessárias para publicar este cálculo.';
  const strips=(kind,arr)=>arr.length?`${arr.map(e=>signed(e.amountCents)).join(' + ').replaceAll('+ -','− ')} em ${kind}.`:`Nenhum lançamento de ${kind} no extrato bancário completo do período.`;
  const pointFormula=p=>p.ok?`${p.h.units} cotas × ${usd(p.h.priceUsdCents)} × ${rate(p.h.rate4)} BRL/USD + ${brl(p.h.cashBrlCents)} em caixa = ${brl(p.balance)}.`:pending;
  const pathFormula=(key,answer)=>path.steps.map(s=>{
    const delta=key==='asset'?s.asset:s.fx;
    const expression=key==='asset'?`${s.units} cotas × (${usd(s.newPrice)} − ${usd(s.oldPrice)}) ao câmbio ${rate(s.oldRate)}`:`${s.units} cotas a ${usd(s.newPrice)} × (${rate(s.newRate)} − ${rate(s.oldRate)})`;
    return `${localDate(s.to)} · ${expression}, efeito ${signed(delta)}`;
  }).join('. ')+`. Total ${signed(answer)}. Cada avaliação foi arredondada ao centavo antes de calcular a diferença.`;
  const formulas={
    opening:pointFormula(o),closing:pointFormula(c),change:change!==null?`${brl(c.balance)} − ${brl(o.balance)} = ${signed(change)}.`:pending,
    deposits:ext.ok?strips('aportes',ext.per.deposit.rows):pending,withdrawals:ext.ok?strips('resgates',ext.per.withdrawal.rows):pending,
    external:ext.ok?`${brl(deposits)} em aportes − ${brl(Math.abs(withdrawals))} em resgates = ${signed(external)}.`:pending,
    net:net!==null?`${brl(c.balance)} − ${brl(o.balance)} − ${brl(deposits)} + ${brl(Math.abs(withdrawals))} = ${signed(net)}.`:pending,
    asset:att?pathFormula('asset',asset):pending,fx:att?pathFormula('fx',fx):pending,
    fees:att?`${fee.per.fee.rows.length} cobrança(s) documentada(s), efeito ${signed(fees)}.`:pending,
    knownFees:fee.ok?`${fee.per.fee.rows.length} cobrança(s) conferida(s) entre livro e faturamento, total ${signed(knownFees)}.`:pending,
    closingUsd:closingUsd!==null?`${brl(c.balance)} ÷ ${rate(c.h.rate4)} BRL/USD = ${usd(closingUsd)} em equivalente.`:pending,
  };
  return {profileId:r.profileId,month:r.month,dates:{...r.dates},currency:'BRL',opening:o.balance,closing:c.balance,change,deposits,withdrawals,external,net,asset,fx,fees,
    closingUsd,closingRate:c.ok?c.h.rate4/10000:null,closingRate4:c.ok?c.h.rate4:null,knownFees,
    lastConfirmed:c.ok?{amount:c.balance,date:r.dates.close}:o.ok?{amount:o.balance,date:r.dates.open}:null,
    status,issues,evidence:evidenceMap,formulas,steps:att?path.steps:[],
    signDiverges:change!==null&&net!==null&&change!==0&&net!==0&&Math.sign(change)!==Math.sign(net),
  };
}

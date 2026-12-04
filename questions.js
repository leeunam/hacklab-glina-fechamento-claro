// Consulta local sobre a base fictícia. A interpretação só aceita frases de escopo conhecido.
import { DEFAULT_MONTH, DEFAULT_PROFILE, MONTHS, PROFILES, getRecord } from './data.js';
import { analyze } from './engine.js';

const names = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ');
const clean = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const monthIndex = new Map(names.flatMap((name,i) => [[clean(name),i+1],[clean(name).slice(0,3),i+1]]));
const isoMonth = (y,m) => `${y}-${String(m).padStart(2,'0')}`;
const monthName = m => names[Number(m.slice(5))-1] + ' de ' + m.slice(0,4);
const shownDate = d => d.split('-').reverse().join('/');
const money = (v,currency='BRL') => new Intl.NumberFormat('pt-BR',{style:'currency',currency}).format(Math.abs(v)/100).replaceAll('\u00a0',' ');
const abstain = (message,coverage=null,citations=[]) => ({status:'abstained',message,citations,coverage});
const guide = 'Não consegui identificar uma pergunta que este extrato possa responder. Pergunte por um valor, como “Quanto paguei de taxas neste mês?” ou “Quanto rendeu meu plano este ano?”.';
const unsupportedPeriod = 'Não identifiquei um período compatível. Use uma competência, como “em outubro de 2026”, ou o acumulado, como “este ano”. A consulta usa fechamentos mensais.';
const reportFromData = (p,m,s) => analyze(getRecord(p,m),{missingQuote:s==='sem-cotacao',unknownExternal:s==='fluxo-sem-classe'});

// Um único mês ou janeiro até o corte. Datas diárias e outros intervalos não viram consultas mensais por aproximação.
function periodOf(text,selected) {
  const [selectedYear,selectedMonth]=selected.split('-').map(Number);
  let year=selectedYear, month=selectedMonth;
  text=text.replace(/\bano (?:civil|calendario)\b/g,'ano')
    .replace(/\bdesde (?:o )?(?:inicio|comeco) (?:do|deste|desse) ano\b/g,'ano');
  const bad = {error:unsupportedPeriod};
  if (/@|\b\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}\b|\b\d{1,2}[-/.]\d{1,2}\b|\b\d{1,2} de [a-z]|\b(?:dias?|trimestres?|semestres?|semanas?|ontem|hoje|amanha|ultimos?|ultimas?|proxim[oa]s?)\b|\b(?:cada|por) (?:mes|ano)\b/.test(text)) return bad;
  const markers=[], years=[];
  text=text.replace(/\b(\d{4})[-/](\d{1,2})\b|\b(\d{1,2})[/-](\d{4})\b/g,(_,y,m,n,z)=>{
    markers.push([Number(y||z),Number(m||n)]);return ' @ ';
  }).replace(new RegExp('\\b('+[...monthIndex.keys()].join('|')+')(?:\\.?(?:\\s+(?:de\\s+)?|/)(\\d{4}))?\\b','g'),(_,name,y)=>{
    markers.push([y?Number(y):year,monthIndex.get(name)]);return ' @ ';
  }).replace(/\b(?:em|durante|(?:no )?ano(?: de)?)\s+((?:19|20|21)\d{2})\b/g,(_,y)=>{
    years.push(Number(y));return ' ano ';
  });
  if(/\d/.test(text)||markers.length>1||years.length>1||(markers.length&&years.length)) return bad;
  const endPhrase=/\bate\s+(?:@|(?:o )?(?:mes|fechamento) selecionado|(?:a )?competencia selecionada|(?:n?este|nesse|esse) mes)/;
  const startPhrase=/\bdesde\s+@/;
  const until=endPhrase.test(text), since=startPhrase.test(text);
  if(/\bate\b/.test(text)&&!until) return bad;
  if(/\bdesde\b/.test(text)&&(!since||markers[0]?.[1]!==1||markers[0][0]!==selectedYear)) return bad;
  text=text.replace(endPhrase,' ').replace(startPhrase,' ');
  const prevMonth=/\bmes (?:passado|anterior)\b/.test(text), prevYear=/\bano (?:passado|anterior)\b/.test(text);
  const thisMonth=/\b(?:[nd]?este|[nd]?esse) mes\b|\bmes (?:atual|selecionado)\b/.test(text);
  const full=/\b(?:ano (?:todo|inteiro|completo|fechado)|todo (?:o )?ano)\b/.test(text);
  const annual=until||since||/\b(?:ano|anual|acumulado|ytd)\b/.test(text);
  const mixedPeriods=annual&&(/\bmes\b/.test(text)||(markers.length&&!until&&!since));
  const mixedMonths=(prevMonth||thisMonth)&&(markers.length||annual)||(prevMonth&&thisMonth);
  if(mixedPeriods||mixedMonths||(prevYear&&(markers.length||years.length))||(full&&markers.length)) return bad;
  if(markers.length) [year,month]=markers[0];
  if(years.length) year=years[0];
  if(prevYear) year--;
  if(years.length||since||prevYear) month=year===selectedYear?selectedMonth:12;
  if(prevMonth&&--month===0){year--;month=12;}
  if(full) month=12;
  if(!(month>=1&&month<=12)) return bad;
  text=text.replace(/(?:\b(?:no mes de|mes de|em|de)\s+)?@/g,' ')
    .replace(/\b(?:(?:[nd]?este|[nd]?esse|no|do|todo o)\s+)?(?:mes|ano)(?: (?:passado|anterior|atual|selecionado|todo|inteiro|completo|fechado))?\b|\b(?:acumulado|anual|ytd)\b/g,' ');
  const to=isoMonth(year,month);
  return {text,annual,to,requested:annual?Array.from({length:month},(_,i)=>isoMonth(year,i+1)):[to]};
}

const only=(s,allowed) => {const words=new Set(allowed.split(' '));return s.split(' ').every(w=>words.has(w));};
const fees='taxa taxas tarifa tarifas custo custos cobranca cobrancas';
const deposits='aporte aportes deposito depositos aportei depositei';
const withdrawals='resgate resgates saque saques saquei resgatei';
const flows=deposits+' '+withdrawals;
const net='ganhei ganhamos ganhou ganho ganhos perdi perdemos perdeu perda perdas lucro prejuizo resultado rendeu renderam rendimento rendimentos lucrei';
const netWords=net+' liquido dinheiro e ou tive houve deu';
const fx='cambio cambial dolar';
const asset='ativo ativos cota cotas';
const effect='efeito impacto contribuicao influencia afetou afeta afetaram influenciou impactou impactaram contribuiu contribuiram ajudou prejudicou veio vieram representou tirou ganhou ganhei perdi rendeu';
const has=(s,words)=>s.split(' ').some(w=>words.split(' ').includes(w));
function intentOf(text) {
  // Conservar negações, comparações, condicionais e palavras desconhecidas impede ignorar parte de uma pergunta.
  const s=clean(text.replace(/\b(?:por favor|gostaria de saber|quero saber|pode (?:me )?dizer|voce pode (?:me )?dizer|me diga|qual e)\b/g,' ')
    .replace(/\b(?:a|o|as|os|um|uma|de|da|do|das|dos|em|no|na|nas|nos|com|para|pelo|pela|meu|minha|meus|minhas|eu|me|qual|quanto|quanta|foi|foram|e que|que foi|era|eram|sao|esta|estao|ficou|tenho|tinha|plano|investimento|extrato|periodo|valor|total)\b/g,' ')
    .replace(/[?!.,"“”]+/g,' '));
  if(/\b(?:por que|porque|explica|explicar)\b/.test(s)){
    if (has(s,'saldo patrimonio') && only(s,'por que porque explica explicar saldo patrimonio mudou variou aumentou subiu caiu diminuiu se mesmo tendo apesar negativo positivo ganho ganhos perda perdas perdi ganhei perdeu rendeu dinheiro resultado liquido e ou'))
      return 'bridge';
    if (has(s,net) && only(s,'por que porque explica explicar '+netWords)) return 'breakdown';
    return null;
  }
  if(/^(?:cotacao(?: (?:fechamento|final|dolar|cambio))*|taxa (?:cambio|cambial)(?: dolar)?(?: fechamento)?|(?:valia|valeu) dolar)$/.test(s)) return 'quote';
  if (/^(?:saldo|patrimonio) (?:inicial|abertura|inicio|comeco)$|^(?:inicio|abertura|comeco) (?:saldo|patrimonio)$/.test(s) ||
      /\b(?:tenho|tinha)\b/.test(text)&&/^(?:inicio|abertura|comeco)$/.test(s)) return 'opening';
  if(/^(?:saldo|patrimonio)(?: (?:final|fechamento|atual|vale))?$/.test(s) || /^(?:vale|fechamento|final) (?:saldo|patrimonio)$/.test(s) ||
     /\b(?:tenho|tinha)\b/.test(text)&&/^(?:dinheiro|investido|)$/.test(s)) return 'closing';
  const change='variacao diferenca mudou variou aumentou aumento subiu caiu diminuiu queda';
  if(has(s,'saldo patrimonio')&&has(s,change)&&only(s,change+' saldo patrimonio como e ou')) return 'change';
  if(s!=='taxa' && has(s,fees) && only(s,fees+' paguei pago pagos pagas paga perdi cobraram cobrou cobrado cobrados cobrada cobradas gastou gastei tive descontou descontado descontada descontadas descontados desembolsei somaram')) return 'knownFees';
  if(/\b(?:sem|excluindo|desconsiderando|tirando)\b/.test(s)) {
    const [base,excluded,extra]=s.split(/\b(?:sem|excluindo|desconsiderando|tirando)\b/).map(clean);
    if (extra===undefined&&has(base,net)&&only(base,netWords)&&has(excluded,flows)&&only(excluded,flows+' e ou considerar contar')) return 'net';
    return null;
  }
  if(has(s,flows) && only(s,flows+' e fiz recebi realizei tive totalizaram')){
    const d=has(s,deposits), w=has(s,withdrawals);
    return d&&w?'flows':d?'deposits':'withdrawals';
  }
  if(/^(?:fluxo(?:s)? externo(?:s)?(?: liquido(?:s)?)?|movimentacao liquida|entrada liquida|saida liquida|aportes menos resgates)$/.test(s)) return 'external';
  if(has(s,fx+' '+asset) && (has(s,effect)||has(s,'variacao')&&has(s,'resultado saldo patrimonio')) && only(s,fx+' '+asset+' '+effect+' variacao valorizacao desvalorizacao dinheiro ganho perda preco resultado saldo patrimonio como e ou')){
    const f=has(s,fx), a=has(s,asset); return f&&a?'factors':f?'fx':'asset';
  }
  if(has(s,net) && only(s,netWords)) return 'net';
  return null;
}

const keysFor={bridge:['change','deposits','withdrawals','net'],breakdown:['net','asset','fx','knownFees'],factors:['asset','fx'],flows:['deposits','withdrawals'],quote:['closingRate4']};
const statusFor={opening:'opening',closing:'balance',closingUsd:'balance',closingRate4:'balance',change:'balance',net:'net',knownFees:'feeSource',deposits:'external',withdrawals:'external',external:'external',asset:'attribution',fx:'attribution'};
const pointKeys=['opening','closing','closingUsd','quote'];
function references(r,key) {
  const sourceKey=key==='closingRate4'?'closing':key;
  const lines=r.evidence?.[sourceKey];
  if(!Array.isArray(lines)||lines.some(s=>!s?.id||!s.title||!s.detail||!/^\d{4}-\d{2}-\d{2}$/.test(s.date))) return [];
  const prefix={knownFees:'FAT-',deposits:'BAN-',withdrawals:'BAN-',asset:'PRE-',fx:'FX-',closingUsd:'POS-',closingRate4:'POS-'}[key];
  const refs=lines.map(line=>({...line,profileId:r.profileId,month:r.month,key:sourceKey}));
  return prefix?refs.sort((a,b)=>Number(b.id.startsWith(prefix))-Number(a.id.startsWith(prefix))):refs;
}
const unique=rows=>[...new Map(rows.map(s=>[[s.profileId,s.month,s.key,s.id,s.detail].join('|'),s])).values()];

function describe(key,v,report) {
  const n=v[key], abs=Number.isSafeInteger(n)?money(n):'';
  const effectOf=(label,n)=>n===0?`${label} teve efeito de R$ 0,00.`:`${label} ${n<0?'reduziu':'aumentou'} o resultado em ${money(n)}.`;
  switch(key) {
    case 'closing': case 'opening': case 'closingUsd':
      return `O saldo ${key==='opening'?'de abertura':'de fechamento'} em ${shownDate(key==='opening'?report.dates.open:report.dates.close)} era ${n<0?'−':''}${key==='closingUsd'?money(n,'USD')+' em equivalente, convertido pelo câmbio do fechamento':abs}.`;
    case 'quote':return `Na posição de fechamento de ${shownDate(report.dates.close)}, US$ 1 equivalia a R$ ${(v.closingRate4/10000).toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:4})}.`;
    case 'net':return (n===0?'O resultado do plano foi R$ 0,00':`O plano teve ${n<0?'perda':'ganho'} de ${abs}`)+', descontado o efeito de aportes e resgates.';
    case 'knownFees':return `O livro do plano e o faturamento registram ${abs} em tarifas cobradas.`;
    case 'asset':return effectOf('A variação do preço do ativo',n);
    case 'fx':return effectOf('O câmbio',n);
    case 'deposits':case 'withdrawals':{const label=key==='deposits'?'aportes':'resgates';return n===0?`O extrato bancário completo não registra ${label} no período. Total de ${abs}.`:`O extrato bancário confirma ${abs} em ${label}.`;}
    case 'external':return n===0?'A movimentação líquida de aportes e resgates foi R$ 0,00.':`Aportes menos resgates resultaram em ${n<0?'saída':'entrada'} líquida de ${abs}.`;
    case 'change':return n===0?'O saldo ficou estável.':`O saldo ${n<0?'caiu':'subiu'} ${abs}.`;
    default:return keysFor[key].map(k=>describe(k,v,report)).join(' ');
  }
}

/** Retorna somente fontes de analyze. getReport opcional reaproveita o cache de leitura da tela. */
export function answerQuestion(question,context={}) {
  const {profileId=DEFAULT_PROFILE,month=DEFAULT_MONTH,scenario='completo',getReport=reportFromData}=context||{};
  const profile=PROFILES.find(p=>p.id===profileId);
  if(!profile||!MONTHS.includes(month)||!['completo','sem-cotacao','fluxo-sem-classe'].includes(scenario))
    return abstain('O perfil, a competência ou o cenário selecionado não está na base de demonstração.');
  if(typeof question!=='string'||!question.trim()||question.length>320) return abstain(guide);
  let text=clean(question.replace(/(^|\s)é(?=[\s?.,]|$)/giu,'$1foi')).replace(/\bus\$/g,' dolares ').replace(/\br\$/g,' reais ');
  if(/%|\b(?:percentual|porcentagem|percentagem|rentabilidade|por cento|taxa de retorno)\b/.test(text))
    return abstain('O extrato não calcula uma taxa percentual de retorno. Pergunte “Quanto ganhei ou perdi em reais?”.');
  if(/\b(?:quantos|quantas) (?!reais\b|dolares\b)|\b(?:quando|quantidade|vezes|datas?)\b/.test(text))
    return abstain('Posso consultar valores em dinheiro por competência. Escolha uma pergunta sobre saldo, resultado, aportes, resgates, tarifas ou efeito do câmbio ou do ativo.');
  if(/\b(?:reais|dolares)\s*\d|\d\s*(?:reais|dolares)\b/.test(text)) return abstain(guide);
  for(const p of PROFILES){
    const [first,last]=clean(p.name).split(' '), name=new RegExp(`\\b${first}(?: ${last})?\\b`);
    if(name.test(text)){if(p.id!==profileId) return abstain(`O extrato selecionado pertence a ${profile.name}. Selecione o perfil mencionado para consultar seus dados fictícios.`);text=text.replace(name,' ');}
  }
  if(/\b(?:ganhei|lucrei)\s+e\s+(?:quanto\s+)?perdi\b|\bperdi\s+e\s+(?:quanto\s+)?(?:ganhei|lucrei)\b/.test(text)) return abstain('O extrato informa o resultado líquido em reais. Pergunte “Quanto ganhei ou perdi?” para consultar esse valor.');
  const scope=periodOf(text,month);if(scope.error) return abstain(scope.error);
  text=scope.text;
  // Uma moeda como unidade pedida difere de “efeito do dólar”, sempre expresso em reais.
  if(/\b(?:euros?|eur|libras?|gbp|ienes?|jpy)\b/.test(text)) return abstain('A moeda solicitada não está disponível. O extrato traz valores em reais e o saldo de fechamento também tem equivalente em dólares.');
  const units=[];
  text=text.replace(/\b(?:(?:em|para|quantos)\s+)?(dolares|usd|reais|brl)\b|\b(?:em|para) dolar\b|\b(?:em|para) real\b/g,m=>{
    units.push(/dolar|usd/.test(m)?'USD':'BRL');return ' ';
  });
  if(new Set(units).size>1) return abstain('Escolha uma moeda por pergunta. O saldo de fechamento pode ser consultado em reais ou em equivalente em dólares.');
  let intent=intentOf(text);if(!intent) return abstain(guide);
  if(units.includes('USD')){
    if(intent!=='closing') return abstain('A conversão em dólares está disponível apenas para o saldo de fechamento. Os fluxos e os efeitos no resultado são apurados em reais.');
    intent='closingUsd';
  }
  const {requested,to,annual}=scope;
  const covered=requested.filter(m=>MONTHS.includes(m)&&m<=month);
  const coverage={from:requested[0],to,months:covered,expected:requested.length};
  const coverageLabel=`Cobertura de ${covered.length} de ${requested.length} ${requested.length===1?'mês':'meses'}`;
  if(to>month) return abstain(`O período pedido termina em ${monthName(to)}, depois do corte selecionado de ${monthName(month)}. ${coverageLabel} até esse corte.`,coverage);
  const required=pointKeys.includes(intent)?[intent==='opening'?requested[0]:to]:requested;
  if(required.some(m=>!covered.includes(m))) return abstain(`${coverageLabel} no período solicitado. A base começa em ${monthName(MONTHS[0])}. Faltam competências para confirmar o valor pedido.`,coverage);
  const keys=keysFor[intent]||[intent], values=Object.fromEntries(keys.map(k=>[k,0]));
  const citations=[];let last;
  for(const m of required){
    try {last=getReport(profileId,m,m===month?scenario:'completo');}catch{last=null;}
    if(!last||last.profileId!==profileId||last.month!==m) return abstain(`Não foi possível conferir o extrato de ${profile.name} em ${monthName(m)}.`,coverage);
    for(const key of keys){
      const refs=references(last,key), n=last[key];
      if(last.status?.[statusFor[key]]!=='verified'||!Number.isSafeInteger(n)||!refs.length||refs.some(x=>x.status!=='verified')){
        const affected=unique([...refs,...(['asset','fx'].includes(key)?references(last,'external'):[])]).filter(x=>x.status!=='verified');
        const issue=last.issues?.find(i=>i.code===(last.status?.external==='pending'?'EXTERNAL_SOURCE':'MISSING_QUOTE'));
        return abstain(`O valor pedido está pendente em ${monthName(m)}. ${issue?.message||'Faltam fontes conferidas para esse cálculo.'} Nenhum valor parcial foi usado.`,coverage,affected);
      }
      values[key]+=n;if(!Number.isSafeInteger(values[key])) return abstain('O total está fora da faixa de cálculo da demonstração.',coverage);
      citations.push(...refs);
    }
  }
  const period=annual&&!pointKeys.includes(intent)?`Acumulado de janeiro a ${monthName(to)}. ${coverageLabel}.`:`${monthName(required.at(-1))}.`;
  return {status:'answered',message:`${profile.name} · ${period} ${describe(intent,values,last)}`,citations:unique(citations),coverage};
}

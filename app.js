// Interface pública. Os valores, as verificações e as fontes vêm do motor determinístico.
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = (name,cls='') => `<svg class="ico ${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
const cash = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const dollars = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'USD'});
const quote = new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:4});
const monthFmt = new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'});
const shortMonth = new Intl.DateTimeFormat('pt-BR',{month:'short',timeZone:'UTC'});
const dateFmt = new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'});
const monthLabel = v => monthFmt.format(new Date(`${v}-15T12:00:00Z`));
const capitalize = v => v.charAt(0).toLocaleUpperCase('pt-BR')+v.slice(1);
const displayDate = d => /^\d{4}-\d\d-\d\d$/.test(d||'') ? dateFmt.format(new Date(`${d}T12:00:00Z`)) : 'Data pendente';
const finite = n => Number.isSafeInteger(n);
const amount = (n,signed=false,currency='BRL') => !finite(n) ? 'Pendente' : (n<0?'−':signed&&n>0?'+':'')+(currency==='USD'?dollars:cash).format(Math.abs(n)/100);
const tone = n => !finite(n)?'pending':n<0?'negative':n>0?'positive':'';
const BADGE = (ok,text) => `<span class="badge${ok?'':' warn'}">${esc(text|| (ok?'Conferido':'Pendente'))}</span>`;
const catalog = {
  opening:{label:'Saldo de abertura',icon:'wallet',signed:false}, closing:{label:'Saldo de fechamento',icon:'wallet',signed:false},
  change:{label:'Variação do saldo',icon:'activity',signed:true},closingUsd:{label:'Saldo equivalente em dólar',icon:'fx',signed:false,currency:'USD'},
  deposits:{label:'Aportes',icon:'deposit',signed:true},withdrawals:{label:'Resgates',icon:'withdraw',signed:true},
  asset:{label:'Variação dos ativos',icon:'trend',signed:true},fx:{label:'Variação do câmbio',icon:'fx',signed:true},
  fees:{label:'Taxas e custos',icon:'cost',signed:true},external:{label:'Movimentação líquida',icon:'deposit',signed:true},
  net:{label:'Resultado sem aportes e resgates',icon:'activity',signed:true},
  reconciliation:{label:'Conferência da composição',icon:'shield',signed:false},
};
const componentKeys=['asset','fx','deposits','withdrawals','fees'];
const scenarioValues=['completo','sem-cotacao','fluxo-sem-classe'];
let models,engine,state,active,profile,comparison,historyRows=[];
const results=new Map();
function report(profileId,month,scenario){
  const key=[profileId,month,scenario].join('/');
  if(!results.has(key)) results.set(key,engine.analyze(models.getRecord(profileId,month),{missingQuote:scenario==='sem-cotacao',unknownExternal:scenario==='fluxo-sem-classe'}));
  return results.get(key);
}
function valueFor(key){
  if(key==='fees' && active.status.feeSource==='verified' && finite(active.knownFees)) return active.knownFees;
  if(key==='reconciliation') return active.status.attribution==='verified'?0:null;
  return active[key];
}
function metricButton(key,cls,html){return `<button type="button" class="${cls}" data-source="${key}" aria-haspopup="dialog">${html}</button>`;}
function balance(){
  const r=active;
  const close=r.status.balance==='verified'?r.closing:r.lastConfirmed?.amount;
  const cutoff=r.status.balance==='verified'?r.dates.close:r.lastConfirmed?.date;
  $('#balance-content').innerHTML=`<p class="card-overline" id="balance-caption">${icon('wallet')}${r.status.balance==='verified'?'Saldo no fechamento':'Último saldo confirmado'}</p>
    <h2 id="balance-title">${metricButton(r.status.balance==='verified'?'closing':'opening','balance-title-button',`<span class="balance-value">${esc(amount(close))}</span>${icon('right')}`)}</h2>
    ${metricButton('closingUsd','usd-line',`<strong>${esc(amount(r.closingUsd,false,'USD'))}</strong> equivalentes ${icon('right')}`)}
    <p class="balance-date">Posição em ${esc(displayDate(cutoff))}${r.closingRate!=null?` <span aria-hidden="true">·</span> US$ 1 = R$ ${esc(quote.format(r.closingRate))}`:''}</p>
    <div class="balance-bottom">${metricButton('opening','',`<span>Na abertura</span><strong>${esc(amount(r.opening))}</strong>`)}${metricButton('change','',`<span>Variação do saldo</span><strong class="${r.change>0?'up':r.change<0?'down':''}">${esc(amount(r.change,true))}</strong>`)}</div>`;
}
function flowSentence(r){
  if(r.external>0){if(r.withdrawals===0)return `Você aportou ${amount(r.deposits)}.`;return `Seus aportes superaram os resgates em ${amount(r.external)}.`;}
  if(r.external<0){if(r.deposits===0)return `Você resgatou ${amount(Math.abs(r.withdrawals))}.`;return `Seus resgates superaram os aportes em ${amount(Math.abs(r.external))}.`;}
  return r.deposits===0&&r.withdrawals===0?'Não houve aportes nem resgates.':'Aportes e resgates se compensaram.';
}
function biggestDriver(r){
  if(r.status.attribution!=='verified')return '';
  const k=['fx','asset','fees'].sort((a,b)=>Math.abs(r[b])-Math.abs(r[a]))[0];const n=r[k];
  if(!n)return '';
  const noun={fx:'O câmbio',asset:'A variação dos ativos',fees:'As taxas'}[k],verb=k==='fees'?(n<0?'reduziram':'aumentaram'):(n<0?'reduziu':'aumentou');
  return `${noun} ${verb} o resultado em ${amount(Math.abs(n))}.`;
}
function narrative(r){
  if(r.status.net!=='verified')return {head:'O resultado do mês está pendente.',body:r.status.balance==='verified'?'O saldo está confirmado. Falta saber se um movimento foi aporte ou resgate para calcular o ganho ou a perda do plano.':'Faltam dados para calcular o ganho ou a perda do plano neste mês.'};
  let head;
  if(r.change>0&&r.net<0)head='Seu saldo subiu, mas o plano teve perda.';
  else if(r.change<0&&r.net>0)head='Seu saldo caiu, mesmo com ganho no plano.';
  else if(r.net>0)head=r.change===0?'O plano ganhou e o saldo ficou estável.':'Seu plano encerrou o mês com ganho.';
  else if(r.net<0)head=r.change===0?'O plano teve perda e o saldo ficou estável.':'Seu plano encerrou o mês com perda.';
  else head='O resultado do plano ficou em zero.';
  const flow=flowSentence(r);
  let setup=flow;
  if(r.change>0&&r.net<0){setup=r.withdrawals===0?`Seu aporte de ${amount(r.deposits)} compensou a perda do plano.`:`A entrada líquida de ${amount(r.external)} compensou a perda do plano.`;}
  if(r.change<0&&r.net>0){setup=`O resgate líquido de ${amount(Math.abs(r.external))} foi maior que o ganho do plano.`;}
  const why=r.status.attribution==='verified'?biggestDriver(r):'Falta uma cotação para separar o efeito dos ativos e do câmbio.';
  return {head,body:[setup,why].filter(Boolean).join(' ')};
}
function insight(){
  const r=active;
  if(comparison){$('#insight-content').innerHTML=`<p class="card-overline insight-kicker">${icon('layers')}Resumo do período</p><h2 class="insight-heading">Movimentação do período</h2><div class="conventional-metrics">${['external','net'].map(k=>metricButton(k,'conventional-metric',`<small>${esc(catalog[k].label)}</small><strong class="${tone(r[k])}">${esc(amount(r[k],true))}</strong>`)).join('')}</div>`;return;}
  const note=narrative(r);
  $('#insight-content').innerHTML=`<p class="card-overline insight-kicker">${icon('activity')}Leitura do mês</p><div class="insight-copy"><h2 class="insight-heading">${esc(note.head)}</h2><p class="insight-text">${esc(note.body)}</p></div>${metricButton('net','insight-foot',`<small>Resultado sem aportes e resgates</small><strong class="${tone(r.net)}">${esc(amount(r.net,true))}</strong>`)}`;
}
function ledger(){
  const max=Math.max(1,...componentKeys.map(k=>Math.abs(valueFor(k)||0)));
  const book=(key,text)=> metricButton(key,'bookend',`<span>${text}</span><strong>${esc(amount(active[key]))}</strong>${icon('right')}`);
  const rows=componentKeys.map(key=>{const cfg=catalog[key],val=valueFor(key),w=finite(val)?Math.max(val===0?0:1.5,Math.abs(val)/max*49):0;
    return metricButton(key,'component-row',`<span class="row-icon" data-kind="${key}">${icon(cfg.icon)}</span><span class="row-name">${cfg.label}${key==='fees'&&active.fees==null&&finite(val)?'<small>Cobrança documentada</small>':''}</span><span aria-hidden="true" class="micro-track${val<0?' neg':''}${!finite(val)?' empty':''}"><i style="width:${w.toFixed(2)}%"></i></span><span class="row-amount ${tone(val)}">${esc(amount(val,true))}</span>${icon('right')}`);
  }).join('');
  $('#ledger-content').innerHTML=`<div class="ledger-list">${book('opening','Saldo de abertura')}<div class="components">${rows}</div>${book('closing','Saldo de fechamento')}</div>`;
}
function noteText(){
  const r=active;
  if(r.status.attribution==='verified')return 'A soma dos cinco componentes coincide com a variação do saldo. Diferença de R$ 0,00.';
  if(r.status.net==='verified'){
    const missing=(r.evidence.fx||[]).find(x=>x.status==='missing');
    return `A cotação${missing?' de '+displayDate(missing.date):' intermediária'} está ausente. Saldo, resultado e cobranças documentadas seguem disponíveis. A divisão entre ativo e câmbio aguarda a fonte.`;
  }
  if(r.status.balance==='verified')return 'O saldo e a cobrança documentada continuam disponíveis. Falta classificar o movimento na origem para publicar o resultado e sua composição.';
  return r.issues[0]?.message||'A conciliação aguarda as fontes indicadas.';
}
function verification(){
  const r=active;
  const checks=[['closing','Saldo de fechamento',r.status.balance],['net','Resultado líquido',r.status.net],['reconciliation','Composição por causa',r.status.attribution]];
  $('#verification-content').innerHTML=`<ul class="verify-list">${checks.map(([key,label,status])=>`<li>${metricButton(key,`verify-line${status==='verified'?'':' warn'}`,`${icon(status==='verified'?'shield':'clock')}<span class="verify-name">${label}</span>${BADGE(status==='verified')}`)}</li>`).join('')}</ul><p class="health-note${r.status.attribution==='verified'?'':' warn'}">${icon(r.status.attribution==='verified'?'check':'info')}<span>${esc(noteText())}</span></p>`;
}
function history(label){
  const expanded=$('#history-content .table-details')?.open||false;
  historyRows=models.MONTHS.map(month=>report(state.profileId,month,month===state.month?state.scenario:'completo'));
  const max=Math.max(1,...historyRows.map(r=>Math.abs(r.net||0)));
  const buttons=historyRows.map(r=>{const n=r.net,short=shortMonth.format(new Date(`${r.month}-15T12:00:00Z`)).replace('.','');const pretty=capitalize(monthLabel(r.month));const txt=`${pretty}, resultado ${amount(n,true)}`;
    return `<button type="button" data-month="${esc(r.month)}" class="history-month" aria-label="${esc(txt)}" title="${esc(txt)}" aria-pressed="${r.month===state.month}"><span class="bar-space" aria-hidden="true"><i class="history-bar ${!finite(n)?'unavailable':n<0?'neg':n===0?'zero':''}" style="height:${(finite(n)?Math.max(2,Math.abs(n)/max*40):8).toFixed(2)}px"></i></span><span class="month-label">${esc(short)}</span></button>`;}).join('');
  const trs=[...historyRows].reverse().map(r=>`<tr><th scope="row"><button type="button" data-month="${esc(r.month)}" aria-label="Abrir ${esc(monthLabel(r.month))}">${esc(capitalize(monthLabel(r.month)))}</button></th><td>${esc(amount(r.closing))}</td><td class="${tone(r.net)}">${esc(amount(r.net,true))}</td></tr>`).join('');
  $('#history-content').innerHTML=`<div class="history-inner"><div class="history-chart" role="group" aria-label="Resultado líquido de cada fechamento">${buttons}</div><div class="history-foot"><p class="history-readout"><strong>${esc(label)}</strong> <span aria-hidden="true">·</span> Resultado líquido ${esc(amount(active.net,true))}.</p>${state.scenario!=='completo'?'<p class="history-readout">A simulação afeta apenas o mês selecionado.</p>':''}<a class="history-jump" href="#visao-geral">Ver resumo do mês ↑</a></div><details class="table-details"${expanded?' open':''}><summary>${icon('table')} Ver valores em tabela ${icon('chevron','table-chevron')}</summary><table class="history-table"><caption class="sr-only">Histórico de fechamentos fictícios de ${esc(profile.name)}</caption><thead><tr><th scope="col">Período</th><th scope="col">Saldo final</th><th scope="col">Resultado líquido</th></tr></thead><tbody>${trs}</tbody></table></details></div>`;
}
function render(announce=false){
  profile=models.PROFILES.find(p=>p.id===state.profileId); active=report(state.profileId,state.month,state.scenario); const label=capitalize(monthLabel(state.month));
  $('#profile').value=state.profileId;$('#period').value=state.month;$('#scenario').value=state.scenario;
  $('.intro-copy .kicker').innerHTML=`<span class="kicker-stroke"></span> Extrato do plano <span aria-hidden="true">/</span> ${esc(profile.plan)}`;
  balance();insight();ledger();verification();history(label);
  document.title=`${profile.name} · ${label} | Fechamento Claro`;
  if(announce)$('#announcer').textContent=`Extrato atualizado. ${profile.name}, ${label}. Saldo ${amount(active.closing)}. Resultado líquido ${amount(active.net,true)}.`;
  window.dispatchEvent(new CustomEvent('fechamento:change',{detail:{profileId:state.profileId,month:state.month,scenario:state.scenario}}));
}
function update(data){
  state={...state,...data};try{const url=new URL(location.href);url.searchParams.set('perfil',state.profileId);url.searchParams.set('mes',state.month);url.searchParams.set('cenario',state.scenario);window.history.replaceState(null,'',url);}catch{/* O demonstrativo também funciona em incorporação sem histórico. */}
  render(true);
}
function refsFor(key){
  if(key==='reconciliation'){
    const firstMissing=active.status.net==='pending'?active.evidence.external:active.evidence.fx;
    if(active.status.attribution!=='verified')return firstMissing||[];
    const combined=['opening','closing','deposits','withdrawals','fx','fees'].flatMap(k=>active.evidence[k]||[]);
    return Array.from(new Map(combined.map(source=>[source.id+'|'+source.title,source])).values());
  }
  if(key==='fees'&&active.fees==null&&finite(valueFor('fees')))return active.evidence.knownFees||active.evidence.fees||[];
  if(['asset','fx'].includes(key)&&active.status.net==='pending'){
    const blocked=(active.evidence.net||[]).filter(s=>s.status!=='verified');
    return [...new Map([...blocked,...(active.evidence[key]||[])].map(s=>[s.id+'|'+s.title,s])).values()];
  }
  return active.evidence[key]||[];
}
function formulaFor(key){
  if(key==='reconciliation'){
    if(active.status.attribution!=='verified')return noteText();
    const terms=componentKeys.map(k=>amount(valueFor(k),true)).join(' ');
    return `${amount(active.opening)} ${terms} = ${amount(active.closing)}. A soma coincide com o saldo de fechamento informado pelo extrato.`;
  }
  if(key==='fees'&&active.fees==null&&finite(valueFor('fees')))return `${active.formulas.knownFees||`Cobrança documentada de ${amount(Math.abs(valueFor('fees')))}.`} O faturamento confirma essa tarifa. A decomposição completa do resultado continua pendente.`;
  if(['asset','fx'].includes(key)&&!finite(valueFor(key))){
    if(active.status.net==='pending')return 'O movimento ainda precisa ser classificado na origem. Sem confirmar os aportes e os resgates, o resultado líquido e sua atribuição completa ficam pendentes.';
    const missing=(active.evidence.fx||[]).find(s=>s.status==='missing');
    if(missing)return `Falta a cotação de ${displayDate(missing.date)}. As posições de abertura e fechamento permitem calcular o resultado líquido, mas são insuficientes para separar o que veio dos ativos e do câmbio.`;
  }
  return active.formulas[key]||'Verifique os registros datados abaixo.';
}
function showSource(key){
  if(!catalog[key])return;
  const cfg=catalog[key],val=valueFor(key),ok=finite(val),refs=refsFor(key);
  const sortRefs=[...refs].sort((a,b)=>(b.status==='verified'?0:1)-(a.status==='verified'?0:1));
  const extra=key==='asset'||key==='fx'?'<p class="event-detail">Em cada intervalo, aplicamos a variação do preço ao câmbio anterior. O efeito da mudança do câmbio usa o preço atualizado.</p>':'';
  $('#source-content').innerHTML=`<h2 id="dialog-title" class="dialog-title">${esc(cfg.label)}</h2><p class="dialog-period">${esc(profile.name)} <span aria-hidden="true">·</span> ${esc(capitalize(monthLabel(state.month)))}</p><div class="dialog-value"><strong class="${cfg.signed?tone(val):ok?'':'pending'}">${key==='reconciliation'&&ok?'Diferença de ':''}${esc(amount(val,!!cfg.signed,cfg.currency||'BRL'))}</strong>${BADGE(ok,key==='fees'&&active.fees==null&&ok?'Cobrança documentada':undefined)}</div>
    <div class="dialog-formula"><h3>${ok?'Como chegamos a esse valor':'Por que está pendente'}</h3><p>${esc(formulaFor(key))}</p>${extra}</div><h3 class="sources-heading">Fontes do demonstrativo</h3><ul class="source-list">${sortRefs.map(s=>`<li class="source-line"><div class="event-top">${icon(s.status==='verified'?'file':'clock')}<strong>${esc(s.title)}</strong></div><div class="event-meta"><time${/^\d{4}-\d\d-\d\d$/.test(s.date)?` datetime="${esc(s.date)}"`:''}>${esc(displayDate(s.date))}</time><span aria-hidden="true">·</span><code>${esc(s.id)}</code>${s.version?`<span aria-label="Versão ${esc(s.version)}">v${esc(s.version)}</span>`:''}${s.status!=='verified'?`<span class="source-warning">${s.status==='missing'?'Fonte ausente':'Divergência'}</span>`:''}</div><p class="event-detail">${esc(s.detail)}</p></li>`).join('')}</ul>`;
  const dialog=$('#source-dialog');if(!dialog.open){dialog.showModal();dialog.scrollTop=0;}
}
function watchNav(){
  const nav=[...document.querySelectorAll('.primary-nav a')],wanted=nav.map(a=>$(a.getAttribute('href')));
  const highlight=id=>nav.forEach(a=>{if(a.hash===id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  nav.forEach(a=>a.addEventListener('click',()=>highlight(a.hash)));let queued=false;
  const sync=()=>{queued=false;if(!wanted[0])return;const atBottom=window.scrollY>130&&window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-5;const current=atBottom?wanted.at(-1):[...wanted].reverse().find(el=>el.getBoundingClientRect().top<Math.min(140,window.innerHeight*.22))||wanted[0];highlight('#'+current.id);};
  window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(sync);}},{passive:true});sync();
}
async function start(){
  [models,engine]=await Promise.all([import('./data.js'),import('./engine.js')]);
  const query=new URLSearchParams(location.search),requested=query.get('perfil'),month=query.get('mes'),scenario=query.get('cenario');
  state={profileId:models.PROFILES.some(p=>p.id===requested)?requested:models.DEFAULT_PROFILE,month:models.MONTHS.includes(month)?month:models.DEFAULT_MONTH,scenario:scenarioValues.includes(scenario)?scenario:'completo'};comparison=query.get('modo')==='convencional';
  $('#profile').innerHTML=models.PROFILES.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
  $('#period').innerHTML=[...models.MONTHS].reverse().map(m=>`<option value="${esc(m)}">${esc(capitalize(monthLabel(m)))}</option>`).join('');
  render();for(const id of ['profile','period','scenario'])$('#'+id).disabled=false;
  $('#profile').addEventListener('change',e=>update({profileId:e.target.value}));$('#period').addEventListener('change',e=>update({month:e.target.value}));$('#scenario').addEventListener('change',e=>update({scenario:e.target.value}));
  document.addEventListener('click',e=>{const src=e.target.closest('[data-source]');if(src){showSource(src.dataset.source);return;}const sel=e.target.closest('button[data-month]');if(sel){const month=sel.dataset.month,wasTable=Boolean(sel.closest('table'));update({month});const target=wasTable?`#history-content table [data-month="${month}"]`:`#history-content .history-month[data-month="${month}"]` ;$(target)?.focus({preventScroll:true});}});
  const dialog=$('#source-dialog');dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();});watchNav();
  // O extrato e suas memórias já funcionam mesmo se a consulta opcional estiver indisponível.
  if (!$('#perguntas')) return;
  try {
    const { mountQuestions }=await import('./questions-ui.js');
    mountQuestions({getContext:()=>({...state,profileName:profile.name,scenarioLabel:$('#scenario').selectedOptions?.[0]?.textContent,getReport:report})});
  } catch {
    $('#question-loading').hidden=true;
    $('#question-controls').hidden=true;
    $('#question-unavailable').hidden=false;
  }
}
export const ready=start().catch(err=>{const fatal=$('#fatal');fatal.hidden=false;fatal.textContent='Não foi possível carregar este extrato. Abra o endereço publicado ou recarregue a página para tentar novamente.';console.error('Falha ao carregar o demonstrativo.',err);});

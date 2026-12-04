import { answerQuestion } from './questions.js';

const monthFormat = new Intl.DateTimeFormat('pt-BR', {month:'long', year:'numeric', timeZone:'UTC'});
const monthName = month => monthFormat.format(new Date(`${month}-15T12:00:00Z`));
const dateName = date => /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date.split('-').reverse().join('/') : 'Data indisponível';
const sourceState = c => c.status==='missing' ? (c.version==null?'Fonte ausente':'Registro incompleto') : ({verified:'Registro conferido', mismatch:'Registro divergente'})[c.status] || 'Registro pendente';
const plural = (n, singular, many) => `${n} ${n === 1 ? singular : many}`;

/** O estado dura apenas nesta página. O histórico de perguntas e as entradas não são enviados. */
export function mountQuestions({getContext, doc=document, events=window, answer=answerQuestion}) {
  const $ = id => doc.querySelector('#' + id);
  const el = (tag, className, text) => {
    const node=doc.createElement(tag);
    if (className) node.className=className;
    if (text!=null) node.textContent=text;
    return node;
  };
  const input=$('question-input'), form=$('question-form'), result=$('question-answer'), title=$('question-answer-title');
  const evidence=$('question-evidence'), monthSelect=$('question-source-month'), list=$('question-source-list');
  const dialog=$('question-source-dialog');
  let asked='', citations=[], opener=null, byMonth=new Map();

  function sourceList(indices) {
    const ul=el('ul','question-source-links');
    for (const index of indices) {
      const c=citations[index], li=el('li'), button=el('button','question-source-link'), copy=el('span','question-source-copy');
      button.type='button';
      button.dataset.questionCitation=String(index);
      button.setAttribute('aria-haspopup','dialog');
      copy.append(el('strong','',c.title), el('small','',`${dateName(c.date)} · ${c.id}`));
      if (c.status!=='verified') copy.append(el('span','question-source-warning',sourceState(c)));
      const arrow=el('span','question-source-arrow','›');
      arrow.setAttribute('aria-hidden','true');
      button.append(copy,arrow);
      li.append(button); ul.append(li);
    }
    return ul;
  }

  function renderSources(month) {
    const indices=byMonth.get(month) || [];
    list.replaceChildren(sourceList(indices.slice(0,4)));
    if (indices.length>4) {
      const extra=el('details','question-more');
      extra.append(el('summary','',`Mais ${plural(indices.length-4,'registro','registros')} deste fechamento`),sourceList(indices.slice(4)));
      list.append(extra);
    }
  }

  function setSources(refs) {
    citations=refs;
    byMonth=new Map();
    list.replaceChildren(); monthSelect.replaceChildren();
    for (let i=0;i<refs.length;i++) {
      if (!byMonth.has(refs[i].month)) byMonth.set(refs[i].month,[]);
      byMonth.get(refs[i].month).push(i);
    }
    const months=[...byMonth.keys()].sort().reverse();
    evidence.hidden=months.length===0;
    if (!months.length) return;
    // A fonte que falta precisa ser tão fácil de abrir quanto um registro confirmado.
    const blocked=i=>citations[i].status!=='verified';
    for (const indices of byMonth.values()) indices.sort((a,b)=>Number(blocked(b))-Number(blocked(a)));
    const first=months.find(m=>byMonth.get(m).some(blocked)) || months[0];
    const count=plural(refs.length,'referência','referências');
    $('question-proof-count').textContent=months.length===1 ? `${count} no fechamento de ${monthName(first)}.` : `${count} em ${plural(months.length,'fechamento','fechamentos')}. Escolha um mês para conferir.`;
    $('question-month-picker').hidden=months.length===1;
    for (const month of months) {
      const option=el('option','',monthName(month)); option.value=month; monthSelect.append(option);
    }
    monthSelect.value=first;
    renderSources(first);
  }

  function showAnswer(question,focus) {
    const context=getContext();
    let response;
    try { response=answer(question,context); }
    catch { response={status:'abstained',message:'Não foi possível consultar os registros agora. As fontes individuais continuam disponíveis na composição do mês.',citations:[]}; }
    const confirmed=response.status==='answered';
    asked=question;
    result.dataset.status=response.status;
    $('question-answer-status').textContent=confirmed?'Resposta do extrato':'Sem resposta confirmada';
    title.textContent=question;
    $('question-message').textContent=response.message;
    setSources(response.citations);
    result.hidden=false;
    if (focus) title.focus();
    else $('question-update').textContent=`Resposta atualizada para ${context.profileName}, ${monthName(context.month)}. ${response.message}`;
  }

  function sync() {
    const context=getContext();
    $('question-context-label').textContent=`${context.profileName} · ${monthName(context.month)}`;
    const scenario=$('question-context-scenario');
    scenario.textContent=context.scenarioLabel || '';
    scenario.hidden=context.scenario==='completo' || !scenario.textContent;
    if (dialog.open) dialog.close();
    if (asked) showAnswer(asked,false);
  }

  function submit() {
    const text=input.value.trim();
    if (!text) {
      input.setCustomValidity('Escreva uma pergunta para consultar o extrato.');
      input.reportValidity(); input.focus(); return;
    }
    input.setCustomValidity('');
    input.value=text;
    showAnswer(text,true);
  }
  form.addEventListener('submit',event=>{ event.preventDefault(); submit(); });
  $('question-examples').addEventListener('click',event=>{
    const example=event.target.closest('button[data-question-example]');
    if (example) { input.value=example.textContent; submit(); }
  });
  input.addEventListener('input',()=>{
    input.setCustomValidity('');
    if (asked && input.value.trim()!==asked) {
      asked=''; result.hidden=true; setSources([]); $('question-update').textContent='';
    }
  });
  monthSelect.addEventListener('change',()=>renderSources(monthSelect.value));
  list.addEventListener('click',event=>{
    const button=event.target.closest('button[data-question-citation]');
    const c=button && citations[Number(button.dataset.questionCitation)];
    if (!c) return;
    opener=button;
    $('question-source-title').textContent=c.title;
    $('question-source-context').textContent=`${getContext().profileName} · Fechamento de ${monthName(c.month)} · Dados fictícios`;
    const absent=c.status==='missing' && c.version==null;
    $('question-source-id-label').textContent=absent?'Identificador esperado':'Identificador';
    $('question-source-id').textContent=c.id;
    $('question-source-date-label').textContent=absent?'Data de referência':'Data do registro';
    $('question-source-date').textContent=dateName(c.date);
    $('question-source-version-row').hidden=c.version==null;
    $('question-source-version').textContent=c.version ?? '';
    $('question-source-status').textContent=sourceState(c);
    $('question-source-detail').textContent=c.detail;
    dialog.dataset.status=c.status;
    dialog.showModal();
    dialog.scrollTop=0;
  });
  dialog.addEventListener('close',()=>{
    if (opener?.isConnected) opener.focus({preventScroll:true});
    opener=null;
  });
  dialog.addEventListener('click',event=>{
    if (event.target!==dialog) return;
    const r=dialog.getBoundingClientRect();
    if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
  });
  events.addEventListener('fechamento:change',sync);
  sync();
  $('question-loading').hidden=true;
  $('question-controls').hidden=false;
}

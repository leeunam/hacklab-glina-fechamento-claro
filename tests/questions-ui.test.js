// Integração dos controles com o motor real. O DOM simulado não mede layout ou compreensão humana.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { mountQuestions } from '../questions-ui.js';

const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const examples=[...html.matchAll(/<button[^>]*\bdata-question-example[^>]*>([^<]+)<\/button>/g)].map(m=>m[1]);
class Node {
  constructor(tag='div') {
    Object.assign(this,{tag,children:[],listeners:{},dataset:{},attrs:{},textContent:'',hidden:false,value:'',isConnected:true});
  }
  addEventListener(type,fn) { (this.listeners[type]??=[]).push(fn); }
  fire(type,target=this) { for (const fn of this.listeners[type]||[]) fn({target,preventDefault(){}}); }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children=nodes; }
  setAttribute(key,value) { this.attrs[key]=value; }
  focus() { this.focused=true; }
  setCustomValidity(message) { this.error=message; }
  reportValidity() { this.validated=true; }
  showModal() { this.open=true; }
  close() { this.open=false; this.fire('close'); }
  closest(selector) { return this.tag==='button' && (selector==='button[data-question-citation]' && 'questionCitation' in this.dataset || selector==='button[data-question-example]' && 'questionExample' in this.dataset) ? this : null; }
}
function setup() {
  const nodes=new Map([...html.matchAll(/<([\w-]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)].map(([,tag,attrs,id])=>{
    const node=new Node(tag); node.hidden=/\shidden(?:\s|$)/.test(attrs); return ['#'+id,node];
  }));
  const doc={querySelector:selector=>nodes.get(selector),createElement:tag=>new Node(tag)}, events=new Node();
  const $=id=>doc.querySelector('#'+id);
  const context={profileId:'clara',profileName:'Clara Martins',month:'2026-11',scenario:'completo',scenarioLabel:'Dados completos'};
  mountQuestions({getContext:()=>context,doc,events});
  const change=data=>{Object.assign(context,data);events.fire('fechamento:change');};
  const type=text=>{const field=$('question-input');field.value=text;field.fire('input');};
  const submit=text=>{type(text);$('question-form').fire('submit');};
  const example=text=>{const button=new Node('button');button.dataset.questionExample='';button.textContent=text;$('question-examples').fire('click',button);};
  const descendants=n=>n.children.flatMap(x=>[x,...descendants(x)]);
  const sourceButtons=()=>descendants($('question-source-list')).filter(x=>x.tag==='button');
  const source=(contains='')=>{const button=sourceButtons().find(b=>descendants(b).some(x=>x.textContent.includes(contains)));assert.ok(button,`Fonte ${contains}`);$('question-source-list').fire('click',button);return button;};
  return {$,context,change,type,submit,example,sourceButtons,source};
}

test('perguntas na interface · atalho de taxas, fonte datada e volta à resposta',()=>{
  assert.equal(examples.length,3);
  assert.match(html,/href="#perguntas"[^>]*>Perguntas</);
  assert.match(html,/aria-labelledby="question-source-title"/);
  const {$,example,source}=setup();
  assert.equal($('question-controls').hidden,false);
  assert.equal($('question-answer').hidden,true);
  example(examples[0]);
  assert.equal($('question-input').value,examples[0]);
  assert.equal($('question-answer-title').focused,true);
  assert.equal($('question-answer').dataset.status,'answered');
  assert.match($('question-message').textContent,/R\$ 100,00/);
  const opener=source('FAT-CL-20261130-TA');
  assert.equal(opener.attrs['aria-haspopup'],'dialog');
  assert.equal($('question-source-dialog').open,true);
  assert.equal($('question-source-title').textContent,'Cobrança documentada');
  assert.equal($('question-source-date').textContent,'30/11/2026');
  assert.match($('question-source-detail').textContent,/100,00/);
  $('question-source-dialog').close();
  assert.equal(opener.focused,true);
});

test('perguntas na interface · acumulado, escolha da fonte em outro mês e atualização dos filtros',()=>{
  const {$,context,change,example,source}=setup();
  example(examples[1]);
  assert.match($('question-message').textContent,/perda de R\$ 430,00/);
  const months=$('question-source-month');
  assert.equal($('question-month-picker').hidden,false);
  assert.equal(months.children.length,11);
  assert.equal(months.value,'2026-11');
  months.value='2026-01';months.fire('change');source('EXT-CL-');
  assert.match($('question-source-context').textContent,/Clara Martins · Fechamento de janeiro de 2026/);
  assert.equal(context.month,'2026-11');
  $('question-source-dialog').close();
  change({profileId:'rafael',profileName:'Rafael Costa',month:'2026-10'});
  assert.match($('question-message').textContent,/Rafael Costa/);
  assert.match($('question-context-label').textContent,/outubro de 2026/);
  assert.equal(months.children.length,10);
  change({scenario:'fluxo-sem-classe',scenarioLabel:'Fluxo sem classificação'});
  assert.equal($('question-answer').dataset.status,'abstained');
  assert.equal($('question-context-scenario').hidden,false);
  assert.match($('question-message').textContent,/pendente em outubro de 2026/);
  source('Movimento sem classificação');
  assert.equal($('question-source-status').textContent,'Registro incompleto');
  assert.equal($('question-source-id-label').textContent,'Identificador');
});

test('perguntas na interface · fonte ausente, campo livre, fora do recorte e limpeza da resposta',()=>{
  const {$,change,submit,type,example,source,sourceButtons}=setup();
  example(examples[2]);
  assert.match($('question-message').textContent,/2\.040,00/);
  change({scenario:'sem-cotacao',scenarioLabel:'Sem cotação intermediária'});
  assert.equal($('question-answer').dataset.status,'abstained');
  source('FX-CL-20261116');
  assert.equal($('question-source-status').textContent,'Fonte ausente');
  assert.equal($('question-source-date').textContent,'16/11/2026');
  assert.equal($('question-source-id-label').textContent,'Identificador esperado');
  assert.equal($('question-source-version-row').hidden,true);
  $('question-source-dialog').close();
  submit('Qual foi meu saldo em dólares?');
  assert.equal($('question-answer').dataset.status,'answered');
  assert.match($('question-message').textContent,/US\$ 11\.180,00/);
  type('Quem vencerá a copa?');
  assert.equal($('question-answer').hidden,true);
  assert.equal(sourceButtons().length,0);
  $('question-form').fire('submit');
  assert.equal($('question-answer').dataset.status,'abstained');
  assert.equal($('question-evidence').hidden,true);
  submit('Quanto rendeu em dezembro de 2026?');
  assert.match($('question-message').textContent,/depois do corte/);
  submit('   ');
  assert.equal($('question-input').validated,true);
  assert.equal($('question-answer').hidden,true);
});

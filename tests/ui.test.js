// Integração de apresentação com DOM simulado. Não mede layout, acessibilidade real ou compreensão humana.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PROFILES, MONTHS, getRecord } from '../data.js';
import { analyze } from '../engine.js';

const keys = ['asset','fx','deposits','withdrawals','fees'];
const scenarios = ['completo','sem-cotacao','fluxo-sem-classe'];
const htmlText = s => s.replace(/<[^>]+>/g,' ').replaceAll('\u00a0',' ').replace(/\s+/g,' ').trim();
const currency = (value,signed=true,code='BRL') => {
  if (value === null) return 'Pendente';
  const sign = value<0?'−':signed&&value>0?'+':'';
  return sign+new Intl.NumberFormat('pt-BR',{style:'currency',currency:code}).format(Math.abs(value)/100).replaceAll('\u00a0',' ');
};
const globalNames = ['document','location','window','CustomEvent'];
class ElementModel {
  constructor(id='') { Object.assign(this,{id,innerHTML:'',value:'',open:false,disabled:true,attrs:{},listeners:new Map()}); }
  addEventListener(type,fn) { const list=this.listeners.get(type)||[];list.push(fn);this.listeners.set(type,list); }
  dispatch(type,event={target:this}) { for(const fn of this.listeners.get(type)||[]) fn(event); }
  setAttribute(k,v) { this.attrs[k]=v; }
  getAttribute(k) { return this.attrs[k]||null; }
  removeAttribute(k) { delete this.attrs[k]; }
  showModal() { this.open=true; }
  close() { this.open=false; }
  getBoundingClientRect() { return {top:500,bottom:820,left:0,right:500}; }
  focus() { this.focused=true; }
}
async function setup(file,tag,url) {
  const nodes = new Map([...file.matchAll(/\bid="([^"]+)"/g)].map(m=>['#'+m[1],new ElementModel(m[1])]));
  nodes.set('.intro-copy .kicker',new ElementModel());
  const navPart=file.match(/<nav class="primary-nav"[^>]*>([\s\S]*?)<\/nav>/)[1];
  const nav=[...navPart.matchAll(/href="(#[^"]+)"/g)].map(m=>{const a=new ElementModel();a.hash=m[1];a.setAttribute('href',m[1]);return a;});
  const doc=new ElementModel();
  doc.querySelector=k=>{
    if(k.startsWith('#history-content ')&&!nodes.has(k)) nodes.set(k,new ElementModel());
    return nodes.get(k)||null;
  };
  doc.querySelectorAll=k=>k==='.primary-nav a'?nav:[];
  doc.documentElement={scrollHeight:1600};
  const win={history:{replaceState(a,b,u){globalThis.location=new URL(u);}},addEventListener(){},dispatchEvent(){},scrollY:0,innerHeight:800};
  Object.assign(globalThis,{document:doc,location:new URL(url),window:win,CustomEvent:class{constructor(type,options){Object.assign(this,{type,...options});}}});
  const app=await import(new URL(`../app.js?ui-test=${tag}`,import.meta.url));
  await app.ready;
  const el=selector=>{const found=doc.querySelector(selector);assert.ok(found,`Elemento presente: ${selector}`);return found;};
  for(const k of ['#profile','#period','#scenario'])assert.equal(el(k).disabled,false,`Seletor ativo: ${k}`);
  const select=(id,value)=>{const x=el('#'+id);x.value=value;x.dispatch('change');};
  const open=key=>{doc.dispatch('click',{target:{closest:selector=>selector==='[data-source]'?{dataset:{source:key}}:null}});assert.equal(el('#source-dialog').open,true);return htmlText(el('#source-content').innerHTML);};
  const close=()=>el('#source-dialog').close();
  const pickMonth=month=>{const target={dataset:{month},closest:()=>null};doc.dispatch('click',{target:{closest:s=>s==='button[data-month]'?target:null}});};
  return {el,select,open,close,pickMonth,text:selector=>htmlText(el(selector).innerHTML)};
}

test('interface em DOM simulado · 108 combinações, fontes, links e comparador',async()=>{
  const file=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const saved=new Map(globalNames.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  try {
    let ui=await setup(file,'default','https://demonstrativo.example/');
    assert.match(ui.text('#balance-content'),/R\$ 55\.900,00/);
    assert.match(ui.text('#balance-content'),/US\$ 11\.180,00/);
    assert.match(ui.text('#insight-content'),/−R\$ 1\.100,00/);
    assert.match(ui.text('#insight-content'),/O câmbio reduziu o resultado em R\$ 2\.040,00/);
    assert.match(ui.open('fx'),/FX-CL-20261116/); ui.close();
    ui.pickMonth('2026-10');assert.equal(ui.el('#period').value,'2026-10');
    assert.match(ui.text('#insight-content'),/Seu saldo caiu, mesmo com ganho/);
    let count=0,negative=0;
    for(const person of PROFILES){ui.select('profile',person.id);
      for(const month of MONTHS){ui.select('period',month);
        for(const s of scenarios){
          ui.select('scenario',s);
          const r=analyze(getRecord(person.id,month),{missingQuote:s==='sem-cotacao',unknownExternal:s==='fluxo-sem-classe'});
          const label=`${person.id}, ${month}, ${s}`;
          const balance=ui.text('#balance-content'),interpretation=ui.text('#insight-content'),verification=ui.text('#verification-content');
          const ledger=ui.el('#ledger-content').innerHTML,history=ui.el('#history-content').innerHTML;
          assert.ok(balance.includes(currency(r.closing,false)),label);assert.ok(balance.includes(currency(r.closingUsd,false,'USD')),label);
          assert.ok(interpretation.includes(currency(r.net)),label);
          assert.equal((ledger.match(/class="component-row"/g)||[]).length,5,label);
          assert.equal((history.match(/class="history-month"/g)||[]).length,12,label);
          assert.ok(history.includes(`data-month="${month}"`),label);
          for(const key of keys){
            const button=ledger.match(new RegExp(`<button\\b[^>]*\\bdata-source="${key}"[^>]*>[\\s\\S]*?</button>`));
            assert.ok(button,`${key} em ${label}`);
            const v=key==='fees'?r.knownFees:r[key];
            assert.ok(htmlText(button[0]).includes(currency(v)),`${key} em ${label}`);
            const detail=ui.open(key);
            assert.ok(detail.includes(currency(v)),`${key} em ${label}`);
            assert.ok(detail.includes('Fontes do demonstrativo'),label);
            assert.ok(r.evidence[key].every(ref=>detail.includes(ref.id)),`Fontes de ${key} em ${label}`);
            if(s==='sem-cotacao'&&['fx','asset'].includes(key)){
              const missing=r.evidence.fx.find(x=>x.status==='missing');
              assert.ok(detail.includes('Fonte ausente')&&detail.includes(missing.id),label);
              assert.ok(detail.includes(missing.date.split('-').reverse().join('/')),label);
            }
            if(s==='fluxo-sem-classe'&&['fx','asset'].includes(key)){
              assert.ok(detail.includes('Movimento sem classificação')&&detail.includes('Fonte ausente'),label);
            }
            ui.close();
          }
          if(s==='completo'){
            assert.ok(verification.includes('R$ 0,00'),label); if(r.net<0)negative++;
          }else{
            assert.doesNotMatch(interpretation,/O câmbio (reduziu|aumentou)/,label);
            if(s==='sem-cotacao')assert.ok(verification.includes('ausente'),label);
            else assert.ok(interpretation.includes('resultado do mês está pendente'),label);
          }
          count++;
        }
      }
    }
    assert.equal(count,108);assert.equal(negative,21);
    ui=await setup(file,'comparison','https://demonstrativo.example/?perfil=rafael&mes=2026-11&cenario=sem-cotacao&modo=convencional');
    assert.equal(ui.el('#profile').value,'rafael');assert.equal(ui.el('#scenario').value,'sem-cotacao');
    assert.match(ui.text('#insight-content'),/Movimentação do período/);assert.doesNotMatch(ui.text('#insight-content'),/Leitura do mês/);
    assert.match(ui.text('#insight-content'),/−R\$ 785,00/);
    ui=await setup(file,'fallback','https://demonstrativo.example/?perfil=desconhecido&mes=2030-12&cenario=inexistente');
    assert.deepEqual(['profile','period','scenario'].map(id=>ui.el('#'+id).value),['clara','2026-11','completo']);
  } finally {
    for(const [k,d] of saved) { if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]; }
  }
});

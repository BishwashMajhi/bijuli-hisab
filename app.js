
import {calcBill,unitsFromReadings} from './tariff.js';
const $=id=>document.getElementById(id);
const fmt=n=>'Rs '+Number(n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
let meter=5, vatMode='whole';
const KEY='bijuli-hisab-history-v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch{return[]}};
const save=h=>localStorage.setItem(KEY,JSON.stringify(h));
function seg(id,attr,cb){$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  [...$(id).children].forEach(x=>x.classList.toggle('on',x===b));cb(b.dataset[attr]);render();});}
seg('meterSeg','m',v=>meter=+v);
seg('vatSeg','v',v=>vatMode=v);
['units','prev','curr','month'].forEach(id=>$(id).addEventListener('input',()=>{
  if(id==='prev'||id==='curr'){const u=unitsFromReadings($('prev').value,$('curr').value);
    if(u!==null)$('units').value=u;}
  render();}));
$('unitsRange').addEventListener('input',e=>{$('units').value=e.target.value;render();});
function render(){
  const u=Math.max(0,parseFloat($('units').value)||0);
  $('unitsRange').value=Math.min(400,u);
  const b=calcBill(u,meter,vatMode);
  $('total').textContent=fmt(b.total);
  $('totalSub').textContent=u?`${u} units · ${meter}A meter · avg ${fmt(b.perUnit)}/unit · ≈ ${fmt(b.total/30)}/day`:'Enter units used';
  $('energy').textContent=fmt(b.energy);$('service').textContent=fmt(b.service);
  $('vat').textContent=b.vatFree?'Rs 0 (VAT-free ≤150)':fmt(b.vat);
  $('tbody').innerHTML=b.rows.map(r=>`<tr><td>${r.label}</td><td>${r.qty}</td><td>${fmt(r.rate)}</td><td>${fmt(r.amount)}</td></tr>`).join('')
    +`<tr><td>Service / minimum charge</td><td>—</td><td>—</td><td>${fmt(b.service)}</td></tr>`
    +`<tr><td>VAT ${b.vatFree?'(free up to 150 units)':'1%'}</td><td>—</td><td>—</td><td>${fmt(b.vat)}</td></tr>`;
  $('hint').textContent = u===0?'Tip: read units from your NEA bill, or enter last month + this month meter reading above.'
    : u<=20&&meter===5?'5A lifeline: first 20 units energy is free — you pay only the service charge.'
    : u<=150?`${(150-u).toFixed(0)} more units before 1% VAT starts (above 150 units). Staying ≤150 keeps VAT Rs 0.`
    :`Above 150 units: 1% VAT applies. Using ${(u-150).toFixed(0)} fewer units would make VAT Rs 0.`;
  renderHistory();
}
function renderHistory(){
  const h=load();
  $('histList').innerHTML=h.length?h.map((x,i)=>`<li><div><b>${x.month}</b> · ${x.units} units · ${x.meter}A<div class="meta">${fmt(x.total)}${x.note?' · '+x.note:''}</div></div><button data-i="${i}">Delete</button></li>`).join(''):'<li>No saved months yet. Save this month to track your usage.</li>';
  const max=Math.max(1,...h.map(x=>x.units));
  $('chart').innerHTML=h.slice().reverse().map(x=>`<div class="col"><div class="barcol" style="height:${Math.max(6,x.units/max*90)}px" title="${x.month}: ${x.units} units"></div><span>${x.month.slice(5)||x.month}</span><b>${x.units}</b></div>`).join('');
  if(h.length>=2){const a=h[0],p=h[1],d=a.units-p.units;
    $('trend').textContent=`Latest vs previous: ${d>0?'+':''}${d} units (${fmt(a.total-p.total)} ${a.total>=p.total?'more':'less'}).`;}
  else $('trend').textContent='';
}
$('histList').addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(!b)return;
  const h=load();h.splice(+b.dataset.i,1);save(h);renderHistory();toast('Deleted.');});
$('saveBtn').onclick=()=>{
  const u=parseFloat($('units').value)||0; if(u<=0)return toast('Enter units first.');
  const month=$('month').value||new Date().toISOString().slice(0,7);
  const b=calcBill(u,meter,vatMode);const h=load().filter(x=>x.month!==month);
  h.unshift({month,units:u,meter,vatMode,total:b.total,note:$('note').value.trim()});
  h.sort((a,b2)=>b2.month.localeCompare(a.month));save(h);renderHistory();toast('Saved '+month+' ✓');};
$('shareBtn').onclick=async()=>{
  const u=parseFloat($('units').value)||0,b=calcBill(u,meter,vatMode);
  const t=`⚡ Bijuli Hisab — electricity bill estimate\nUnits: ${u} (${meter}A meter)\nEnergy: ${fmt(b.energy)}\nService charge: ${fmt(b.service)}\nVAT: ${fmt(b.vat)}${b.vatFree?' (free ≤150 units)':' (1%)'}\nEstimated total: ${fmt(b.total)}\nEstimate only — NEA bill is final. Free app: https://bijuli-hisab.vercel.app/`;
  try{await navigator.clipboard.writeText(t);toast('Copied — paste in WhatsApp ✓');}catch{toast(t);}};
$('exportBtn').onclick=()=>{
  const blob=new Blob([JSON.stringify(load(),null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='bijuli-hisab-backup.json';a.click();};
$('importFile').addEventListener('change',async e=>{
  try{const h=JSON.parse(await e.target.files[0].text());
    if(!Array.isArray(h))throw 0;save(h);renderHistory();toast('Backup imported ✓');}
  catch{toast('That file is not a Bijuli Hisab backup.');}});
function toast(m){$('toast').textContent=m;setTimeout(()=>$('toast').textContent='',3500);}
$('month').value=new Date().toISOString().slice(0,7);
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
render();

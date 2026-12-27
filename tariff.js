
// Bijuli Hisab tariff engine — NEA domestic single-phase (ERC Mangsir 2078 schedule,
// cross-checked 2026-12-27) + VAT rule from Poush 1 2083 (16 Dec 2026):
// household <=150 units VAT-free; >150 units 1% VAT. Estimate only; NEA bill is final.
export const METERS=[5,15,30,60];
const FIRST_RATE={5:0,15:4,30:5,60:6}; // 5A first block free only when total <=20
const SERVICE={ // by total-units band, index by meter position in METERS
  b20:[30,50,75,125], b50:[50,75,100,125], b100:[75,100,125,150],
  b250:[100,125,150,200], bOver:[150,175,200,250]};
export function serviceCharge(units,meter){
  const i=METERS.indexOf(meter); if(i<0) throw new Error("meter");
  const band=units<=20?SERVICE.b20:units<=50?SERVICE.b50:units<=100?SERVICE.b100:units<=250?SERVICE.b250:SERVICE.bOver;
  return band[i];
}
export function blocks(units,meter){
  if(!METERS.includes(meter)) throw new Error("meter");
  const u=Math.max(0,Number(units)||0);
  const firstRate = meter===5 ? (u>20?3:0) : FIRST_RATE[meter];
  const defs=[
    {label:"0–20 units",from:0,to:20,rate:firstRate},
    {label:"21–30 units",from:20,to:30,rate:6.5},
    {label:"31–50 units",from:30,to:50,rate:8},
    {label:"51–250 units",from:50,to:250,rate:9.5},
    {label:"Above 250 units",from:250,to:Infinity,rate:11}];
  return defs.map(d=>{
    const qty=Math.max(0,Math.min(u,d.to)-d.from);
    return {...d,qty,amount:+(qty*d.rate).toFixed(2)};
  }).filter(d=>d.qty>0);
}
export function energyAbove150(units,meter){
  // energy cost of only the units above 150 (for the alternative VAT mode)
  const u=Math.max(0,Number(units)||0); if(u<=150) return 0;
  const at250=Math.min(u,250);
  return +(((at250-150)*9.5)+Math.max(0,u-250)*11).toFixed(2);
}
export function calcBill(units,meter=5,vatMode="whole"){
  const u=Math.max(0,Number(units)||0);
  const rows=blocks(u,meter);
  const energy=+rows.reduce((s,r)=>s+r.amount,0).toFixed(2);
  const service=serviceCharge(u,meter);
  const subtotal=+(energy+service).toFixed(2);
  let vat=0;
  if(u>150 && vatMode==="whole") vat=+(subtotal*0.01).toFixed(2);
  else if(u>150 && vatMode==="above150") vat=+(energyAbove150(u,meter)*0.01).toFixed(2);
  const total=+(subtotal+vat).toFixed(2);
  return {units:u,meter,vatMode,rows,energy,service,subtotal,vat,total,
    perUnit:u>0?+(total/u).toFixed(2):0, vatFree:u<=150};
}
export function unitsFromReadings(prev,curr){
  const p=Number(prev),c=Number(curr);
  if(!isFinite(p)||!isFinite(c)||c<p) return null;
  return +(c-p).toFixed(2);
}

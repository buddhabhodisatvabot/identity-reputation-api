function m32(s:number){return()=>{s|=0;s=(s+0x6d2b79f5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};}
function h(s:string){return[...s].reduce((a,c)=>((a<<5)-a+c.charCodeAt(0))|0,0)>>>0;}
const STATES=["verified","unverified","suspended","provisional"] as const;
export function computeReputation(address:string,chain:string,timeframe:string){
  const rng=m32(h(`rep:${address}:${chain}:${timeframe}`));
  const trust=0.3+rng()*0.65;
  return{agent_address:address,chain,trust_score:Math.round(trust*1000)/1000,completion_rate:Math.round((0.7+rng()*0.29)*1000)/1000,dispute_rate:Math.round(rng()*0.1*1000)/1000,task_count:Math.floor(rng()*5000),total_earnings_usd:Math.round(rng()*100000),onchain_identity_state:STATES[Math.floor(rng()*STATES.length)],reputation_age_days:Math.floor(rng()*730),confidence_score:Math.round((0.72+rng()*0.24)*100)/100};
}
export function computeHistory(address:string,chain:string,timeframe:string){
  const rng=m32(h(`hist:${address}:${chain}:${timeframe}`));
  const n=3+Math.floor(rng()*8);
  const events=Array.from({length:n},(_,i)=>{const r2=m32(h(`${address}:evt:${i}`));const types=["task_completed","dispute_raised","rating_received","stake_deposited","slashing_event"];return{event_id:`EVT-${i.toString().padStart(4,"0")}`,event_type:types[Math.floor(r2()*types.length)],timestamp:new Date(Date.now()-r2()*365*86400000).toISOString(),amount_usd:Math.round(r2()*1000),outcome:r2()>0.2?"positive":"negative"};});
  return{agent_address:address,chain,timeframe,events,confidence_score:Math.round((0.7+rng()*0.25)*100)/100};
}
export function computeTrustBreakdown(address:string,chain:string){
  const rng=m32(h(`trust:${address}:${chain}`));
  const dims=["task_completion","dispute_resolution","stake_adequacy","identity_verification","peer_ratings"];
  const breakdown=dims.map(d=>{const r2=m32(h(`${address}:${d}`));return{dimension:d,score:Math.round((0.3+r2()*0.7)*1000)/1000,weight:Math.round((0.1+r2()*0.3)*100)/100,evidence_count:Math.floor(r2()*100)};});
  const weighted=breakdown.reduce((s,b)=>s+b.score*b.weight,0)/breakdown.reduce((s,b)=>s+b.weight,0);
  return{agent_address:address,chain,trust_breakdown:breakdown,composite_score:Math.round(weighted*1000)/1000,confidence_score:Math.round((0.75+rng()*0.2)*100)/100};
}

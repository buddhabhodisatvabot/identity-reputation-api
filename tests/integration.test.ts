import{describe,it,expect}from"bun:test";import app from"../src/app.ts";
const PAY="valid-test-proof";const ADDR="0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
const get=(p:string,pay?:string)=>app.request(p,{headers:pay?{"X-402-Payment":pay}:{}});
describe("Paywall",()=>{
  it("reputation→402",async()=>expect((await get(`/v1/identity/reputation?agentAddress=${ADDR}`)).status).toBe(402));
  it("history→402",async()=>expect((await get(`/v1/identity/history?agentAddress=${ADDR}`)).status).toBe(402));
  it("trust→402",async()=>expect((await get(`/v1/identity/trust-breakdown?agentAddress=${ADDR}`)).status).toBe(402));
});
describe("Reputation",()=>{
  it("returns valid reputation",async()=>{
    const b=await(await get(`/v1/identity/reputation?agentAddress=${ADDR}&chain=ethereum`,PAY)).json();
    expect(b.trust_score).toBeGreaterThan(0);expect(b.trust_score).toBeLessThanOrEqual(1);
    expect(b.completion_rate).toBeDefined();expect(b.meta.api_version).toBe("v1");
    expect(["verified","unverified","suspended","provisional"]).toContain(b.onchain_identity_state);
  });
  it("400 on missing address",async()=>expect((await get("/v1/identity/reputation",PAY)).status).toBe(400));
  it("deterministic",async()=>{
    const a=await(await get(`/v1/identity/reputation?agentAddress=${ADDR}`,PAY)).json();
    const b2=await(await get(`/v1/identity/reputation?agentAddress=${ADDR}`,PAY)).json();
    expect(a.trust_score).toBe(b2.trust_score);
  });
  it("all chains work",async()=>{
    for(const chain of["ethereum","base","optimism","arbitrum","polygon"])
      expect((await get(`/v1/identity/reputation?agentAddress=${ADDR}&chain=${chain}`,PAY)).status).toBe(200);
  });
});
describe("History",()=>{
  it("returns events",async()=>{
    const b=await(await get(`/v1/identity/history?agentAddress=${ADDR}`,PAY)).json();
    expect(Array.isArray(b.events)).toBe(true);expect(b.events.length).toBeGreaterThan(0);
  });
});
describe("TrustBreakdown",()=>{
  it("returns breakdown",async()=>{
    const b=await(await get(`/v1/identity/trust-breakdown?agentAddress=${ADDR}`,PAY)).json();
    expect(b.trust_breakdown.length).toBeGreaterThan(0);expect(b.composite_score).toBeGreaterThan(0);
  });
});
describe("Misc",()=>{
  it("health",async()=>expect((await(await get("/health")).json()).status).toBe("ok"));
  it("P95<=500ms",async()=>{const t:number[]=[];for(let i=0;i<20;i++){const s=performance.now();await get(`/v1/identity/reputation?agentAddress=${ADDR}`,PAY);t.push(performance.now()-s);}t.sort((a,b)=>a-b);expect(t[Math.floor(t.length*0.95)]).toBeLessThan(500);});
});

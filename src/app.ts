import{Hono}from"hono";import{v4 as uuid}from"uuid";import{z}from"zod";
import{computeReputation,computeHistory,computeTrustBreakdown}from"./logic.ts";
import{getFreshness,recordFetch}from"./freshness.ts";
const app=new Hono();
const meta=()=>({api_version:"v1" as const,request_id:uuid()});
const pay=(c:any,n:any)=>c.req.header("X-402-Payment")?n():c.json({error:{code:"PAYMENT_REQUIRED",message:"Include X-402-Payment."}},402);
const q=(c:any)=>Object.fromEntries(new URL(c.req.url).searchParams);
const ChainEnum=z.enum(["ethereum","base","optimism","arbitrum","polygon"]);
const TimeframeEnum=z.enum(["7d","30d","90d","1y","all"]);
const ReqSchema=z.object({agentAddress:z.string().min(10),chain:ChainEnum.optional().default("ethereum"),timeframe:TimeframeEnum.optional().default("30d")});
app.get("/v1/identity/reputation",c=>pay(c,()=>{
  const p=ReqSchema.safeParse(q(c));if(!p.success)return c.json({error:{code:"INVALID_REQUEST",message:p.error.message}},400);
  const{agentAddress,chain,timeframe}=p.data;const k=`rep:${chain}:${agentAddress}`;recordFetch(k);
  return c.json({...computeReputation(agentAddress,chain,timeframe),freshness:getFreshness(k),meta:meta()});
}));
app.get("/v1/identity/history",c=>pay(c,()=>{
  const p=ReqSchema.safeParse(q(c));if(!p.success)return c.json({error:{code:"INVALID_REQUEST",message:p.error.message}},400);
  const{agentAddress,chain,timeframe}=p.data;const k=`hist:${chain}:${agentAddress}`;recordFetch(k);
  return c.json({...computeHistory(agentAddress,chain,timeframe),freshness:getFreshness(k),meta:meta()});
}));
app.get("/v1/identity/trust-breakdown",c=>pay(c,()=>{
  const p=z.object({agentAddress:z.string().min(10),chain:ChainEnum.optional().default("ethereum")}).safeParse(q(c));
  if(!p.success)return c.json({error:{code:"INVALID_REQUEST",message:p.error.message}},400);
  const{agentAddress,chain}=p.data;const k=`trust:${chain}:${agentAddress}`;recordFetch(k);
  return c.json({...computeTrustBreakdown(agentAddress,chain),freshness:getFreshness(k),meta:meta()});
}));
app.get("/health",c=>c.json({status:"ok",version:"1.0.0"}));
export default app;
if(import.meta.main)Bun.serve({fetch:app.fetch,port:parseInt(process.env.PORT||"3000")});

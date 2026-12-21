import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const allowedOrigins = new Set([
  "https://www.techglovia.com",
  "https://techglovia.com",
  "https://techglovia-website-1jjibx7c9-shubh-6c95.vercel.app",
  "https://techglovia-website-git-recovery-restore-produ-2939d8-shubh-6c95.vercel.app",
  "https://techglovia-website-18reoyu5g-shubh-6c95.vercel.app"
]);
const isAllowedOrigin = (origin: string) => allowedOrigins.has(origin) || /^https:\/\/techglovia-website-[a-z0-9-]+-shubh-6c95\\.vercel\\.app$/.test(origin);
const corsFor = (origin: string) => ({
  "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin : "https://www.techglovia.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
});
const json=(body:Record<string,unknown>,status=200,origin="")=>new Response(JSON.stringify(body),{status,headers:{...corsFor(origin),"Content-Type":"application/json"}});
function claims(token:string){try{const p=token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");return JSON.parse(atob(p+"=".repeat((4-p.length%4)%4)))}catch{return {}}}
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("").toUpperCase();
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin")||"";
 if(req.method==="OPTIONS")return new Response("ok",{status:200,headers:corsFor(origin)});
 if(!isAllowedOrigin(origin))return new Response("Forbidden",{status:403,headers:corsFor(origin)});
 if(req.method!=="POST")return json({error:"Method not allowed"},405,origin);
 const auth=req.headers.get("Authorization")||"", token=auth.replace(/^Bearer\s+/i,"");
 if(!token)return json({error:"Authentication required"},401,origin);
 const url=Deno.env.get("SUPABASE_URL")!, anon=Deno.env.get("SUPABASE_ANON_KEY")!, service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const caller=createClient(url,anon,{global:{headers:{Authorization:auth}}});
 const {data:{user},error:userError}=await caller.auth.getUser(token);
 if(userError||!user||user.app_metadata?.role!=="admin")return json({error:"Owner access required"},403,origin);
 const sid=claims(token).session_id;
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:session,error:sessionError}=await admin.from("admin_sessions").select("id").eq("session_id",sid).eq("user_id",user.id).is("revoked_at",null).maybeSingle();
 if(sessionError||!session)return json({error:"Active owner session required. Sign in again."},403,origin);
 let body:any;try{body=await req.json()}catch{return json({error:"Invalid request"},400,origin)}
 const id=String(body.candidate_id||"");
 if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"Valid candidate ID required"},400,origin);
 const {data:c,error:ce}=await admin.from("candidates").select("id,application_ref,resume_path,email").eq("id",id).maybeSingle();
 if(ce)return json({error:"Could not load candidate"},500,origin);
 if(!c)return json({error:"Candidate not found"},404,origin);
 if(body.action==="retrieve"){
  const {data:code,error}=await admin.rpc("read_candidate_tracking_secret",{p_candidate_id:id});
  if(error||!code)return json({error:"No saved access code. Regenerate a new code for this candidate."},404,origin);
  await admin.from("admin_audit_events").insert({user_id:user.id,session_id:sid,event_type:"candidate_tracking_code_viewed",details:{candidate_id:id,application_ref:c.application_ref}});
  return json({access_code:code},200,origin);
 }
 if(body.action==="regenerate"){
  const bytes=crypto.getRandomValues(new Uint8Array(16)), code=hex(bytes);
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code));
  const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  const {error:secretError}=await admin.rpc("store_candidate_tracking_secret",{p_candidate_id:id,p_access_code:code});
  if(secretError)return json({error:"Could not securely store the new code"},500,origin);
  const {error:updateError}=await admin.from("candidates").update({tracking_token_hash:hash}).eq("id",id);
  if(updateError)return json({error:"The new code was stored but its verification hash could not be updated. Contact the administrator before sharing it."},500,origin);
  await admin.from("admin_audit_events").insert({user_id:user.id,session_id:sid,event_type:"candidate_tracking_code_regenerated",details:{candidate_id:id,application_ref:c.application_ref}});
  return json({access_code:code},200,origin);
 }
 if(body.action==="delete"){
  if(body.confirmation!==c.application_ref)return json({error:"Deletion confirmation did not match the application reference."},400,origin);
  if(c.resume_path){
   const {error:storageError}=await admin.storage.from("candidate-resumes").remove([c.resume_path]);
   if(storageError)return json({error:"Could not remove the private resume. Candidate record was not deleted."},500,origin);
  }
  const {error:deleteError}=await admin.from("candidates").delete().eq("id",id);
  if(deleteError)return json({error:"Could not delete candidate details: "+deleteError.message},500,origin);
  await admin.from("admin_audit_events").insert({user_id:user.id,session_id:sid,event_type:"candidate_record_deleted",details:{candidate_id:id,application_ref:c.application_ref,email:c.email}});
  return json({success:true},200,origin);
 }
 return json({error:"Unsupported action"},400,origin);
});
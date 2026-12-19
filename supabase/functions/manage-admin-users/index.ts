import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
function claims(token:string){try{const part=token.split(".")[1];if(!part)return {};const normalized=part.replace(/-/g,"+").replace(/_/g,"/");return JSON.parse(atob(normalized+"=".repeat((4-normalized.length%4)%4)))}catch{return {}}}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const auth=req.headers.get("Authorization")||"";
 const token=auth.replace(/^Bearer\s+/i,"");
 if(!token)return json({error:"Authentication required"},401);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const callerClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
 const {data:{user},error:userError}=await callerClient.auth.getUser(token);
 if(userError||!user||user.app_metadata?.role!=="admin")return json({error:"Owner access required"},403);
 const sid=claims(token).session_id;
 if(!sid)return json({error:"No active owner session"},403);
 const admin=createClient(url,service);
 const {data:session,error:sessionError}=await admin.from("admin_sessions").select("id").eq("session_id",sid).eq("user_id",user.id).is("revoked_at",null).maybeSingle();
 if(sessionError)return json({error:"Could not verify owner session: "+sessionError.message},500);
 if(!session)return json({error:"Owner session was not found or has been revoked. Sign out and sign in again, then retry."},403);
 let body:any;try{body=await req.json()}catch{return json({error:"Invalid JSON body"},400)}
 if(body.action==="list"){
  const {data,error}=await admin.auth.admin.listUsers({page:1,perPage:1000});
  if(error)return json({error:error.message},400);
  return json({users:(data.users||[]).filter(u=>["admin","recruiter"].includes(u.app_metadata?.role)).map(u=>({id:u.id,email:u.email,role:u.app_metadata?.role,display_name:u.app_metadata?.display_name||u.user_metadata?.full_name||"",created_at:u.created_at,last_sign_in_at:u.last_sign_in_at,disabled:!!u.banned_until}))});
 }
 if(body.action==="invite"){
  const email=String(body.email||"").trim().toLowerCase();
  const displayName=String(body.display_name||"").trim().slice(0,100);
  if(!displayName)return json({error:"Enter the recruiter's full name"},400);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Enter a valid email address"},400);
  const {data:existing}=await admin.auth.admin.listUsers({page:1,perPage:1000});
  if((existing.users||[]).some(u=>u.email?.toLowerCase()===email))return json({error:"An account with this email already exists. Revoke or manage the existing account instead."},409);
  const origin=req.headers.get("origin")||"https://www.techglovia.com";
  const {data,error}=await admin.auth.admin.inviteUserByEmail(email,{redirectTo:origin+"/admin"});
  if(error)return json({error:error.message},400);
  const {error:roleError}=await admin.auth.admin.updateUserById(data.user.id,{app_metadata:{...data.user.app_metadata,role:"recruiter",display_name:displayName},user_metadata:{...data.user.user_metadata,full_name:displayName}});
  if(roleError){await admin.auth.admin.deleteUser(data.user.id);return json({error:roleError.message},400)}
  await admin.from("admin_audit_events").insert({user_id:user.id,session_id:sid,event_type:"recruiter_invited",details:{recruiter_user_id:data.user.id,email,display_name:displayName}});
  return json({success:true,email,user_id:data.user.id,role:"recruiter"});
 }
 if(body.action==="revoke"){
  const userId=String(body.user_id||"");
  if(!userId||userId===user.id)return json({error:"You cannot revoke your own owner account"},400);
  const {data:{user:target},error:getError}=await admin.auth.admin.getUserById(userId);
  if(getError||!target)return json({error:"Team member not found"},404);
  if(!["admin","recruiter"].includes(target.app_metadata?.role))return json({error:"Account is not an authorized team member"},400);
  if(target.app_metadata?.role==="admin")return json({error:"Owner accounts cannot be revoked from this screen."},400);
  if(target.app_metadata?.role!=="recruiter")return json({error:"Only recruiter accounts can be paused."},400);
  const {error:updateError}=await admin.auth.admin.updateUserById(userId,{ban_duration:"876000h"});
  if(updateError)return json({error:updateError.message},400);
  await admin.from("admin_sessions").update({revoked_at:new Date().toISOString(),revoked_by:user.id}).eq("user_id",userId).is("revoked_at",null);
  await admin.from("admin_audit_events").insert({user_id:user.id,session_id:sid,event_type:"recruiter_access_revoked",details:{recruiter_user_id:userId,email:target.email}});
  return json({success:true});
 }
 if(body.action==="reactivate"){
  const userId=String(body.user_id||"");
  if(!userId)return json({error:"Recruiter account is required"},400);
  const {data:{user:target},error:getError}=await admin.auth.admin.getUserById(userId);
  if(getError||!target)return json({error:"Recruiter not found"},404);
  if(target.app_metadata?.role!=="recruiter")return json({error:"Account is not a recruiter"},400);
  const {error:updateError}=await admin.auth.admin.updateUserById(userId,{ban_duration:"none"});
  if(updateError)return json({error:updateError.message},400);
  await admin.from("admin_audit_events").insert({user_id:user.id,session_id:sid,event_type:"recruiter_access_restored",details:{recruiter_user_id:userId,email:target.email}});
  return json({success:true});
 }
 return json({error:"Unsupported action"},400);
});
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
function claims(token:string){try{return JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")))}catch{return {}}}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const auth=req.headers.get("Authorization")||"";
 const token=auth.replace(/^Bearer\s+/i,"");
 if(!token)return json({error:"Authentication required"},401);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const callerClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
 const {data:{user},error:userError}=await callerClient.auth.getUser(token);
 if(userError||!user||user.app_metadata?.role!=="admin")return json({error:"Administrator access required"},403);
 const sid=claims(token).session_id;
 if(!sid)return json({error:"No active administrator session"},403);
 const admin=createClient(url,service);
 const {data:session}=await admin.from("admin_sessions").select("id").eq("session_id",sid).eq("user_id",user.id).is("revoked_at",null).maybeSingle();
 if(!session)return json({error:"This administrator device session is not active"},403);
 let body:any;try{body=await req.json()}catch{return json({error:"Invalid JSON body"},400)}
 if(body.action==="list"){
  const {data,error}=await admin.auth.admin.listUsers({page:1,perPage:1000});
  if(error)return json({error:error.message},400);
  return json({users:(data.users||[]).filter(u=>u.app_metadata?.role==="admin").map(u=>({id:u.id,email:u.email,created_at:u.created_at,last_sign_in_at:u.last_sign_in_at}))});
 }
 if(body.action==="invite"){
  const email=String(body.email||"").trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Enter a valid email address"},400);
  const origin=req.headers.get("origin")||"https://www.techglovia.com";
  const {data,error}=await admin.auth.admin.inviteUserByEmail(email,{redirectTo:origin+"/admin"});
  if(error)return json({error:error.message},400);
  const {error:roleError}=await admin.auth.admin.updateUserById(data.user.id,{app_metadata:{...data.user.app_metadata,role:"admin"}});
  if(roleError){await admin.auth.admin.deleteUser(data.user.id);return json({error:roleError.message},400)}
  return json({success:true,email,user_id:data.user.id});
 }
 if(body.action==="revoke"){
  const userId=String(body.user_id||"");
  if(!userId||userId===user.id)return json({error:"You cannot revoke your own administrator account"},400);
  const {data:{user:target},error:getError}=await admin.auth.admin.getUserById(userId);
  if(getError||!target)return json({error:"Administrator not found"},404);
  if(target.app_metadata?.role!=="admin")return json({error:"Account is not an administrator"},400);
  const metadata={...target.app_metadata};delete metadata.role;
  const {error:updateError}=await admin.auth.admin.updateUserById(userId,{app_metadata:metadata});
  if(updateError)return json({error:updateError.message},400);
  await admin.from("admin_sessions").update({revoked_at:new Date().toISOString(),revoked_by:user.id}).eq("user_id",userId).is("revoked_at",null);
  return json({success:true});
 }
 return json({error:"Unsupported action"},400);
});
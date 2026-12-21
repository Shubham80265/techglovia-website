import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase';
import { Activity, BriefcaseBusiness, Clock3, Edit3, Eye, EyeOff, KeyRound, LogOut, Monitor, Plus, RefreshCw, Save, Shield, ShieldAlert, Trash2, UserRound, X } from 'lucide-react';

function parseJwt(token) {
  try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; }
}
async function adminFunctionError(error,data) {
  if (data?.error) return data.error;
  if (error?.context && typeof error.context.json === 'function') {
    try { const body = await error.context.clone().json(); if (body?.error) return body.error; } catch {}
  }
  return error?.message || 'The admin request could not be completed.';
}
function deviceInfo() {
  const ua = navigator.userAgent || '';
  const os = /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Linux/i.test(ua) ? 'Linux' : 'Unknown OS';
  const browser = /Edg\//i.test(ua) ? 'Microsoft Edge' : /Firefox\//i.test(ua) ? 'Firefox' : /Chrome\//i.test(ua) ? 'Google Chrome' : /Safari\//i.test(ua) ? 'Safari' : 'Unknown browser';
  const device = /iPhone/i.test(ua) ? 'iPhone' : /iPad/i.test(ua) ? 'iPad' : /Android/i.test(ua) ? 'Android device' : /Mobi/i.test(ua) ? 'Mobile device' : 'Desktop';
  return { os, browser, device, user_agent: ua };
}
const blankJob = { title:'', category:'IT', country:'Canada', location:'', employment_type:'Full-time', description:'', requirements:'', skills:'', is_active:true };
const toLines = value => Array.isArray(value) ? value.join('\n') : (value || '');

export default function AdminPortal() {
  const [user,setUser]=useState(null), [sessionId,setSessionId]=useState(''), [authLoading,setAuthLoading]=useState(true);
  const [loginId,setLoginId]=useState(''), [password,setPassword]=useState(''), [newPassword,setNewPassword]=useState('');
  const [forgot,setForgot]=useState(false), [resetMode,setResetMode]=useState(new URLSearchParams(window.location.search).get('reset')==='1'), [recoveryReady,setRecoveryReady]=useState(sessionStorage.getItem('techglovia_password_recovery')==='1'), [recoveryProcessing,setRecoveryProcessing]=useState(new URLSearchParams(window.location.search).has('token_hash'));
  const [message,setMessage]=useState(''), [busy,setBusy]=useState(false), [tab,setTab]=useState('jobs');
  const [jobs,setJobs]=useState([]), [sessions,setSessions]=useState([]), [events,setEvents]=useState([]), [candidates,setCandidates]=useState([]), [enquiries,setEnquiries]=useState([]), [adminUsers,setAdminUsers]=useState([]), [adminEmail,setAdminEmail]=useState(''), [adminName,setAdminName]=useState(''), [jobMeta,setJobMeta]=useState({}), [jobHistory,setJobHistory]=useState([]);
  const [job,setJob]=useState(blankJob), [editing,setEditing]=useState(null), [showForm,setShowForm]=useState(false);
  const [showPassword,setShowPassword]=useState(false);

  const audit = useCallback(async (event_type,details={}) => {
    if (!supabase || !sessionId || !user) return;
    await supabase.from('admin_audit_events').insert({user_id:user.id,session_id:sessionId,event_type,details});
  },[sessionId,user]);

  const registerSession = useCallback(async s => {
    if (!s?.user) return;
    if (!['admin','recruiter'].includes(s.user.app_metadata?.role)) {
      await supabase.auth.signOut({scope:'local'});
      setUser(null); setSessionId('');
      setMessage('This account is not authorized for the TechGlovia Admin Portal.');
      return;
    }
    const sid=parseJwt(s.access_token).session_id;
    if (!sid) { setMessage('Unable to identify this login session. Please sign in again.'); return; }
    const info=deviceInfo();
    const {data:existing,error:readError}=await supabase.from('admin_sessions').select('id,revoked_at').eq('session_id',sid).maybeSingle();
    if (readError) { setMessage('Admin security tables are not configured yet. Ask the site administrator to apply the Supabase migration.'); return; }
    if (existing?.revoked_at) {
      await supabase.auth.signOut({scope:'local'}); setUser(null); setSessionId('');
      setMessage('This device session was revoked by an administrator. Please sign in again.');
      return;
    }
    if (!existing) {
      const {error}=await supabase.from('admin_sessions').insert({user_id:s.user.id,session_id:sid,...info});
      if (error) {
        const {data:raceWinner}=await supabase.from('admin_sessions').select('id,revoked_at').eq('session_id',sid).maybeSingle();
        if (!raceWinner || raceWinner.revoked_at) { setMessage('Could not register this device session: '+error.message); return; }
        setSessionId(sid); setUser(s.user);
        await supabase.from('admin_sessions').update({last_seen_at:new Date().toISOString(),...info}).eq('session_id',sid);
        return;
      }
      setSessionId(sid); setUser(s.user);
      await supabase.from('admin_audit_events').insert({user_id:s.user.id,session_id:sid,event_type:'login_success',details:{...info}});
    } else {
      setSessionId(sid); setUser(s.user);
      await supabase.from('admin_sessions').update({last_seen_at:new Date().toISOString(),...info}).eq('session_id',sid);
    }
  },[]);

  useEffect(()=>{
    if (!supabase) { setAuthLoading(false); setMessage('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel.'); return; }
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,s)=>{
      setAuthLoading(false);
      if(event==='PASSWORD_RECOVERY' && s){sessionStorage.setItem('techglovia_password_recovery','1');setRecoveryReady(true);setResetMode(true);}
      if(event==='INITIAL_SESSION' && s && sessionStorage.getItem('techglovia_password_recovery')==='1') setRecoveryReady(true);
      if(s && ['SIGNED_IN','TOKEN_REFRESHED','INITIAL_SESSION','PASSWORD_RECOVERY'].includes(event)) setTimeout(()=>registerSession(s),0);
      if(!s && event==='SIGNED_OUT'){setUser(null);setSessionId('');setRecoveryReady(false);sessionStorage.removeItem('techglovia_password_recovery');}
    });
    return ()=>subscription.unsubscribe();
  },[registerSession]);

  useEffect(()=>{
    if(!supabase) return;
    const params=new URLSearchParams(window.location.search);
    const tokenHash=params.get('token_hash');
    const type=params.get('type');
    if(!tokenHash || type!=='recovery') return;
    let active=true;
    setRecoveryProcessing(true);setResetMode(true);
    (async()=>{
      const {data,error}=await supabase.auth.verifyOtp({token_hash:tokenHash,type:'recovery'});
      if(!active)return;
      if(error || !data?.session){
        setRecoveryReady(false);sessionStorage.removeItem('techglovia_password_recovery');
        setMessage('This password reset link is invalid, expired, or already used. Request a fresh link.');
      } else {
        sessionStorage.setItem('techglovia_password_recovery','1');setRecoveryReady(true);setResetMode(true);
        setMessage('Your reset link is verified. Choose a new password.');
      }
      params.delete('token_hash');params.delete('type');
      const query=params.toString();
      window.history.replaceState({},document.title,window.location.pathname+(query?'?'+query:''));
      setRecoveryProcessing(false);
    })();
    return ()=>{active=false;};
  },[]);

  const isOwner=user?.app_metadata?.role==='admin';
  const loadJobs=useCallback(async()=>{
    if(!supabase) return;
    const {data,error}=await supabase.from('jobs').select('*').order('created_at',{ascending:false});
    if(error){setMessage(error.message);return;}
    setJobs(data||[]);
    if(user?.app_metadata?.role==='admin'){
      const ids=(data||[]).map(j=>j.id);
      if(ids.length){
        const [{data:meta,error:me},{data:history,error:he}]=await Promise.all([
          supabase.from('job_admin_metadata').select('*').in('job_id',ids),
          supabase.from('job_admin_activity').select('*').in('job_id',ids).order('occurred_at',{ascending:false}).limit(250)
        ]);
        if(me||he)setMessage((me||he).message);
        setJobMeta(Object.fromEntries((meta||[]).map(row=>[row.job_id,row])));
        setJobHistory(history||[]);
      }else{setJobMeta({});setJobHistory([]);}
    }
  },[user]);
  const loadAdminUsers=useCallback(async()=>{if(user?.app_metadata?.role!=='admin')return;const {data,error}=await supabase.functions.invoke('manage-admin-users',{body:{action:'list'}});if(error||data?.error)setMessage(await adminFunctionError(error,data));else setAdminUsers(data?.users||[]);},[user]);
  const inviteAdmin=async(e)=>{e.preventDefault();setBusy(true);const {data,error}=await supabase.functions.invoke('manage-admin-users',{body:{action:'invite',email:adminEmail,display_name:adminName}});if(error||data?.error)setMessage(await adminFunctionError(error,data));else{setMessage('Recruiter invitation sent to '+adminEmail+'. They will set their own password from the secure email.');setAdminEmail('');setAdminName('');await loadAdminUsers()}setBusy(false)};
  async function sendRecruiterPasswordLink(email){
    setBusy(true);setMessage('Generating a secure password link and sending it through Zoho…');
    try {
      const {data,error}=await supabase.functions.invoke('send-admin-password-link',{body:{email}});
      if(error||data?.error) setMessage(await adminFunctionError(error,data));
      else if(data?.sent&&data?.provider==='Zoho CPaaS') setMessage('Password setup link successfully handed to Zoho CPaaS for '+email+'. Ask the recruiter to check their inbox and spam folder.');
      else setMessage('The server did not confirm email delivery. Please try again.');
    } catch(err) {
      setMessage('Password email request failed: '+(err?.message||'Unexpected network error.'));
    } finally {setBusy(false);}
  }
  const revokeAdmin=async(id)=>{if(!window.confirm("Revoke this recruiter's access immediately?"))return;const {data,error}=await supabase.functions.invoke('manage-admin-users',{body:{action:'revoke',user_id:id}});if(error||data?.error)setMessage(error?.message||data.error);else{setMessage('Recruiter access revoked.');await loadAdminUsers()}};
  const reactivateAdmin=async(id)=>{if(!window.confirm("Restore this recruiter's login access?"))return;const {data,error}=await supabase.functions.invoke('manage-admin-users',{body:{action:'reactivate',user_id:id}});if(error||data?.error)setMessage(error?.message||data.error);else{setMessage('Recruiter access restored. They can sign in again.');await loadAdminUsers()}};
  const loadBusinessData=useCallback(async()=>{if(!supabase)return;const [{data:c,error:ce},{data:e,error:ee}]=await Promise.all([supabase.from('candidates').select('id,full_name,email,phone,whatsapp_number,location,country,recruitment_area,experience,desired_role,resume_path,created_at,application_ref,application_status,status_updated_at').order('created_at',{ascending:false}),supabase.from('employer_enquiries').select('*').order('created_at',{ascending:false})]);if(ce||ee)setMessage((ce||ee).message);setCandidates(c||[]);setEnquiries(e||[]);},[]);
  const [candidateCodes,setCandidateCodes]=useState({});
  async function manageCandidateCode(candidateId,action){
    setBusy(true);setMessage(action==='regenerate'?'Generating a new private access code…':'Retrieving the saved private access code…');
    try {
      const {data,error}=await supabase.functions.invoke(window.location.hostname.endsWith('.vercel.app')?'preview-manage-candidate-record':'manage-candidate-record',{body:{candidate_id:candidateId,action}});
      if(error||data?.error){
        setMessage(await adminFunctionError(error,data));
        return;
      }
      if(data?.access_code){
        setCandidateCodes(rows=>({...rows,[candidateId]:data.access_code}));
        setMessage(action==='regenerate'?'A new private access code was generated. The previous code is now invalid. Share this new code securely with the candidate.':'Saved private access code retrieved.');
      } else {
        setMessage('The server returned no access code. No code was displayed or confirmed as generated.');
      }
    } catch (err) {
      setMessage('Request failed: '+(err?.message||'Unexpected network or browser error. Please check the connection and try again.'));
    } finally {
      setBusy(false);
    }
  }
  async function deleteCandidate(c){
    const confirmation=window.prompt('This permanently deletes the candidate profile and stored resume. Enter the application reference to confirm:\\n'+(c.application_ref||'Legacy application'));
    if(confirmation===null)return;
    if(!c.application_ref||confirmation.trim()!==c.application_ref){setMessage('Deletion cancelled: the application reference did not match.');return;}
    setBusy(true);setMessage('');
    const {data,error}=await supabase.functions.invoke(window.location.hostname.endsWith('.vercel.app')?'preview-manage-candidate-record':'manage-candidate-record',{body:{candidate_id:c.id,action:'delete',confirmation:confirmation.trim()}});
    if(error||data?.error)setMessage(await adminFunctionError(error,data));
    else{setCandidates(rows=>rows.filter(row=>row.id!==c.id));setCandidateCodes(rows=>{const next={...rows};delete next[c.id];return next;});setMessage('Candidate details and private resume deleted.');}
    setBusy(false);
  }
  async function updateCandidateStatus(candidateId,nextStatus){setBusy(true);const {error}=await supabase.from('candidates').update({application_status:nextStatus,status_updated_at:new Date().toISOString()}).eq('id',candidateId);if(error)setMessage(error.message);else{await audit('candidate_status_updated',{candidate_id:candidateId,status:nextStatus});setCandidates(rows=>rows.map(row=>row.id===candidateId?{...row,application_status:nextStatus,status_updated_at:new Date().toISOString()}:row));setMessage('Candidate application status updated.');}setBusy(false);}
  const loadSessions=useCallback(async()=>{
    if(!supabase || user?.app_metadata?.role!=='admin') return;
    const [{data:s},{data:e}]=await Promise.all([
      supabase.from('admin_sessions').select('*').order('created_at',{ascending:false}),
      supabase.from('admin_audit_events').select('*').order('created_at',{ascending:false}).limit(100)
    ]);
    setSessions(s||[]); setEvents(e||[]);
  },[user]);
  useEffect(()=>{ if(user && sessionId){loadJobs();if(user.app_metadata?.role==='admin'){loadSessions();loadBusinessData();loadAdminUsers();}setMessage('');} },[user,sessionId,loadJobs,loadSessions,loadBusinessData,loadAdminUsers]);
  useEffect(()=>{
    if(!sessionId || !supabase) return;
    const heartbeat=setInterval(async()=>{
      const {data}=await supabase.from('admin_sessions').select('revoked_at').eq('session_id',sessionId).maybeSingle();
      if(!data || data.revoked_at){await supabase.auth.signOut({scope:'local'});setMessage('Your administrator session was ended remotely.');return;}
      await supabase.from('admin_sessions').update({last_seen_at:new Date().toISOString()}).eq('session_id',sessionId);
    },15000);
    return ()=>clearInterval(heartbeat);
  },[sessionId]);

  async function signIn(e){
    e.preventDefault();setBusy(true);setMessage('');
    const {error}=await supabase.auth.signInWithPassword({email:loginId.trim(),password});
    if(error) setMessage(error.message);
    setBusy(false);
  }
  async function sendReset(e){
    e.preventDefault();setBusy(true);setMessage('');
    const {error}=await supabase.auth.resetPasswordForEmail(loginId.trim(),{redirectTo:window.location.origin+'/admin?reset=1'});
    setMessage(error?'Could not send reset email: '+error.message:'If this email belongs to an account, a secure password reset link has been sent.');
    setBusy(false);
  }
  async function saveNewPassword(e){
    e.preventDefault();if(newPassword.length<12){setMessage('Use at least 12 characters for the new password.');return;}
    setBusy(true);setMessage('');
    const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
    if(sessionError || !sessionData?.session || !recoveryReady){
      sessionStorage.removeItem('techglovia_password_recovery');setRecoveryReady(false);setResetMode(false);
      setMessage('Your password reset session is missing or expired. Request a fresh password link and open it in the same browser.');setBusy(false);return;
    }
    const {error}=await supabase.auth.updateUser({password:newPassword});
    setMessage(error?'Password update failed: '+error.message:'Password updated. You can continue to the admin portal.');
    if(!error){await audit('password_reset_completed');sessionStorage.removeItem('techglovia_password_recovery');setRecoveryReady(false);setResetMode(false);setForgot(false);setNewPassword('');}
    setBusy(false);
  }
  async function signOut(){
    await audit('logout',{method:'user_initiated'});
    await supabase.auth.signOut({scope:'local'});setUser(null);setSessionId('');
  }
  async function saveJob(e){
    e.preventDefault();setBusy(true);setMessage('');
    const payload={title:job.title.trim(),category:job.category,country:job.country,location:job.location.trim(),employment_type:job.employment_type,description:job.description.trim(),requirements:job.requirements.split('\n').map(x=>x.trim()).filter(Boolean),skills:job.skills.split('\n').map(x=>x.trim()).filter(Boolean),is_active:job.is_active,updated_at:new Date().toISOString()};
    const result=editing?await supabase.from('jobs').update(payload).eq('id',editing):await supabase.from('jobs').insert(payload);
    if(result.error) setMessage(result.error.message);
    else {await audit(editing?'job_updated':'job_created',{title:payload.title});setMessage(editing?'Job updated.':'Job created.');setShowForm(false);setEditing(null);setJob(blankJob);await loadJobs();}
    setBusy(false);
  }
  function editJob(j){setEditing(j.id);setJob({...blankJob,...j,requirements:toLines(j.requirements),skills:toLines(j.skills)});setShowForm(true);}
  async function deleteJob(j){
    if(user?.app_metadata?.role!=='admin'){setMessage('Only the owner can permanently delete job postings.');return;}
    if(!window.confirm('Permanently delete "'+j.title+'"?')) return;
    const {error}=await supabase.from('jobs').delete().eq('id',j.id);
    if(error)setMessage(error.message);else{await audit('job_deleted',{title:j.title});await loadJobs();setMessage('Job deleted.');}
  }
  async function toggleJob(j){
    const {error}=await supabase.from('jobs').update({is_active:!j.is_active,updated_at:new Date().toISOString()}).eq('id',j.id);
    if(error)setMessage(error.message);else{await audit(j.is_active?'job_unpublished':'job_published',{title:j.title});await loadJobs();}
  }
  async function revokeSession(row){
    if(row.session_id===sessionId){setMessage('Use Log out to end the current device session.');return;}
    const {error}=await supabase.from('admin_sessions').update({revoked_at:new Date().toISOString(),revoked_by:user.id}).eq('id',row.id);
    if(error)setMessage(error.message);else{await audit('session_revoked',{session_id:row.session_id,device:row.device});await loadSessions();setMessage('Selected device session revoked. It will be signed out on its next security check.');}
  }
  async function revokeOthers(){
    const others=sessions.filter(s=>s.session_id!==sessionId&&!s.revoked_at);
    if(!others.length){setMessage('There are no other active sessions.');return;}
    if(!window.confirm('Force logout '+others.length+' other active device session(s)?'))return;
    const {error}=await supabase.from('admin_sessions').update({revoked_at:new Date().toISOString(),revoked_by:user.id}).neq('session_id',sessionId).is('revoked_at',null);
    if(error)setMessage(error.message);else{await audit('all_other_sessions_revoked',{count:others.length});await loadSessions();setMessage('All other active sessions have been revoked.');}
  }

  if(authLoading) return <div className="admin-screen"><div className="admin-login-card">Loading secure admin portal…</div></div>;
  if(!supabase) return <div className="admin-screen"><div className="admin-login-card"><ShieldAlert/><h1>Admin portal unavailable</h1><p>{message}</p><a href="/">Return to TechGlovia</a></div></div>;
  if(resetMode && recoveryProcessing) return <div className="admin-screen"><div className="admin-login-card"><Shield/><h1>Verifying reset link…</h1><p>Please wait while we securely verify your password reset link.</p></div></div>;
  if(resetMode && !recoveryReady) return <div className="admin-screen"><div className="admin-login-card"><ShieldAlert/><h1>Reset link not verified</h1><p>This page does not have an active password-recovery session. Open the latest reset link from your email in this browser, or return to sign in and request a fresh link.</p>{message&&<div className="admin-message">{message}</div>}<button type="button" className="admin-primary" onClick={()=>{setResetMode(false);setForgot(true);setMessage('Enter your work email to request a fresh password reset link.');}}>Request a new reset link</button></div></div>;
  if(resetMode && recoveryReady) return <div className="admin-screen"><form className="admin-login-card" onSubmit={saveNewPassword}><Shield/><h1>Set a new password</h1><p>Choose a strong password for your TechGlovia team account.</p><label>New password<input type="password" minLength="12" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} required/></label>{message&&<div className="admin-message">{message}</div>}<button className="admin-primary" disabled={busy}>{busy?'Updating…':'Update password'}</button></form></div>;
  if(!user || !sessionId) return <div className="admin-screen"><form className="admin-login-card" onSubmit={forgot?sendReset:signIn}><a className="admin-wordmark" href="/"><img src="/techglovia-brand.webp" alt="TechGlovia"/></a><div className="admin-lock"><Shield size={24}/></div><h1>{forgot?'Reset your password':'Team sign in'}</h1><p>{forgot?'Enter your administrator email and we will send a secure reset link.':'Sign in with your authorized TechGlovia team credentials.'}</p><label>Work email (login ID)<input type="email" autoComplete="username" value={loginId} onChange={e=>setLoginId(e.target.value)} required/></label>{!forgot&&<label>Password<div className="admin-password"><input type={showPassword?'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/><button type="button" onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>}{message&&<div className="admin-message">{message}</div>}<button className="admin-primary" disabled={busy}>{busy?'Please wait…':forgot?'Send reset link':'Sign in securely'}</button><button type="button" className="admin-text-button" onClick={()=>{setForgot(!forgot);setMessage('');}}>{forgot?'Back to sign in':'Forgot password?'}</button><a className="admin-back" href="/">← Back to website</a></form></div>;

  return <div className="admin-layout">
    <aside className="admin-sidebar"><a className="admin-wordmark" href="/"><img src="/techglovia-brand.webp" alt="TechGlovia"/></a><div className="admin-side-label">MANAGEMENT</div>
      <button className={tab==='jobs'?'active':''} onClick={()=>setTab('jobs')}><BriefcaseBusiness/> Job postings</button>
      {isOwner&&<><button className={tab==='candidates'?'active':''} onClick={()=>setTab('candidates')}><UserRound/> Candidates</button>
      <button className={tab==='admins'?'active':''} onClick={()=>setTab('admins')}><Shield/> Recruiter accounts</button>
      <button className={tab==='enquiries'?'active':''} onClick={()=>setTab('enquiries')}><Activity/> Employer enquiries</button>
      <button className={tab==='sessions'?'active':''} onClick={()=>setTab('sessions')}><Monitor/> Device sessions</button>
      <button className={tab==='activity'?'active':''} onClick={()=>setTab('activity')}><Activity/> Security activity</button></>}
      <div className="admin-side-bottom"><span><UserRound size={16}/>{user.app_metadata?.display_name||user.user_metadata?.full_name||user.email} · {isOwner?'Owner':'Recruiter'}</span><button onClick={signOut}><LogOut size={16}/> Sign out</button><a href="/">View website ↗</a></div>
    </aside>
    <main className="admin-main"><header className="admin-topbar"><div><span>TECHGLOVIA / ADMIN</span><h1>{tab==='jobs'?'Job management':tab==='sessions'?'Device & session security':tab==='candidates'?'Candidate management':tab==='admins'?'Admin users':tab==='enquiries'?'Employer enquiries':'Security activity log'}</h1></div><button className="admin-outline" onClick={()=>{loadJobs();if(isOwner){loadSessions();loadBusinessData();loadAdminUsers();}}}><RefreshCw size={15}/> Refresh</button></header>
      {message&&<div className="admin-message admin-banner">{message}<button onClick={()=>setMessage('')}><X size={15}/></button></div>}
      {tab==='jobs'&&<section className="admin-panel"><div className="admin-panel-heading"><div><h2>Job postings</h2><p>Create, edit, publish or remove jobs shown on the public website.</p></div><button className="admin-primary admin-small" onClick={()=>{setEditing(null);setJob(blankJob);setShowForm(true);}}><Plus size={16}/> New job</button></div>
        {showForm&&<form className="admin-job-form" onSubmit={saveJob}><div className="admin-form-head"><h3>{editing?'Edit job':'Create job posting'}</h3><button type="button" onClick={()=>setShowForm(false)}><X/></button></div><div className="admin-form-grid"><label>Job title<input value={job.title} onChange={e=>setJob({...job,title:e.target.value})} required/></label><label>Category<select value={job.category} onChange={e=>setJob({...job,category:e.target.value})}><option>IT</option><option>Non-IT</option><option>Other</option></select></label><label>Market / country<select value={job.country} onChange={e=>setJob({...job,country:e.target.value})}><option>Canada</option><option>United States</option></select></label><label>City / location<input value={job.location} onChange={e=>setJob({...job,location:e.target.value})} placeholder="e.g. London, UK"/></label><label>Employment type<select value={job.employment_type} onChange={e=>setJob({...job,employment_type:e.target.value})}><option>Full-time</option><option>On-site</option><option>Remote</option></select></label><label className="admin-check"><input type="checkbox" checked={job.is_active} onChange={e=>setJob({...job,is_active:e.target.checked})}/> Published on website</label><label className="full">Description<textarea rows="4" value={job.description} onChange={e=>setJob({...job,description:e.target.value})} required/></label><label>Requirements (one per line)<textarea rows="5" value={job.requirements} onChange={e=>setJob({...job,requirements:e.target.value})}/></label><label>Skills (one per line)<textarea rows="5" value={job.skills} onChange={e=>setJob({...job,skills:e.target.value})}/></label></div><div className="admin-form-actions"><button type="button" className="admin-outline" onClick={()=>setShowForm(false)}>Cancel</button><button className="admin-primary" disabled={busy}><Save size={16}/>{busy?'Saving…':'Save job'}</button></div></form>}
        <div className="admin-job-list">{jobs.map(j=>{const m=jobMeta[j.id];return <article className="admin-job-row" key={j.id}><div className="admin-job-icon"><BriefcaseBusiness/></div><div className="admin-job-info"><h3>{j.title}</h3><p>{j.category} · {j.location||j.country||'Location not set'} · {j.employment_type||'Employment type not set'}</p><span className={j.is_active?'admin-status live':'admin-status'}>{j.is_active?'Published':'Unpublished'}</span>{isOwner&&<small className="admin-footnote">Created: {m?.created_by_name||'Legacy / unknown'} {m?.created_at?'· '+new Date(m.created_at).toLocaleString():''} · Last edited: {m?.updated_by_name||'Not recorded'} {m?.updated_at?'· '+new Date(m.updated_at).toLocaleString():''}</small>}</div><div className="admin-row-actions"><button title={j.is_active?'Unpublish':'Publish'} onClick={()=>toggleJob(j)}>{j.is_active?<EyeOff size={17}/>:<Eye size={17}/>}</button><button title="Edit job" onClick={()=>editJob(j)}><Edit3 size={17}/></button>{isOwner&&<button title="Delete job" onClick={()=>deleteJob(j)}><Trash2 size={17}/></button>}</div></article>})}{!jobs.length&&<div className="admin-empty">No database job posts yet. Create your first post above.</div>}</div>
        {isOwner&&<div className="admin-event-list admin-job-audit"><div className="admin-panel-heading"><div><h3>Private job activity history</h3><p>Listing actions are recorded with the team member and exact timestamp.</p></div></div>{jobHistory.slice(0,30).map(event=><article key={event.id}><span className="admin-event-icon"><Clock3 size={16}/></span><div><b>{event.job_title} · {event.action}</b><p>{event.actor_name||event.actor_email||'Unknown / legacy actor'}{event.actor_email&&event.actor_name?' · '+event.actor_email:''}</p><small>{new Date(event.occurred_at).toLocaleString()}</small></div></article>)}{!jobHistory.length&&<div className="admin-empty">No new job activity has been recorded yet.</div>}</div>}
      </section>}
      {tab==='admins'&&isOwner&&<section className="admin-panel"><div className="admin-panel-heading"><div><h2>Recruiter accounts</h2><p>Invite recruiters. They can create and edit job postings only; private applicant, employer and security records remain owner-only.</p></div><button className="admin-outline" onClick={loadAdminUsers}><RefreshCw size={15}/> Refresh</button></div><form className="admin-job-form" onSubmit={inviteAdmin}><div className="admin-form-grid"><label>Recruiter full name<input required value={adminName} onChange={e=>setAdminName(e.target.value)} placeholder="Full name"/></label><label>Work email<input type="email" required value={adminEmail} onChange={e=>setAdminEmail(e.target.value)} placeholder="colleague@company.com"/></label></div><div className="admin-form-actions"><button className="admin-primary" disabled={busy}><Plus size={16}/>{busy?'Sending…':'Invite recruiter'}</button></div></form><div className="admin-job-list">{adminUsers.map(a=><article className="admin-job-row" key={a.id}><div className="admin-job-icon"><Shield/></div><div className="admin-job-info"><h3>{a.display_name||a.email}</h3><p>{a.email} · Joined {new Date(a.created_at).toLocaleDateString()} · {a.last_sign_in_at?'Last sign in '+new Date(a.last_sign_in_at).toLocaleString():'Not signed in yet'}</p><span className={a.disabled?"admin-status":"admin-status live"}>{a.role==='admin'?"Owner":a.disabled?"Access paused":"Recruiter"}</span></div>{a.role==='recruiter'&&<div className="admin-row-actions"><button className="admin-outline" disabled={busy} onClick={()=>sendRecruiterPasswordLink(a.email)}><KeyRound size={15}/> Send password link</button>{a.disabled?<button className="admin-outline" onClick={()=>reactivateAdmin(a.id)}>Restore access</button>:<button className="admin-danger" onClick={()=>revokeAdmin(a.id)}>Revoke access</button>}</div>}</article>)}{!adminUsers.length&&<div className="admin-empty">No recruiter accounts yet. Invite your first recruiter above.</div>}</div></section>}
      {tab==='candidates'&&<section className="admin-panel"><div className="admin-panel-heading"><div><h2>Candidate profiles</h2><p>Review candidate submissions and open resumes through the private storage bucket.</p></div><button className="admin-outline" onClick={loadBusinessData}><RefreshCw size={15}/> Refresh</button></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Candidate</th><th>Market / focus</th><th>Experience / role</th><th>Application</th><th>Private access code</th><th>Submitted</th><th>Status</th><th>Resume / actions</th></tr></thead><tbody>{candidates.map(c=><tr key={c.id}><td><b>{c.full_name}</b><small>{c.email}</small><small>{c.phone}</small><small>WhatsApp: {c.whatsapp_number||'Not provided'}</small></td><td>{c.location}<small>{c.country} · {c.recruitment_area}</small></td><td>{c.experience||'Not specified'}<small>{c.desired_role||'Role not specified'}</small></td><td>{c.application_ref||'Legacy application'}<small>Reference</small></td><td>{candidateCodes[c.id]?<><code className="admin-access-code">{candidateCodes[c.id]}</code><button className="admin-revoke" onClick={async()=>{try{await navigator.clipboard.writeText(candidateCodes[c.id]);setMessage('Private access code copied. Share it securely.');}catch{setMessage('Copy failed. Select and copy the code manually.');}}}>Copy code</button></>:<small>Hidden until requested</small>}<div className="admin-code-actions"><button className="admin-revoke" disabled={busy} onClick={()=>manageCandidateCode(c.id,'retrieve')}>View code</button><button className="admin-revoke" disabled={busy} onClick={()=>{if(window.confirm('Generate a new private code? The candidate’s current code will stop working.'))manageCandidateCode(c.id,'regenerate');}}>Regenerate</button></div></td><td>{new Date(c.created_at).toLocaleDateString()}</td><td><select aria-label={'Status for '+c.full_name} value={c.application_status||'Received'} disabled={busy} onChange={e=>updateCandidateStatus(c.id,e.target.value)}><option>Received</option><option>Under Review</option><option>Shortlisted</option><option>Interview</option><option>Selected</option><option>Not Selected</option></select><small>{c.status_updated_at?'Updated '+new Date(c.status_updated_at).toLocaleDateString():''}</small></td><td>{c.resume_path?<button className="admin-revoke" onClick={async()=>{const {data,error}=await supabase.storage.from('candidate-resumes').createSignedUrl(c.resume_path,60);if(error)setMessage(error.message);else window.open(data.signedUrl,'_blank','noopener,noreferrer');}}>Open resume</button>:'Not uploaded'}<div><button className="admin-danger" disabled={busy} onClick={()=>deleteCandidate(c)}><Trash2 size={14}/> Delete details</button></div></td></tr>)}</tbody></table></div>{!candidates.length&&<div className="admin-empty">No candidate profiles have been submitted yet.</div>}</section>}
      {tab==='enquiries'&&<section className="admin-panel"><div className="admin-panel-heading"><div><h2>Employer enquiries</h2><p>Review incoming hiring requests from the public website.</p></div><button className="admin-outline" onClick={loadBusinessData}><RefreshCw size={15}/> Refresh</button></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Company / contact</th><th>Market / type</th><th>Roles</th><th>Requirements</th><th>Received</th></tr></thead><tbody>{enquiries.map(e=><tr key={e.id}><td><b>{e.company_name}</b><small>{e.contact_name}</small><small>{e.email}</small><small>{e.phone}</small></td><td>{e.country}<small>{e.hiring_type}</small></td><td>{e.roles}</td><td>{e.details}</td><td>{new Date(e.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div>{!enquiries.length&&<div className="admin-empty">No employer enquiries have been received yet.</div>}</section>}
      {tab==='sessions'&&<section className="admin-panel"><div className="admin-panel-heading"><div><h2>Active device sessions</h2><p>Review login devices and remotely revoke access. Sessions check revocation every 15 seconds.</p></div><button className="admin-danger" onClick={revokeOthers}>Log out all other devices</button></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Device / browser</th><th>First login</th><th>Last active</th><th>Status</th><th>Action</th></tr></thead><tbody>{sessions.map(s=><tr key={s.id}><td><b>{s.device||'Device'} · {s.os||'OS unknown'}</b><small>{s.browser||'Browser unknown'}</small><small>{s.user_agent||''}</small></td><td>{new Date(s.created_at).toLocaleString()}</td><td>{new Date(s.last_seen_at||s.created_at).toLocaleString()}</td><td><span className={s.revoked_at?'admin-status':'admin-status live'}>{s.revoked_at?'Revoked':s.session_id===sessionId?'This device':'Active'}</span></td><td>{!s.revoked_at&&s.session_id!==sessionId&&<button className="admin-revoke" onClick={()=>revokeSession(s)}>Force logout</button>}</td></tr>)}</tbody></table></div><p className="admin-footnote"><Clock3 size={14}/> Device, browser, operating system and login timestamps are recorded. IP addresses are not collected by this browser-only portal.</p></section>}
      {tab==='activity'&&<section className="admin-panel"><div className="admin-panel-heading"><div><h2>Security activity</h2><p>Recent sign-ins, job changes, password/security and session events.</p></div></div><div className="admin-event-list">{events.map(e=><article key={e.id}><span className="admin-event-icon"><Activity size={16}/></span><div><b>{e.event_type.replaceAll('_',' ')}</b><p>{JSON.stringify(e.details||{})}</p><small>{new Date(e.created_at).toLocaleString()} · {e.user_id}</small></div></article>)}{!events.length&&<div className="admin-empty">No security events recorded yet.</div>}</div></section>}
    </main>
  </div>;
}

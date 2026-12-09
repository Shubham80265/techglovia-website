import React, { useEffect, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, Building2, CheckCircle2, Globe2, Menu, ShieldCheck, Users, X, UploadCloud, Mail, MapPin, Phone, ChevronRight } from 'lucide-react';
import { supabase } from './supabase';

const email = import.meta.env.VITE_COMPANY_EMAIL || 'careers@techglovia.com';
const phone = import.meta.env.VITE_COMPANY_PHONE || '8002266655';

function App() {
  const [active, setActive] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [notice, setNotice] = useState('');
  const [candidateBusy, setCandidateBusy] = useState(false);
  const [employerBusy, setEmployerBusy] = useState(false);
  const [candidate, setCandidate] = useState({ full_name:'', email:'', phone:'', location:'', country:'USA', area:'IT', experience:'', role:'', work_authorization:'', consent:false });
  const [employer, setEmployer] = useState({ name:'', company:'', email:'', phone:'', country:'USA', hiring_type:'Full-time', roles:'', details:'', consent:false });
  const [file, setFile] = useState(null);

  useEffect(() => { loadJobs(); }, []);
  async function loadJobs() {
    if (!supabase) return;
    const { data } = await supabase.from('jobs').select('id,title,category,location,employment_type,description,created_at').eq('is_active', true).order('created_at', { ascending:false });
    if (data) setJobs(data);
  }
  function go(id) { setActive(id); setMobileOpen(false); setNotice(''); window.scrollTo({ top:0, behavior:'smooth' }); }
  async function submitCandidate(e) {
    e.preventDefault(); setNotice('');
    if (!candidate.consent) return setNotice('Please provide consent before submitting your details.');
    if (!file) return setNotice('Please attach your resume (PDF, DOC or DOCX).');
    if (file.size > 5 * 1024 * 1024) return setNotice('Your resume must be 5 MB or smaller.');
    if (!supabase) {
      const body = [
        'Candidate registration for techglovia', '',
        `Name: ${candidate.full_name}`, `Email: ${candidate.email}`,
        `Phone: ${candidate.phone}`, `Location: ${candidate.location}`,
        `Preferred market: ${candidate.country}`, `Recruitment area: ${candidate.area}`,
        `Experience: ${candidate.experience}`, `Desired role: ${candidate.role}`,
        `Work authorization (optional): ${candidate.work_authorization}`,
        `Resume selected: ${file.name}`, '',
        'I have consented to techglovia using these details for recruitment purposes.',
        '', 'Please attach the selected resume file to this email before sending.'
      ].join('\n');
      window.location.href = `mailto:${email}?subject=${encodeURIComponent('Candidate Registration - ' + candidate.full_name)}&body=${encodeURIComponent(body)}`;
      setNotice('Your email app should open with your details. Attach your resume manually and send the email. This temporary free method does not upload files to a website.');
      return;
    }
    setCandidateBusy(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({ email:candidate.email, password:crypto.randomUUID() + 'Aa1!' });
      if (authError) throw authError;
      const user = authData.user;
      if (!user) throw new Error('Unable to create candidate record. Please try again.');
      const ext = file.name.split('.').pop().toLowerCase();
      if (!['pdf','doc','docx'].includes(ext)) throw new Error('Please upload a PDF, DOC or DOCX file.');
      const path = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
      const { error: uploadError } = await supabase.storage.from('candidate-resumes').upload(path, file, { upsert:false, contentType:file.type || 'application/octet-stream' });
      if (uploadError) throw uploadError;
      const { error: insertError } = await supabase.from('candidates').insert({ user_id:user.id, full_name:candidate.full_name, email:candidate.email, phone:candidate.phone, location:candidate.location, country:candidate.country, recruitment_area:candidate.area, experience:candidate.experience, desired_role:candidate.role, work_authorization:candidate.work_authorization, resume_path:path, consent_at:new Date().toISOString() });
      if (insertError) throw insertError;
      setNotice('Thank you! Your profile and resume have been submitted. Please check your email if account confirmation is enabled.');
      setCandidate({ full_name:'', email:'', phone:'', location:'', country:'USA', area:'IT', experience:'', role:'', work_authorization:'', consent:false }); setFile(null); e.target.reset();
    } catch (err) { setNotice(err.message || 'Something went wrong. Please try again.'); }
    finally { setCandidateBusy(false); }
  }
  async function submitEmployer(e) {
    e.preventDefault(); setNotice('');
    if (!employer.consent) return setNotice('Please provide consent before submitting your enquiry.');
    if (!supabase) {
      const body = [
        'Employer recruitment enquiry for techglovia', '',
        `Contact name: ${employer.name}`, `Company: ${employer.company}`,
        `Business email: ${employer.email}`, `Phone: ${employer.phone}`,
        `Hiring location: ${employer.country}`, `Hiring type: ${employer.hiring_type}`,
        `Roles / skills needed: ${employer.roles}`, '',
        `Requirements: ${employer.details}`, '',
        'I consent to being contacted about this recruitment enquiry.'
      ].join('\n');
      window.location.href = `mailto:${email}?subject=${encodeURIComponent('Employer Hiring Enquiry - ' + employer.company)}&body=${encodeURIComponent(body)}`;
      setNotice('Your email app should open with the enquiry details. Review and send the email to submit your enquiry.');
      return;
    }
    setEmployerBusy(true);
    const { error } = await supabase.from('employer_enquiries').insert({ contact_name:employer.name, company_name:employer.company, email:employer.email, phone:employer.phone, country:employer.country, hiring_type:employer.hiring_type, roles:employer.roles, details:employer.details, consent_at:new Date().toISOString() });
    setEmployerBusy(false);
    if (error) setNotice(error.message); else { setNotice('Thank you. Your recruitment enquiry has been received. Our team will get in touch.'); setEmployer({ name:'', company:'', email:'', phone:'', country:'USA', hiring_type:'Full-time', roles:'', details:'', consent:false }); e.target.reset(); }
  }

  const nav = [['home','Home'],['about','About Us'],['services','Services'],['jobs','Job Openings'],['candidate','Submit Resume'],['employer','For Employers'],['contact','Contact']];
  return <>
    <header className="header"><div className="container nav-wrap"><button className="brand" onClick={()=>go('home')} aria-label="techglovia home"><span className="brand-mark">TG</span><span>Tech<span>Glovia</span><small>PEOPLE. POSSIBILITIES. PROGRESS.</small></span></button>
      <button className="menu-btn" onClick={()=>setMobileOpen(!mobileOpen)} aria-label="Toggle menu">{mobileOpen?<X/>:<Menu/>}</button>
      <nav className={mobileOpen?'nav open':'nav'}>{nav.map(([id,label])=><button key={id} className={active===id?'nav-link selected':'nav-link'} onClick={()=>go(id)}>{label}</button>)}<button className="nav-cta" onClick={()=>go('employer')}>Hire Talent <ArrowRight size={16}/></button></nav>
    </div></header>
    {active==='home' && <>
      <section className="hero"><div className="hero-shape one"></div><div className="container hero-grid"><div className="hero-copy"><div className="eyebrow"><span></span> IT & NON-IT RECRUITMENT · USA & CANADA</div><h1>Connecting great people with <em>great opportunities.</em></h1><p className="hero-lead">Recruitment solutions for businesses and career opportunities for professionals. We focus exclusively on IT and non-IT recruitment across the United States and Canada.</p><div className="hero-actions"><button className="btn primary" onClick={()=>go('jobs')}>Explore Opportunities <ArrowRight size={17}/></button><button className="btn secondary" onClick={()=>go('employer')}>Find Talent</button></div><div className="hero-proof"><div className="proof-icon"><Globe2 size={19}/></div><span><b>Cross-border recruitment support</b><small>Serving hiring needs across the USA and Canada</small></span></div></div><div className="hero-visual"><div className="visual-card main-card"><div className="visual-top"><span className="visual-dot"></span><span className="visual-dot"></span><span className="visual-dot"></span><label>Talent connection</label></div><div className="visual-illustration"><div className="orbit orbit-a"></div><div className="orbit orbit-b"></div><div className="person person-a"><div className="head"></div><div className="body"></div></div><div className="person person-b"><div className="head"></div><div className="body"></div></div><div className="connection"><Users size={27}/></div><div className="float-tag tag-one"><CheckCircle2 size={15}/> Right fit</div><div className="float-tag tag-two"><BriefcaseBusiness size={15}/> New opportunity</div></div><div className="visual-footer"><span>Talent</span><div className="progress"><i></i></div><span>Opportunity</span></div></div><div className="float-stat"><strong>IT + Non-IT</strong><small>Recruitment focus</small></div><div className="hero-square"></div></div></div></section>
      <section className="trust-strip"><div className="container trust-inner"><span>RECRUITMENT ACROSS</span><b><Globe2/> United States</b><b><Globe2/> Canada</b><b><Users/> IT & Non-IT Talent</b></div></section>
      <section className="section"><div className="container"><div className="section-heading center"><div className="eyebrow">WHAT WE DO</div><h2>Talent solutions built around <em>your goals.</em></h2><p>Whether you are building a team or taking the next step in your career, techglovia helps make the connection.</p></div><div className="service-grid"><Service icon={<BriefcaseBusiness/>} title="IT Recruitment" text="Connecting organizations with technology professionals across software, infrastructure, cloud, data and other technical functions."/><Service icon={<Users/>} title="Non-IT Recruitment" text="Supporting hiring across business operations, customer support, finance, administration, sales and other non-technical roles."/></div></div></section>
      <section className="cta-band"><div className="container cta-inner"><div><div className="eyebrow light">LET'S CONNECT</div><h2>Ready to find your next <em>right fit?</em></h2><p>Tell us what you are looking for. Let's start a conversation.</p></div><div className="cta-buttons"><button className="btn white" onClick={()=>go('candidate')}>I'm looking for a job <ArrowRight size={16}/></button><button className="btn outline-light" onClick={()=>go('employer')}>I'm hiring talent</button></div></div></section>
    </>}
    {active==='about' && <Page title="People first. Possibilities always." kicker="ABOUT techglovia" intro="techglovia is a recruitment company focused on connecting organizations with talent and helping professionals discover meaningful career opportunities across the United States and Canada."><div className="about-panels"><div className="about-panel"><h3>Our approach</h3><p>We take a people-focused approach to recruitment: understand the role, listen to the candidate, communicate clearly and support each step of the hiring process.</p></div><div className="about-panel navy"><h3>Our focus</h3><p>IT and non-IT recruitment for employers, with a respectful and transparent experience for candidates.</p></div></div></Page>}
    {active==='services' && <Page title="Recruitment that moves work forward." kicker="OUR SERVICES" intro="Flexible recruitment support for organizations hiring across the United States and Canada."><div className="service-grid"><Service icon={<BriefcaseBusiness/>} title="IT Recruitment" text="Technical talent search across software development, quality assurance, infrastructure, cloud, data, cybersecurity and IT support roles."/><Service icon={<Users/>} title="Non-IT Recruitment" text="Recruitment support for operations, customer service, administration, finance, accounting, sales, HR and other business functions."/><Service icon={<Building2/>} title="Recruitment Across Job Types" text="Recruitment support for the employment types and roles your organization needs to fill."/></div></Page>}
    {active==='jobs' && <Page title="Find your next opportunity." kicker="CAREERS AT techglovia" intro="Explore current openings and take the next step in your career."><div className="jobs-list">{jobs.length?jobs.map(job=><article className="job-card" key={job.id}><div><span className="job-category">{job.category}</span><h3>{job.title}</h3><p className="job-meta"><MapPin size={15}/>{job.location || 'USA / Canada'} <span>·</span>{job.employment_type || 'Full-time'}</p>{job.description&&<p className="job-desc">{job.description}</p>}</div><button className="btn primary small" onClick={()=>go('candidate')}>Apply now <ArrowRight size={15}/></button></article>):<div className="empty-state"><BriefcaseBusiness size={30}/><h3>New opportunities coming soon</h3><p>Submit your resume so our recruitment team can consider your profile for relevant openings.</p><button className="btn primary" onClick={()=>go('candidate')}>Submit your resume <ArrowRight size={16}/></button></div>}</div></Page>}
    {active==='candidate' && <Page title="Your next opportunity starts here." kicker="CANDIDATE REGISTRATION" intro="Share your details and upload your resume. Our team can review your profile for relevant IT and non-IT opportunities."><form className="form-card" onSubmit={submitCandidate}><div className="form-grid"><Field label="Full name *"><input required value={candidate.full_name} onChange={e=>setCandidate({...candidate,full_name:e.target.value})} placeholder="Your full name"/></Field><Field label="Email address *"><input required type="email" value={candidate.email} onChange={e=>setCandidate({...candidate,email:e.target.value})} placeholder="you@example.com"/></Field><Field label="Phone number *"><input required value={candidate.phone} onChange={e=>setCandidate({...candidate,phone:e.target.value})} placeholder="Include country code"/></Field><Field label="Current location *"><input required value={candidate.location} onChange={e=>setCandidate({...candidate,location:e.target.value})} placeholder="City, state / province"/></Field><Field label="Preferred market"><select value={candidate.country} onChange={e=>setCandidate({...candidate,country:e.target.value})}><option>USA</option><option>Canada</option><option>Open to both</option></select></Field><Field label="Recruitment area"><select value={candidate.area} onChange={e=>setCandidate({...candidate,area:e.target.value})}><option>IT</option><option>Non-IT</option><option>Both</option></select></Field><Field label="Total experience"><input value={candidate.experience} onChange={e=>setCandidate({...candidate,experience:e.target.value})} placeholder="e.g. 4 years"/></Field><Field label="Desired role"><input value={candidate.role} onChange={e=>setCandidate({...candidate,role:e.target.value})} placeholder="Job title / role"/></Field><Field label="Work authorization (optional)"><input value={candidate.work_authorization} onChange={e=>setCandidate({...candidate,work_authorization:e.target.value})} placeholder="Only share what is relevant to the role"/></Field><Field label="Resume *"><label className="upload-box"><UploadCloud/><span>{file?file.name:'Choose your resume (PDF, DOC, DOCX · max 5 MB)'}</span><input type="file" accept=".pdf,.doc,.docx" required onChange={e=>setFile(e.target.files?.[0]||null)}/></label></Field></div><label className="consent"><input type="checkbox" checked={candidate.consent} onChange={e=>setCandidate({...candidate,consent:e.target.checked})}/><span>I agree that techglovia may use the information and resume I submit to assess my suitability for recruitment opportunities, in accordance with the Privacy Policy. *</span></label><button className="btn primary" disabled={candidateBusy}>{candidateBusy?'Submitting…':'Submit profile'} <ArrowRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}<p className="form-note">Please do not upload government ID numbers, bank details or other unnecessary sensitive information.</p></form></Page>}
    {active==='employer' && <Page title="Let's build your team." kicker="EMPLOYER ENQUIRY" intro="Tell us about your hiring needs. We support IT and non-IT recruitment across the United States and Canada."><form className="form-card" onSubmit={submitEmployer}><div className="form-grid"><Field label="Your name *"><input required value={employer.name} onChange={e=>setEmployer({...employer,name:e.target.value})} placeholder="Contact person"/></Field><Field label="Company name *"><input required value={employer.company} onChange={e=>setEmployer({...employer,company:e.target.value})} placeholder="Organization"/></Field><Field label="Business email *"><input required type="email" value={employer.email} onChange={e=>setEmployer({...employer,email:e.target.value})} placeholder="name@company.com"/></Field><Field label="Phone number"><input value={employer.phone} onChange={e=>setEmployer({...employer,phone:e.target.value})} placeholder="Include country code"/></Field><Field label="Hiring location"><select value={employer.country} onChange={e=>setEmployer({...employer,country:e.target.value})}><option>USA</option><option>Canada</option><option>Both USA & Canada</option></select></Field><Field label="Employment type"><select value={employer.hiring_type} onChange={e=>setEmployer({...employer,hiring_type:e.target.value})}><option>Full-time</option><option>Part-time</option><option>Temporary</option><option>Multiple employment types</option></select></Field><Field label="Roles / skill sets needed *" wide><input required value={employer.roles} onChange={e=>setEmployer({...employer,roles:e.target.value})} placeholder="e.g. Software Engineer, Accountant, Customer Support"/></Field><Field label="Tell us about your hiring requirements *" wide><textarea required rows="5" value={employer.details} onChange={e=>setEmployer({...employer,details:e.target.value})} placeholder="Number of openings, experience level, location, target start date and other details…"/></Field></div><label className="consent"><input type="checkbox" checked={employer.consent} onChange={e=>setEmployer({...employer,consent:e.target.checked})}/><span>I agree that techglovia may contact me about this recruitment enquiry. *</span></label><button className="btn primary" disabled={employerBusy}>{employerBusy?'Sending…':'Send hiring enquiry'} <ArrowRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}</form></Page>}
    {active==='contact' && <Page title="We're here to connect." kicker="CONTACT techglovia" intro="Whether you're looking for talent or exploring your next career move, we'd be glad to hear from you."><div className="contact-grid"><div className="contact-card"><Mail/><span>Email</span><a href={`mailto:${email}`}>{email}</a></div><div className="contact-card"><Phone/><span>Phone</span><a href={`tel:${phone.replace(/[^+\d]/g,'')}`}>{phone}</a></div><div className="contact-card"><Globe2/><span>Markets</span><b>United States & Canada</b></div></div></Page>}
    <footer className="footer"><div className="container"><div className="footer-main"><div><button className="brand footer-brand" onClick={()=>go('home')}><span className="brand-mark">TG</span><span>Tech<span>Glovia</span><small>PEOPLE. POSSIBILITIES. PROGRESS.</small></span></button><p>Connecting people and opportunities through IT and non-IT recruitment across the United States and Canada.</p></div><div><h4>Explore</h4>{nav.slice(0,4).map(([id,label])=><button key={id} onClick={()=>go(id)}>{label}</button>)}</div><div><h4>Get started</h4><button onClick={()=>go('candidate')}>Submit your resume</button><button onClick={()=>go('employer')}>Hire talent</button><button onClick={()=>go('contact')}>Contact us</button></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} techglovia. All rights reserved.</span><span>Privacy-conscious recruitment. Equal opportunity.</span></div></div></footer>
  </>;
}
function Service({icon,title,text}) { return <div className="service-card"><div className="service-icon">{icon}</div><h3>{title}</h3><p>{text}</p><span className="service-arrow"><ChevronRight size={18}/></span></div>; }
function Page({title,kicker,intro,children}) { return <main className="page"><section className="page-hero"><div className="container"><div className="eyebrow light">{kicker}</div><h1>{title}</h1><p>{intro}</p></div></section><section className="section"><div className="container">{children}</div></section></main>; }
function Field({label,children,wide}) { return <label className={`field ${wide?'wide':''}`}><span>{label}</span>{children}</label>; }

export default App;

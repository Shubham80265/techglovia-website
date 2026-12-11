import React, { useEffect, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, Building2, CheckCircle2, Globe2, Menu, ShieldCheck, Users, X, UploadCloud, Mail, MapPin, Phone, ChevronRight } from 'lucide-react';
import { supabase } from './supabase';

const email = 'Hr@techglovia.com';
const phone = '+1 9428888079';
const FEATURED_JOBS = [{
  id: 'featured-senior-java-developer-canada', title: 'Senior Java Developer', category: 'IT', location: 'Canada',
  employment_type: 'Employment type to be confirmed',
  description: 'We are seeking a highly skilled Senior Java Developer to join our growing recruitment network. You will design, develop, and lead innovative solutions using modern Java technologies, while leveraging AI tools to build scalable and high-performance applications.',
  requirements: ['6+ years of professional software engineering experience','3+ years of hands-on full-stack development','Experience building scalable, customer-facing applications','Strong leadership and mentorship skills','Passion for innovation and continuous learning'],
  skills: [['Backend','Core Java, Spring Boot, Microservices'],['Databases','SQL Server, PostgreSQL, Oracle, MongoDB'],['Frontend','JavaScript, TypeScript, React / Angular (plus)'],['DevOps & Cloud','Docker, Kubernetes, AWS / Azure / GCP'],['AI/ML Tools','GitHub Copilot, Devin, Claude Code, Cursor (plus)'],['Other','GitHub, Performance Tuning, Strong Problem-Solving']]
}, {
  id: 'featured-data-engineer-toronto', title: 'Data Engineer', category: 'IT', location: 'Toronto, Ontario, Canada',
  employment_type: 'Full-Time',
  description: 'Join the Safety and Customer Care team supporting large-scale human and AI interactions. You will own data modeling and pipelines that power associate and AI agent platforms, ensuring reliable data, accurate reporting, and actionable business insights.',
  requirements: ['Bachelor’s degree in Computer Science, Engineering, Mathematics, Statistics, or a related field','4+ years of experience in data engineering, ideally with large-scale distributed systems','Strong skills in Spark, Python, and SQL performance tuning','Experience with AWS, Hadoop/S3, Hive, Presto, and Airflow','Understanding of ETL, workflow orchestration, and data warehousing','Collaborative mindset and strong problem-solving skills'],
  skills: [['Data Engineering','Data modeling, scalable pipelines'],['Programming','Python, SQL, Spark'],['Cloud & Data','AWS, Hadoop/S3, Hive, Presto'],['Orchestration','Airflow, ETL, data warehousing']]
}, {
  id: 'featured-devops-engineer-canada', title: 'DevOps Engineer', category: 'IT', location: 'Canada',
  employment_type: 'Full-Time',
  description: 'We are looking for a skilled DevOps Engineer to manage continuous integration and continuous delivery processes for cloud-native and traditional IT applications. You will support deployment automation, release management, infrastructure administration, and reliable production releases.',
  requirements: ['Bachelor’s degree in an engineering discipline','8+ years of overall IT experience and at least 4 years working with CI/CD pipelines','Experience with IBM UrbanCode Deploy, Subversion, CloudBees, Jenkins, Bitbucket (Git), and Nexus','Knowledge of release and change management processes','Familiarity with Scrum and Agile methodologies','Strong troubleshooting, automation, and communication skills'],
  skills: [['CI/CD','Jenkins, CloudBees, IBM UrbanCode Deploy'],['Source Control','Git, Bitbucket, Subversion'],['Build & Release','Maven, Gradle, Nexus'],['Methods','Agile, Scrum, release management']]
}, {
  id: 'featured-qa-analyst-toronto', title: 'QA Analyst', category: 'IT', location: 'Toronto, Ontario, Canada',
  employment_type: 'Employment type to be confirmed',
  description: 'Help ensure the quality, reliability, and performance of software applications. You will work closely with development and product teams, combining manual testing, automation, API validation, and AI-assisted QA practices.',
  requirements: ['Bachelor’s degree in Computer Science, Engineering, or a related field, or equivalent experience','4+ years of experience in software quality assurance','Knowledge of functional, integration, regression, and UAT testing','Experience with SQL, REST/SOAP APIs, and test automation using Playwright','Familiarity with Jira, TestRail, Bitbucket, CI/CD, and Agile methodologies','Excellent communication and problem-solving skills'],
  skills: [['Testing','Functional, integration, regression, UAT'],['Automation','Playwright, test frameworks'],['API & Data','REST, SOAP, SQL'],['Tools','Jira, TestRail, Bitbucket, Octopus']]
}];

function App() {
  const [active, setActive] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [jobs, setJobs] = useState(FEATURED_JOBS);
  const [notice, setNotice] = useState('');
  const [candidateBusy, setCandidateBusy] = useState(false);
  const [employerBusy, setEmployerBusy] = useState(false);
  const [candidate, setCandidate] = useState({ full_name:'', email:'', phone:'', location:'', country:'Canada', area:'IT', experience:'', role:'', work_authorization:'', password:'', confirm_password:'', consent:false });
  const [jobQuery, setJobQuery] = useState('');
  const [jobCategory, setJobCategory] = useState('All');
  const [jobCountry, setJobCountry] = useState('All');
  const [jobSort, setJobSort] = useState('newest');
  const [employer, setEmployer] = useState({ name:'', company:'', email:'', phone:'', country:'Canada', hiring_type:'Full-time', roles:'', details:'', consent:false });
  const [file, setFile] = useState(null);

  useEffect(() => { loadJobs(); }, []);
  useEffect(() => {
    const pageTitles = { home:'Global Recruitment & Career Opportunities', about:'About TechGlovia', services:'Recruitment Services', jobs:'Current Job Openings', candidate:'Submit Your Resume', employer:'Hire Talent', contact:'Contact TechGlovia', privacy:'Privacy Policy' };
    document.title = `${pageTitles[active] || 'TechGlovia'} | TechGlovia`;
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = active === 'jobs' ? 'Explore current IT and non-IT job opportunities with TechGlovia across Canada, the United States and the United Kingdom.' : 'TechGlovia connects people and employers through IT and non-IT recruitment across Canada, the United States and the United Kingdom.';
  }, [active]);
  async function loadJobs() {
    if (!supabase) return;
    const { data } = await supabase.from('jobs').select('id,title,category,location,country,employment_type,description,requirements,skills,created_at').eq('is_active', true).order('created_at', { ascending:false });
    if (data) {
      const uniqueFeatured = FEATURED_JOBS.filter(featured => !data.some(job => job.title.toLowerCase() === featured.title.toLowerCase()));
      setJobs([...data, ...uniqueFeatured]);
    }
  }
  function go(id) { setActive(id); setMobileOpen(false); setNotice(''); window.scrollTo({ top:0, behavior:'smooth' }); }
  async function submitCandidate(e) {
    e.preventDefault(); setNotice('');
    if (!candidate.consent) return setNotice('Please provide consent before submitting your details.');
    if (candidate.password.length < 12) return setNotice('Please choose a password with at least 12 characters.');
    if (candidate.password !== candidate.confirm_password) return setNotice('The passwords do not match.');
    if (!file) return setNotice('Please attach your resume (PDF, DOC or DOCX).');
    if (file.size > 5 * 1024 * 1024) return setNotice('Your resume must be 5 MB or smaller.');
    if (!supabase) {
      const body = [
        'Candidate registration for TechGlovia', '',
        `Name: ${candidate.full_name}`, `Email: ${candidate.email}`,
        `Phone: ${candidate.phone}`, `Location: ${candidate.location}`,
        `Preferred market: ${candidate.country}`, `Recruitment area: ${candidate.area}`,
        `Experience: ${candidate.experience}`, `Desired role: ${candidate.role}`,
        `Work authorization (optional): ${candidate.work_authorization}`,
        `Resume selected: ${file.name}`, '',
        'I have consented to TechGlovia using these details for recruitment purposes.',
        '', 'Please attach the selected resume file to this email before sending.'
      ].join('\n');
      window.location.href = `mailto:${email}?subject=${encodeURIComponent('Candidate Registration - ' + candidate.full_name)}&body=${encodeURIComponent(body)}`;
      setNotice('Your email app should open with your details. Attach your resume manually and send the email. This temporary free method does not upload files to a website.');
      return;
    }
    setCandidateBusy(true);
    try {
      const ext = file.name.split('.').pop().toLowerCase();
      if (!['pdf','doc','docx'].includes(ext)) throw new Error('Please upload a PDF, DOC or DOCX file.');
      const { data: authData, error: authError } = await supabase.auth.signUp({ email:candidate.email, password:candidate.password, options:{ emailRedirectTo:window.location.origin+'/candidate-portal', data:{ full_name:candidate.full_name, phone:candidate.phone, location:candidate.location, country:candidate.country, recruitment_area:candidate.area, experience:candidate.experience, desired_role:candidate.role, work_authorization:candidate.work_authorization } } });
      if (authError) throw authError;
      const user = authData.user;
      if (!user) throw new Error('Unable to create candidate record. Please try again.');
      if (!authData.session) {
        setNotice('Your account has been created. Please verify your email, then sign in to the Candidate Portal to finish your profile and upload your resume. Your password is the one you just created.');
        setCandidate({ full_name:'', email:'', phone:'', location:'', country:'Canada', area:'IT', experience:'', role:'', work_authorization:'', password:'', confirm_password:'', consent:false });
        setFile(null); e.target.reset(); return;
      }
      const path = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
      const { error: uploadError } = await supabase.storage.from('candidate-resumes').upload(path, file, { upsert:false, contentType:file.type || 'application/octet-stream' });
      if (uploadError) throw uploadError;
      const { error: insertError } = await supabase.from('candidates').insert({ user_id:user.id, full_name:candidate.full_name, email:candidate.email, phone:candidate.phone, location:candidate.location, country:candidate.country, recruitment_area:candidate.area, experience:candidate.experience, desired_role:candidate.role, work_authorization:candidate.work_authorization, resume_path:path, consent_at:new Date().toISOString() });
      if (insertError) throw insertError;
      setNotice('Thank you! Your profile and resume have been submitted. Please check your email if account confirmation is enabled.');
      setCandidate({ full_name:'', email:'', phone:'', location:'', country:'Canada', area:'IT', experience:'', role:'', work_authorization:'', password:'', confirm_password:'', consent:false }); setFile(null); e.target.reset();
    } catch (err) { setNotice(err.message || 'Something went wrong. Please try again.'); }
    finally { setCandidateBusy(false); }
  }
  async function submitEmployer(e) {
    e.preventDefault(); setNotice('');
    if (!employer.consent) return setNotice('Please provide consent before submitting your enquiry.');
    if (!supabase) {
      const body = [
        'Employer recruitment enquiry for TechGlovia', '',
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
    if (error) setNotice(error.message); else { setNotice('Thank you. Your recruitment enquiry has been received. Our team will get in touch.'); setEmployer({ name:'', company:'', email:'', phone:'', country:'Canada', hiring_type:'Full-time', roles:'', details:'', consent:false }); e.target.reset(); }
  }

  const nav = [['home','Home'],['about','About Us'],['services','Services'],['jobs','Job Openings'],['candidate','Submit Resume'],['employer','For Employers'],['contact','Contact'],['privacy','Privacy']];
  const filteredJobs = jobs.filter(job => {
    const q = jobQuery.trim().toLowerCase();
    const searchable = [job.title,job.description,job.location,job.country,job.category,...(job.skills||[]).flat()].join(' ').toLowerCase();
    return (!q || searchable.includes(q)) && (jobCategory === 'All' || job.category === jobCategory) && (jobCountry === 'All' || (job.country || 'Canada') === jobCountry);
  }).sort((a,b) => jobSort === 'title' ? a.title.localeCompare(b.title) : new Date(b.created_at || 0) - new Date(a.created_at || 0));
  return <>
    <header className="header"><div className="container nav-wrap"><button className="brand" onClick={()=>go('home')} aria-label="TechGlovia home"><img className="brand-logo" src="/techglovia-brand.webp" alt="TechGlovia" /><span className="brand-tagline">GLOBAL TALENT. FUTURE-READY TEAMS.</span></button>
      <button className="menu-btn" onClick={()=>setMobileOpen(!mobileOpen)} aria-label="Toggle menu">{mobileOpen?<X/>:<Menu/>}</button>
      <nav className={mobileOpen?'nav open':'nav'}>{nav.map(([id,label])=><button key={id} className={active===id?'nav-link selected':'nav-link'} onClick={()=>go(id)}>{label}</button>)}<button className="nav-cta" onClick={()=>go('employer')}>Hire Talent <ArrowRight size={16}/></button></nav>
    </div></header>
    {active==='home' && <>
      <section className="hero page-enter"><div className="hero-shape one"></div><div className="hero-watermark" aria-hidden="true"><img src="/hero-network.svg" alt=""/></div><div className="container hero-grid"><div className="hero-copy"><div className="eyebrow"><span></span> GLOBAL TALENT · CANADA, UNITED STATES & UNITED KINGDOM</div><h1>Connecting global talent with the right <em>opportunities.</em></h1><p className="hero-lead">We connect ambitious people with forward-thinking employers, bringing the right talent to the opportunities shaping tomorrow across Canada, the United States and the United Kingdom.</p><div className="hero-actions"><button className="btn primary" onClick={()=>go('jobs')}>Explore Opportunities <ArrowRight size={17}/></button><button className="btn secondary" onClick={()=>go('employer')}>Find Talent</button></div><div className="hero-proof"><div className="proof-icon"><Globe2 size={19}/></div><span><b>People. Potential. Progress.</b><small>Connecting talent with opportunity across borders</small></span></div></div><div className="hero-visual"><div className="visual-card main-card"><div className="visual-top"><span className="visual-dot"></span><span className="visual-dot"></span><span className="visual-dot"></span><label>Talent connection</label></div><div className="visual-illustration"><div className="orbit orbit-a"></div><div className="orbit orbit-b"></div><div className="person person-a"><div className="head"></div><div className="body"></div></div><div className="person person-b"><div className="head"></div><div className="body"></div></div><div className="connection"><Users size={27}/></div><div className="float-tag tag-one"><CheckCircle2 size={15}/> Right fit</div><div className="float-tag tag-two"><BriefcaseBusiness size={15}/> New opportunity</div></div><div className="visual-footer"><span>Talent</span><div className="progress"><i></i></div><span>Opportunity</span></div></div><div className="float-stat"><strong>IT + Non-IT</strong><small>Recruitment focus</small></div><div className="hero-square"></div></div></div></section>
      <section className="trust-strip"><div className="container trust-inner"><span>RECRUITMENT ACROSS</span><b><Globe2/> Canada</b><b><Globe2/> United States</b><b><Globe2/> United Kingdom</b><b><Users/> IT & Non-IT Talent</b></div></section>
      <section className="section reveal-section"><div className="container"><div className="section-heading center"><div className="eyebrow">WHAT WE DO</div><h2>Talent solutions built around <em>your goals.</em></h2><p>Whether you are building a team or taking the next step in your career, TechGlovia helps make the connection.</p></div><div className="service-grid"><Service icon={<BriefcaseBusiness/>} title="IT Recruitment" text="Connecting organizations with technology professionals across software, infrastructure, cloud, data and other technical functions."/><Service icon={<Users/>} title="Non-IT Recruitment" text="Supporting hiring across business operations, customer support, finance, administration, sales and other non-technical roles."/></div></div></section>
      <section className="cta-band"><div className="container cta-inner"><div><div className="eyebrow light">LET'S CONNECT</div><h2>Ready to find your next <em>right fit?</em></h2><p>Tell us what you are looking for. Let's start a conversation.</p></div><div className="cta-buttons"><button className="btn white" onClick={()=>go('candidate')}>I'm looking for a job <ArrowRight size={16}/></button><button className="btn outline-light" onClick={()=>go('employer')}>I'm hiring talent</button></div></div></section>
    </>}
    {active==='about' && <Page title="People first. Possibilities always." kicker="ABOUT TECHGLOVIA" intro="TechGlovia is a recruitment company focused on connecting organizations with talent and helping professionals discover meaningful career opportunities across Canada, the United States and the United Kingdom."><div className="about-panels"><div className="about-panel"><h3>Our approach</h3><p>We take a people-focused approach to recruitment: understand the role, listen to the candidate, communicate clearly and support each step of the hiring process.</p></div><div className="about-panel navy"><h3>Our focus</h3><p>IT and non-IT recruitment for employers, with a respectful and transparent experience for candidates.</p></div></div></Page>}
    {active==='services' && <Page title="Recruitment that moves work forward." kicker="OUR SERVICES" intro="Flexible recruitment support for organizations hiring across Canada, the United States and the United Kingdom."><div className="service-grid"><Service icon={<BriefcaseBusiness/>} title="IT Recruitment" text="Technical talent search across software development, quality assurance, infrastructure, cloud, data, cybersecurity and IT support roles."/><Service icon={<Users/>} title="Non-IT Recruitment" text="Recruitment support for operations, customer service, administration, finance, accounting, sales, HR and other business functions."/><Service icon={<Building2/>} title="Recruitment Across Job Types" text="Recruitment support for the employment types and roles your organization needs to fill."/></div></Page>}
    {active==='jobs' && <Page title="Find your next opportunity." kicker="GLOBAL CAREERS" intro="Explore current openings across Canada, the United States and the United Kingdom, and take the next step in your career."><div className="jobs-toolbar"><input aria-label="Search jobs" value={jobQuery} onChange={e=>setJobQuery(e.target.value)} placeholder="Search job title, skill or keyword"/><select aria-label="Filter by category" value={jobCategory} onChange={e=>setJobCategory(e.target.value)}><option>All</option><option>IT</option><option>Non-IT</option><option>Other</option></select><select aria-label="Filter by country" value={jobCountry} onChange={e=>setJobCountry(e.target.value)}><option>All</option><option>Canada</option><option>United States</option><option>United Kingdom</option></select><select aria-label="Sort jobs" value={jobSort} onChange={e=>setJobSort(e.target.value)}><option value="newest">Newest first</option><option value="title">Title A–Z</option></select></div><div className="jobs-list">{filteredJobs.map(job=><article className="job-card" key={job.id}><div><span className="job-category">{job.category || 'IT'} · {job.country || 'Canada'}</span><h3>{job.title}</h3><p className="job-meta"><MapPin size={15}/>{job.location || "Canada"} <span>·</span>{job.employment_type || 'Details available on enquiry'}</p>{job.description&&<p className="job-desc">{job.description}</p>}{job.requirements&&<><h4 className="job-subheading">What we're looking for</h4><ul className="job-points">{job.requirements.map(item=><li key={item}>{item}</li>)}</ul></>}{job.skills&&<><h4 className="job-subheading">Key skills</h4><div className="job-skills">{job.skills.map((skill,i)=>Array.isArray(skill)?<p key={i}><b>{skill[0]}:</b> {skill[1]}</p>:<p key={i}>{skill}</p>)}</div></>}</div><button className="btn primary small" onClick={()=>{setCandidate({...candidate,role:job.title,country:job.country || 'Canada'});go('candidate')}}>Apply now <ArrowRight size={15}/></button></article>)}</div><p className="jobs-contact-note">To enquire about this opening, email <a href={`mailto:${email}?subject=${encodeURIComponent('Senior Java Developer - Canada application')}`}>{email}</a>.</p></Page>}
    {active==='candidate' && <Page title="Your next opportunity starts here." kicker="CANDIDATE REGISTRATION" intro="Share your details and upload your resume. Our team can review your profile for relevant IT and non-IT opportunities."><form className="form-card" onSubmit={submitCandidate}><div className="form-grid"><Field label="Full name *"><input required value={candidate.full_name} onChange={e=>setCandidate({...candidate,full_name:e.target.value})} placeholder="Your full name"/></Field><Field label="Email address *"><input required type="email" value={candidate.email} onChange={e=>setCandidate({...candidate,email:e.target.value})} placeholder="you@example.com"/></Field><Field label="Phone number *"><input required value={candidate.phone} onChange={e=>setCandidate({...candidate,phone:e.target.value})} placeholder="Include country code"/></Field><Field label="Current location *"><input required value={candidate.location} onChange={e=>setCandidate({...candidate,location:e.target.value})} placeholder="City, state / province"/></Field><Field label="Preferred market"><select value={candidate.country} onChange={e=>setCandidate({...candidate,country:e.target.value})}><option>Canada</option><option>United States</option><option>United Kingdom</option></select></Field><Field label="Recruitment area"><select value={candidate.area} onChange={e=>setCandidate({...candidate,area:e.target.value})}><option>IT</option><option>Non-IT</option><option>Both</option></select></Field><Field label="Total experience"><input value={candidate.experience} onChange={e=>setCandidate({...candidate,experience:e.target.value})} placeholder="e.g. 4 years"/></Field><Field label="Desired role"><input value={candidate.role} onChange={e=>setCandidate({...candidate,role:e.target.value})} placeholder="Job title / role"/></Field><Field label="Work authorization (optional)"><input value={candidate.work_authorization} onChange={e=>setCandidate({...candidate,work_authorization:e.target.value})} placeholder="Only share what is relevant to the role"/></Field><Field label="Create password *"><input type="password" minLength="12" autoComplete="new-password" value={candidate.password} onChange={e=>setCandidate({...candidate,password:e.target.value})} placeholder="At least 12 characters" required/></Field><Field label="Confirm password *"><input type="password" minLength="12" autoComplete="new-password" value={candidate.confirm_password} onChange={e=>setCandidate({...candidate,confirm_password:e.target.value})} placeholder="Re-enter your password" required/></Field><Field label="Resume *"><label className="upload-box"><UploadCloud/><span>{file?file.name:'Choose your resume (PDF, DOC, DOCX · max 5 MB)'}</span><input type="file" accept=".pdf,.doc,.docx" required onChange={e=>setFile(e.target.files?.[0]||null)}/></label></Field></div><label className="consent"><input type="checkbox" checked={candidate.consent} onChange={e=>setCandidate({...candidate,consent:e.target.checked})}/><span>I agree that TechGlovia may use the information and resume I submit to assess my suitability for recruitment opportunities, in accordance with the Privacy Policy. *</span></label><button className="btn primary" disabled={candidateBusy}>{candidateBusy?'Submitting…':'Submit profile'} <ArrowRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}<p className="form-note">Please do not upload government ID numbers, bank details or other unnecessary sensitive information. Already registered? <a href="/candidate-portal">Sign in to your Candidate Portal</a>.</p></form></Page>}
    {active==='employer' && <Page title="Let's build your team." kicker="EMPLOYER ENQUIRY" intro="Tell us about your hiring needs. We support IT and non-IT recruitment across Canada, the United States and the United Kingdom."><form className="form-card" onSubmit={submitEmployer}><div className="form-grid"><Field label="Your name *"><input required value={employer.name} onChange={e=>setEmployer({...employer,name:e.target.value})} placeholder="Contact person"/></Field><Field label="Company name *"><input required value={employer.company} onChange={e=>setEmployer({...employer,company:e.target.value})} placeholder="Organization"/></Field><Field label="Business email *"><input required type="email" value={employer.email} onChange={e=>setEmployer({...employer,email:e.target.value})} placeholder="name@company.com"/></Field><Field label="Phone number"><input value={employer.phone} onChange={e=>setEmployer({...employer,phone:e.target.value})} placeholder="Include country code"/></Field><Field label="Hiring location"><select value={employer.country} onChange={e=>setEmployer({...employer,country:e.target.value})}><option>Canada</option><option>United States</option><option>United Kingdom</option></select></Field><Field label="Employment type"><select value={employer.hiring_type} onChange={e=>setEmployer({...employer,hiring_type:e.target.value})}><option>Full-time</option><option>Part-time</option><option>Temporary</option><option>Multiple employment types</option></select></Field><Field label="Roles / skill sets needed *" wide><input required value={employer.roles} onChange={e=>setEmployer({...employer,roles:e.target.value})} placeholder="e.g. Software Engineer, Accountant, Customer Support"/></Field><Field label="Tell us about your hiring requirements *" wide><textarea required rows="5" value={employer.details} onChange={e=>setEmployer({...employer,details:e.target.value})} placeholder="Number of openings, experience level, location, target start date and other details…"/></Field></div><label className="consent"><input type="checkbox" checked={employer.consent} onChange={e=>setEmployer({...employer,consent:e.target.checked})}/><span>I agree that TechGlovia may contact me about this recruitment enquiry. *</span></label><button className="btn primary" disabled={employerBusy}>{employerBusy?'Sending…':'Send hiring enquiry'} <ArrowRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}</form></Page>}
    {active==='privacy' && <Page title="Your information deserves care." kicker="PRIVACY POLICY" intro="This notice explains how TechGlovia uses information submitted through this website for recruitment and employer enquiries."><div className="privacy-content"><h3>Information we collect</h3><p>Depending on the form you use, we may receive your name, contact details, location, preferred market, recruitment interests, work experience, resume and information about an employer's hiring needs.</p><h3>How we use it</h3><p>We use candidate information to review suitability for relevant opportunities, communicate about recruitment, and maintain a candidate profile. We use employer enquiry information to respond to hiring requests and provide recruitment services.</p><h3>Resume and account security</h3><p>Candidate resumes are stored in a private storage area when the online portal is configured. Access is restricted by account permissions. Do not submit passport numbers, government identification numbers, bank details or other unnecessary sensitive information.</p><h3>Sharing and retention</h3><p>We do not publish candidate resumes. Information may be shared with a prospective employer only where relevant to a recruitment opportunity and handled in accordance with applicable requirements. We retain information only for as long as it is reasonably needed for recruitment, legal or operational purposes, subject to applicable law.</p><h3>Your choices</h3><p>You may ask to access, correct or request deletion of your information, subject to applicable legal requirements, by contacting <a href="mailto:${email}">${email}</a>. Please use the email address associated with your candidate account.</p><h3>Contact</h3><p>Questions about this notice can be sent to <a href="mailto:${email}">${email}</a>.</p><p className="form-note">This privacy notice is a general description of current website practices, not legal advice. TechGlovia should review it against its actual recruitment processes and applicable privacy laws before relying on it as a formal legal policy.</p></div></Page>}
    {active==='contact' && <Page title="We're here to connect." kicker="CONTACT TECHGLOVIA" intro="Whether you're looking for talent or exploring your next career move, we'd be glad to hear from you."><div className="contact-grid"><div className="contact-card"><Mail/><span>Email</span><a href={`mailto:${email}`}>{email}</a></div><div className="contact-card"><Phone/><span>Phone</span><a href={`tel:${phone.replace(/[^+\d]/g,'')}`}>{phone}</a></div><div className="contact-card"><Globe2/><span>Markets</span><b>Canada, United States &amp; United Kingdom</b></div></div></Page>}
    <footer className="footer"><div className="container"><div className="footer-main"><div><button className="brand footer-brand" onClick={()=>go('home')}><img className="brand-logo" src="/techglovia-brand.webp" alt="TechGlovia" /><span className="brand-tagline">YOUR NEXT GLOBAL TECH ROLE STARTS HERE.</span></button><p>Connecting people and opportunities through IT and non-IT recruitment across Canada, the United States and the United Kingdom.</p><div className="footer-contact"><a href={`mailto:${email}`}>{email}</a><a href={`tel:${phone.replace(/[^+\d]/g,'')}`}>{phone}</a></div></div><div><h4>Explore</h4>{nav.slice(0,4).map(([id,label])=><button key={id} onClick={()=>go(id)}>{label}</button>)}<a href="/candidate-portal" className="footer-admin-link">Candidate Login</a><a href="/admin" className="footer-admin-link">Admin Login</a><button onClick={()=>go('privacy')}>Privacy Policy</button></div><div><h4>Get started</h4><button onClick={()=>go('candidate')}>Submit your resume</button><button onClick={()=>go('employer')}>Hire talent</button><button onClick={()=>go('contact')}>Contact us</button></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} TechGlovia. All rights reserved.</span><span>Privacy-conscious recruitment. Equal opportunity.</span></div></div></footer>
  </>;
}
function Service({icon,title,text}) { return <div className="service-card"><div className="service-icon">{icon}</div><h3>{title}</h3><p>{text}</p><span className="service-arrow"><ChevronRight size={18}/></span></div>; }
function Page({title,kicker,intro,children}) { return <main className="page"><section className="page-hero"><div className="container"><div className="eyebrow light">{kicker}</div><h1>{title}</h1><p>{intro}</p></div></section><section className="section"><div className="container">{children}</div></section></main>; }
function Field({label,children,wide}) { return <label className={`field ${wide?'wide':''}`}><span>{label}</span>{children}</label>; }

export default App;

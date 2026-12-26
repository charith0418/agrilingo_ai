import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight, ArrowUpRight, Bell, CalendarDays, CheckCircle2, ChevronDown,
  ChevronLeft, CircleHelp, ClipboardCheck, Clock3, FileCheck2, FileText, Filter, LayoutDashboard,
  Leaf, LockKeyhole, LogOut, Mail, MapPin, Menu, Moon, Search, Settings2, ShieldCheck, Sprout,
  Sun, Truck, Users, X, type LucideIcon,
} from 'lucide-react';
import { checkDemoLogin, dateLabel, DEMO_LOGIN, demoCases, filterCases, rowsForPage, STATUS_LABEL, SUBSIDY_LABEL, summary, type FarmerCase, type Page, type Status } from './demo';

const NAV: { page: Page; label: string; icon: LucideIcon }[] = [
  {page:'dashboard',label:'Overview',icon:LayoutDashboard},
  {page:'farmers',label:'Farmer registrations',icon:Users},
  {page:'fields',label:'Field verification',icon:MapPin},
  {page:'inspections',label:'Inspections',icon:ClipboardCheck},
  {page:'subsidies',label:'Fertilizer subsidies',icon:Sprout},
  {page:'distribution',label:'Distribution',icon:Truck},
  {page:'reports',label:'Reports & analytics',icon:FileText},
  {page:'settings',label:'Settings',icon:Settings2},
];
const PAGE_COPY: Record<Page,{title:string;description:string}> = {
  dashboard:{title:'Dashboard',description:'Monitor farmer registrations, field inspections and subsidy activity.'},
  farmers:{title:'Farmer registrations',description:'Review the sample registration queue and see application status.'},
  fields:{title:'Field verification',description:'Compare declared acreage with the sample GPS area before a field inspection.'},
  inspections:{title:'Inspection schedule',description:'Review cases requiring physical inspection and their scheduled dates.'},
  subsidies:{title:'Fertilizer subsidies',description:'Review applications associated with verified sample farmers.'},
  distribution:{title:'Distribution records',description:'Monitor approved and distributed sample allocations.'},
  reports:{title:'Reports & analytics',description:'Review the status breakdown of the sample agricultural records.'},
  settings:{title:'Settings',description:'Manage your portal appearance and current development session.'},
};

function Brand(){return <div className="brand"><span className="brand-mark"><Sprout size={25} strokeWidth={2}/></span><div><strong>Govi Saviya <span>AI</span></strong><small>AGRICULTURAL OFFICER</small></div></div>}

function Login({onLogin,dark,onTheme}:{onLogin:()=>void;dark:boolean;onTheme:()=>void}){
  const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [showPassword,setShowPassword]=useState(false); const [error,setError]=useState('');
  const development=import.meta.env.DEV;
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setError('');if(!development){setError('Officer authentication is not connected. Use the development server for the sample portal.');return;}if(checkDemoLogin(email,password))onLogin();else setError('Incorrect sample credentials. Use “Fill demo credentials” to try the preview.');}
  return <main className="login-page">
    <section className="login-art" style={{backgroundImage:"url('/images/paddy-sunrise.png')"}}>
      <div className="login-shade"><Brand/><div className="login-copy"><span className="pill on-dark"><Leaf size={15}/> Agricultural services</span><h1>Better decisions.<br/>Stronger farming communities.</h1><p>One workspace for reviewing farmer applications, field inspections and agricultural support.</p></div><span className="login-footer"><ShieldCheck size={17}/> Officer workspace · Development preview</span></div>
    </section>
    <section className="login-main">
      <div className="login-top"><span>Officer portal</span><button className="icon-button" aria-label={dark?'Use light theme':'Use dark theme'} onClick={onTheme}>{dark?<Sun size={20}/>:<Moon size={20}/>}</button></div>
      <div className="login-form-wrap">
        <span className="login-emblem"><ShieldCheck size={29}/></span>
        <h2>Welcome back</h2><p className="subtle">Sign in to your agricultural officer workspace.</p>
        <form onSubmit={submit} className="login-form">
          <label htmlFor="email">Officer email</label><div className="input-wrap"><Mail size={19}/><input id="email" type="email" autoComplete="off" value={email} onChange={e=>setEmail(e.target.value)} placeholder="officer@example.invalid" required/></div>
          <label htmlFor="password">Password</label><div className="input-wrap"><LockKeyhole size={19}/><input id="password" type={showPassword?'text':'password'} autoComplete="off" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter demo password" required/><button type="button" className="text-button" onClick={()=>setShowPassword(v=>!v)}>{showPassword?'Hide':'Show'}</button></div>
          {error && <p role="alert" className="error">{error}</p>}
          <button className="primary-button login-submit" disabled={!development}>Sign in <ArrowRight size={18}/></button>
        </form>
        <div className="demo-login"><span className="demo-icon"><CircleHelp size={20}/></span><div><strong>Try the demo</strong><p>Fictional credentials only. Do not enter real account details.</p><button className="text-button" onClick={()=>{setEmail(DEMO_LOGIN.email);setPassword(DEMO_LOGIN.password);setError('');}} disabled={!development}>Fill demo credentials <ArrowRight size={15}/></button></div></div>
        {!development&&<p className="error">Production sign-in is disabled until secure backend authentication is implemented.</p>}
      </div><footer>Govi Saviya AI · Officer workspace</footer>
    </section>
  </main>
}
function StatusBadge({status}:{status:Status}){return <span className={'status status-'+status}><i/>{STATUS_LABEL[status]}</span>}
function SubsidyBadge({status}:{status:FarmerCase['subsidy']}){return <span className={'status subsidy-'+status}><i/>{SUBSIDY_LABEL[status]}</span>}

function CaseTable({rows,onOpen,page='farmers'}:{rows:FarmerCase[];onOpen:(row:FarmerCase)=>void;page?:Page}){
  const subsidy=page==='subsidies'||page==='distribution';
  return <div className="table-scroll"><table><thead><tr><th>Farmer / Reference</th><th>District</th><th>{page==='inspections'?'Inspection date':'Submitted'}</th><th>{subsidy?'Subsidy status':'Application status'}</th><th className="align-right">Details</th></tr></thead><tbody>
    {rows.map(r=><tr key={r.id}><td><div className="person-cell"><span className="initials">{r.id.slice(-2)}</span><div><strong>{r.name}</strong><small>{r.id}</small></div></div></td><td>{r.district}</td><td>{page==='inspections'?(r.inspectionDate?dateLabel(r.inspectionDate):'Not scheduled'):dateLabel(r.submitted)}</td><td>{subsidy?<SubsidyBadge status={r.subsidy}/>:<StatusBadge status={r.status}/>}</td><td className="align-right"><button className="view-button" aria-label={'View '+r.name} onClick={()=>onOpen(r)}>View <ArrowUpRight size={15}/></button></td></tr>)}
    {!rows.length&&<tr><td colSpan={5}><div className="empty"><Search size={28}/><strong>No matching records</strong><small>Change your search or filters.</small></div></td></tr>}
  </tbody></table></div>
}

function CaseDetails({row,onClose}:{row:FarmerCase;onClose:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog=ref.current;if(dialog&&!dialog.open)dialog.showModal();return()=>{if(dialog?.open)dialog.close();};},[]);
  const difference=Math.abs(row.acres-row.estimate);
  return <dialog ref={ref} className="case-dialog" onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className="dialog-inner"><header className="dialog-header"><div><small>{row.id}</small><h2>{row.name}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close case details"><X size={21}/></button></header>
      <div className="dialog-body"><StatusBadge status={row.status}/><div className="detail-grid"><div><small>District</small><strong>{row.district}</strong></div><div><small>Submitted</small><strong>{dateLabel(row.submitted)}</strong></div></div>
      <h3>Field acreage comparison</h3><div className="detail-grid"><div><small>Declared</small><strong>{row.acres.toFixed(2)} acres</strong></div><div><small>Sample GPS estimate</small><strong>{row.estimate.toFixed(2)} acres</strong></div></div>
      <div className="notice"><MapPin size={19}/><div>Difference: <strong>{difference.toFixed(2)} acres</strong><br/><small>Illustrative estimate only. Field measurement does not establish ownership or eligibility.</small></div></div>
      <h3>Inspection & subsidy</h3><div className="detail-grid"><div><small>Inspection date</small><strong>{row.inspectionDate?dateLabel(row.inspectionDate):'Not scheduled'}</strong></div><div><small>Subsidy status</small><SubsidyBadge status={row.subsidy}/></div></div>
      <div className="notice"><ShieldCheck size={19}/><div><strong>Practice record only</strong><br/><small>Verification decisions and subsidy approvals will be implemented in the next workflow. This screen does not change official records.</small></div></div></div>
      <footer className="dialog-footer"><button className="secondary-button" onClick={onClose}>Close details</button></footer>
    </div>
  </dialog>
}

function Metrics({rows,open}:{rows:FarmerCase[];open:(page:Page)=>void}){
  const s=summary(rows);const cards:{label:string;value:number;sub:string;icon:LucideIcon;color:string;page:Page}[]=[
    {label:'Verified farmers',value:s.verified,sub:'Verified sample registrations',icon:Users,color:'green',page:'farmers'},
    {label:'Pending applications',value:s.pending,sub:'Awaiting review or correction',icon:Clock3,color:'amber',page:'fields'},
    {label:'Field inspections',value:s.inspections,sub:'Requiring a physical visit',icon:MapPin,color:'blue',page:'inspections'},
    {label:'Subsidy approvals',value:s.approved,sub:'Approved or distributed',icon:Sprout,color:'violet',page:'subsidies'},
  ];
  return <div className="metric-grid">{cards.map(({label,value,sub,icon:Icon,color,page})=><button key={label} className="metric-card" onClick={()=>open(page)}><div className="metric-top"><span className={'metric-icon '+color}><Icon size={22}/></span><ArrowUpRight className="metric-arrow" size={17}/></div><span className="metric-label">{label}</span><strong>{value.toString().padStart(2,'0')}</strong><small>{sub}</small></button>)}</div>
}
function Breakdown({rows}:{rows:FarmerCase[]}){
  const groups=(Object.keys(STATUS_LABEL) as Status[]).map(status=>({status,n:rows.filter(r=>r.status===status).length}));
  return <section className="panel breakdown"><div className="panel-title"><div><h2>Registration status</h2><p>All sample applications</p></div><span className="panel-count">{rows.length} total</span></div><div className="stacked-bar" aria-label="Registration status distribution">{groups.filter(g=>g.n>0).map(g=><span key={g.status} className={'bar-'+g.status} style={{flex:g.n}} title={STATUS_LABEL[g.status]+': '+g.n}/>)}</div><div className="breakdown-rows">{groups.map(g=><div className="breakdown-row" key={g.status}><span className={'legend-dot bar-'+g.status}/><span>{STATUS_LABEL[g.status]}</span><strong>{g.n}</strong></div>)}</div></section>
}
function DistrictBreakdown({rows}:{rows:FarmerCase[]}){
  const districts=[...new Set(rows.map(r=>r.district))].map(district=>({district,count:rows.filter(r=>r.district===district).length,verified:rows.filter(r=>r.district===district&&r.status==='verified').length})).sort((a,b)=>b.count-a.count);
  return <section className="panel district-panel"><div className="panel-title"><div><h2>District coverage</h2><p>Sample registrations by district</p></div><MapPin size={20}/></div><div className="district-bars">{districts.map(d=><div key={d.district}><div className="district-label"><strong>{d.district}</strong><small>{d.verified} verified / {d.count}</small></div><div className="district-track"><span style={{width:(d.count/Math.max(rows.length,1)*100)+'%'}}/><i style={{width:(d.verified/Math.max(rows.length,1)*100)+'%'}}/></div></div>)}</div></section>
}
function Dashboard({rows,onOpen,open}:{rows:FarmerCase[];onOpen:(r:FarmerCase)=>void;open:(page:Page)=>void}){
  const s=summary(rows);
  return <div className="dashboard">
    <section className="hero"><div className="hero-copy"><span className="pill on-dark"><Leaf size={15}/> Govi Saviya AI</span><h2>Welcome, Officer</h2><p>Review farmer applications and support fair, accurate agricultural services.</p><button className="hero-button" onClick={()=>open('farmers')}>Review registrations <ArrowRight size={18}/></button></div><div className="hero-photo" style={{backgroundImage:"url('/images/field-inspection.png')"}}/></section>
    <Metrics rows={rows} open={open}/>
    <div className="insights-grid"><Breakdown rows={rows}/><section className="panel action-panel"><div className="panel-title"><div><h2>Action queue</h2><p>Focus on cases requiring attention</p></div><span className="mini-icon"><ClipboardCheck size={21}/></span></div>
      {[{title:'Application review',desc:'New, reviewing or correction cases',n:s.pending,icon:FileCheck2,page:'fields' as Page,color:'amber'},{title:'Field inspections',desc:'Cases with a scheduled inspection',n:s.inspections,icon:CalendarDays,page:'inspections' as Page,color:'blue'},{title:'Subsidy requests',desc:'Verified cases awaiting approval',n:rows.filter(r=>r.subsidy==='pending').length,icon:Sprout,page:'subsidies' as Page,color:'green'}].map(({title,desc,n,icon:Icon,page,color})=><button key={title} className="queue-row" onClick={()=>open(page)}><span className={'metric-icon '+color}><Icon size={20}/></span><span className="queue-text"><strong>{title}</strong><small>{desc}</small></span><strong className="queue-count">{n}</strong><ArrowRight size={17}/></button>)}
    </section></div>
    <section className="panel table-panel"><div className="panel-title"><div><h2>Recent applications</h2><p>Most recently submitted sample registrations</p></div><button className="subtle-button" onClick={()=>open('farmers')}>View all <ArrowRight size={16}/></button></div><CaseTable rows={rows.slice(0,5)} onOpen={onOpen}/></section>
  </div>
}

function RecordsPage({page,rows,query,setQuery,onOpen}:{page:Page;rows:FarmerCase[];query:string;setQuery:(v:string)=>void;onOpen:(r:FarmerCase)=>void}){
  const [status,setStatus]=useState<Status|'all'>('all'); const [district,setDistrict]=useState('');
  const list=rowsForPage(rows,page);
  const visible=filterCases(list,query,status,district);
  const cols=[...new Set(list.map(r=>r.district))].sort();
  return <section className="panel table-panel records"><div className="panel-title"><div><h2>{PAGE_COPY[page].title}</h2><p>{visible.length} of {list.length} sample records</p></div><span className="pill"><Filter size={15}/> Filter records</span></div>
    <div className="filters"><div className="input-wrap search-filter"><Search size={18}/><input aria-label="Search records" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name, reference or district"/></div><select aria-label="Filter by application status" value={status} onChange={e=>setStatus(e.target.value as Status|'all')}><option value="all">All statuses</option>{(Object.keys(STATUS_LABEL) as Status[]).map(k=><option key={k} value={k}>{STATUS_LABEL[k]}</option>)}</select><select aria-label="Filter by district" value={district} onChange={e=>setDistrict(e.target.value)}><option value="">All districts</option>{cols.map(d=><option key={d}>{d}</option>)}</select><button className="secondary-button" onClick={()=>{setQuery('');setDistrict('');setStatus('all');}}>Clear</button></div>
    <CaseTable rows={visible} onOpen={onOpen} page={page}/>
    <div className="panel-footer"><ShieldCheck size={16}/> Development records. No official changes are made.</div>
  </section>
}

export default function App(){
  const [signedIn,setSignedIn]=useState(false);const [dark,setDark]=useState(false);
  const [page,setPage]=useState<Page>('dashboard');const [mobileOpen,setMobileOpen]=useState(false);const [collapsed,setCollapsed]=useState(false);
  const [search,setSearch]=useState('');const [topSearch,setTopSearch]=useState('');const [selected,setSelected]=useState<FarmerCase|null>(null);
  const rows=useMemo(()=>demoCases(),[]);
  useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';},[dark]);
  function open(next:Page,q=''){setPage(next);setSearch(q);setMobileOpen(false);setSelected(null);window.scrollTo({top:0,behavior:'auto'});}
  function logout(){if(window.confirm('Leave the officer preview?')){setSignedIn(false);setPage('dashboard');setSelected(null);setMobileOpen(false);setSearch('');setTopSearch('');}}
  if(!signedIn)return <Login onLogin={()=>{setSignedIn(true);setPage('dashboard');}} dark={dark} onTheme={()=>setDark(v=>!v)}/>;
  return <div className={'app-shell'+(collapsed?' collapsed':'')}>
    {mobileOpen&&<button className="mobile-backdrop" aria-label="Close navigation" onClick={()=>setMobileOpen(false)}/>}
    <aside className={'sidebar'+(mobileOpen?' mobile-open':'')}>
      <div className="sidebar-top"><Brand/><button className="sidebar-close" aria-label="Close menu" onClick={()=>setMobileOpen(false)}><X size={22}/></button></div>
      <div className="workspace-label">OFFICER WORKSPACE</div>
      <nav aria-label="Officer navigation">{NAV.map(({page:next,label,icon:Icon})=><button key={next} aria-current={page===next?'page':undefined} title={label} className={'nav-link'+(page===next?' active':'')} onClick={()=>open(next)}><Icon size={20}/><span>{label}</span>{page===next&&<span className="nav-indicator"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-preview"><ShieldCheck size={18}/><span>Development preview</span></div><button className="nav-link logout" onClick={logout}><LogOut size={20}/><span>Sign out</span></button></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-button desktop-toggle" aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={()=>setCollapsed(v=>!v)}>{collapsed?<Menu size={21}/>:<ChevronLeft size={21}/>}</button><button className="icon-button mobile-toggle" aria-label="Open navigation" onClick={()=>setMobileOpen(true)}><Menu size={22}/></button><span className="breadcrumb">Officer Portal <span>/</span> <strong>{NAV.find(n=>n.page===page)?.label}</strong></span></div>
        <form className="top-search" onSubmit={e=>{e.preventDefault();open('farmers',topSearch);}}><Search size={18}/><input aria-label="Search farmer records" placeholder="Search farmer records" value={topSearch} onChange={e=>setTopSearch(e.target.value)}/></form>
        <div className="top-actions"><button className="icon-button" title="Inspection queue" aria-label="Open inspection queue" onClick={()=>open('inspections')}><Bell size={20}/>{summary(rows).inspections>0&&<span className="notification-dot"/>}</button><button className="icon-button" aria-label={dark?'Use light theme':'Use dark theme'} onClick={()=>setDark(v=>!v)}>{dark?<Sun size={20}/>:<Moon size={20}/>}</button><button className="officer-avatar" aria-label="Officer settings" onClick={()=>open('settings')}><span>AO</span><div><strong>Demo Officer</strong><small>Officer account</small></div><ChevronDown size={15}/></button></div>
      </header>
      <div className="main-content">
        <div className="page-heading"><div><h1>{PAGE_COPY[page].title}</h1><p>{PAGE_COPY[page].description}</p></div><div className="header-pills"><span className="pill"><CalendarDays size={16}/>{dateLabel(new Date(Date.now()+330*60000).toISOString().slice(0,10))}</span><span className="pill demo-pill"><i/> Demo data</span></div></div>
        {page==='dashboard'?<Dashboard rows={rows} onOpen={setSelected} open={open}/>:page==='reports'?<div className="dashboard"><Metrics rows={rows} open={open}/><div className="insights-grid"><Breakdown rows={rows}/><DistrictBreakdown rows={rows}/></div></div>:page==='settings'?<div className="settings-grid"><section className="panel"><div className="panel-title"><div><h2>Officer account</h2><p>Development session only</p></div><ShieldCheck size={21}/></div><div className="detail-grid"><div><small>Account</small><strong>Demo Officer</strong></div><div><small>Email</small><strong>{DEMO_LOGIN.email}</strong></div></div><div className="notice"><LockKeyhole size={20}/><small>Authentication and district permissions must be enforced by the FastAPI backend before deployment.</small></div><button className="secondary-button" onClick={logout}><LogOut size={17}/> Sign out</button></section><section className="panel"><div className="panel-title"><div><h2>Appearance</h2><p>Choose your preferred portal theme</p></div></div><div className="theme-options"><button className={'theme-option'+(!dark?' chosen':'')} onClick={()=>setDark(false)}><Sun size={25}/> Light theme {!dark&&<CheckCircle2 size={18}/>}</button><button className={'theme-option'+(dark?' chosen':'')} onClick={()=>setDark(true)}><Moon size={25}/> Dark theme {dark&&<CheckCircle2 size={18}/>}</button></div></section></div>:<RecordsPage key={page} page={page} rows={rows} query={search} setQuery={setSearch} onOpen={setSelected}/>}
        <footer className="portal-footer">Govi Saviya AI · Agricultural Officer workspace <span>Local preview · No live records</span></footer>
      </div>
    </main>
    {selected&&<CaseDetails row={selected} onClose={()=>setSelected(null)}/>}
  </div>
}

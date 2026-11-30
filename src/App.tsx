import {useEffect,useState} from 'react';import{Navigate,Route,Routes,Link,useNavigate,useParams}from'react-router-dom';import{Bot,LayoutDashboard,UploadCloud,Files,Users,MessageSquare,LogOut,Plus,Search,FileText,FileJson,CheckCircle2,Clock,AlertCircle,Trash2,Eye,Send,ShieldCheck,X,Menu,Sparkles}from'lucide-react';
import './global-error.css';
type Role='admin'|'team_lead'|'employee';type Status='review'|'processing'|'released'|'failed';type User={id:string;name:string;email:string;role:Role;team:string;active:boolean};type Doc={id:string;filename:string;category:string;status:Status;size:string;uploaded:string;extracted:any;markdown:string};
const demo=import.meta.env.DEV&&import.meta.env.VITE_DEMO_MODE!=='false';
const configuredApiBase=import.meta.env.VITE_API_BASE_URL;
function normalizeApiBase(value:string){const normalized=value.replace(/\/+$/,'');return /\/api$/i.test(normalized)?`${normalized}/v1`:normalized;}
const localApiBase=configuredApiBase&&/(localhost|127\.0\.0\.1|\[::1\])/i.test(configuredApiBase);
const base=import.meta.env.DEV?normalizeApiBase(configuredApiBase||'http://localhost:8000/api/v1'):configuredApiBase&&!localApiBase?normalizeApiBase(configuredApiBase):`${window.location.origin}/api/v1`;
const GLOBAL_ERROR_EVENT='workmind:global-error';
const AUTH_EXPIRED_EVENT='workmind:auth-expired';
class AuthExpiredError extends Error{constructor(){super('Your session expired. Please sign in again.');this.name='AuthExpiredError';}}
function errorMessage(error:unknown):string{if(error instanceof Error)return error.message||error.name;if(typeof error==='string')return error;if(error&&typeof error==='object'&&'message'in error&&typeof error.message==='string')return error.message;return String(error);}
function reportGlobalError(error:unknown){window.dispatchEvent(new CustomEvent(GLOBAL_ERROR_EVENT,{detail:errorMessage(error)}));}
let docs:Doc[]=[{id:'d1',filename:'Employee Handbook 2026.pdf',category:'HR',status:'review',size:'2.4 MB',uploaded:'2026-11-29',extracted:{title:'Employee Handbook 2026',effective_date:'2026-01-01',sections:[{heading:'Leave policy',text:'Annual leave entitlements vary by grade.'}],tables:[{name:'Leave days',rows:[['Grade A','24'],['Grade B','20']]}]},markdown:'# Employee Handbook 2026\n\n## Leave policy\nAnnual leave entitlements vary by grade.'},{id:'d2',filename:'IT Security Policy.docx',category:'IT',status:'released',size:'860 KB',uploaded:'2026-11-28',extracted:{title:'IT Security Policy',version:'3.1'},markdown:'# IT Security Policy'}];
let users:User[]=[{id:'u1',name:'Maya Thomas',email:'maya@demo.com',role:'team_lead',team:'People',active:true},{id:'u2',name:'Arun Nair',email:'arun@demo.com',role:'employee',team:'Technology',active:true},{id:'u3',name:'Admin User',email:'admin@demo.com',role:'admin',team:'',active:true}];
async function call<T>(path:string,init:RequestInit={}):Promise<T>{try{const token=localStorage.getItem('wm_token');const h=new Headers(init.headers);if(!(init.body instanceof FormData))h.set('Content-Type','application/json');if(token)h.set('Authorization',`Bearer ${token}`);const r=await fetch(base+path,{...init,headers:h});if(!r.ok){if(r.status===401&&token&&path!=='/auth/login'){localStorage.removeItem('wm_token');localStorage.removeItem('wm_user');window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));throw new AuthExpiredError();}throw Error(await r.text()||`HTTP ${r.status}`);}return r.status===204?undefined as T:r.json();}catch(error){if(!(error instanceof AuthExpiredError))reportGlobalError(error);throw error;}}
const api={
login:async(email:string,password:string)=>{if(demo){let role:Role=email.includes('admin')?'admin':email.includes('lead')?'team_lead':'employee';return{access_token:'demo',user:{id:'demo',name:role==='admin'?'Admin User':role==='team_lead'?'Team Lead':'Employee',email,role,team:'Demo',active:true} as User};}return call<{access_token:string;user:User}>('/auth/login',{method:'POST',body:JSON.stringify({email,password})});},
listDocs:async()=>demo?docs:call<Doc[]>('/documents'),
upload:async(file:File,category:string)=>{if(demo){const d:Doc={id:String(Date.now()),filename:file.name,category,status:'review',size:(file.size/1048576).toFixed(2)+' MB',uploaded:new Date().toISOString().slice(0,10),extracted:{filename:file.name,notice:'Demo JSON. Connect Docling API for actual extraction.'},markdown:'# '+file.name+'\n\nDemo extraction preview.'};docs=[d,...docs];return d;}const fd=new FormData();fd.append('file',file);fd.append('category',category);return call<Doc>('/documents/upload',{method:'POST',body:fd});},
save:async(id:string,extracted:any)=>{if(demo){docs=docs.map(d=>d.id===id?{...d,extracted}:d);return;}return call(`/documents/${id}`,{method:'PATCH',body:JSON.stringify({extracted})});},
release:async(id:string)=>{if(demo){docs=docs.map(d=>d.id===id?{...d,status:'released'}:d);return;}return call(`/documents/${id}/release`,{method:'POST'});},
remove:async(id:string)=>{if(demo){docs=docs.filter(d=>d.id!==id);return;}return call(`/documents/${id}`,{method:'DELETE'});},
listUsers:async()=>demo?users:call<User[]>('/admin/users'),
saveUser:async(u:Partial<User>)=>{if(demo){if(u.id)users=users.map(x=>x.id===u.id?{...x,...u} as User:x);else users=[{id:String(Date.now()),active:true,team:'',...u} as User,...users];return;}return call('/admin/users'+(u.id?`/${u.id}`:''),{method:u.id?'PATCH':'POST',body:JSON.stringify(u)});},
removeUser:async(id:string)=>{if(demo){users=users.filter(u=>u.id!==id);return;}return call(`/admin/users/${id}`,{method:'DELETE'});},
chat:async(message:string)=>demo?{answer:'Demo answer: connect this endpoint to your existing FastAPI retrieval + Ollama flow. Only released documents should be searched.',sources:['Employee Handbook 2026.pdf']}:call<{answer:string;sources:string[]}>('/chat/ask',{method:'POST',body:JSON.stringify({message})})
};
function App(){
  const [session,S]=useState<User|null>(null);
  const [globalError,G]=useState('');
  const [authNotice,A]=useState('');

  useEffect(()=>{
    const s=localStorage.getItem('wm_user');
    if(s&&localStorage.getItem('wm_token'))S(JSON.parse(s));
  },[]);

  useEffect(()=>{
    const onReportedError=(event:Event)=>{
      if(event instanceof CustomEvent)G(errorMessage(event.detail));
    };
    const onAuthExpired=()=>{S(null);G('');A('Your session expired. Please sign in again.');};
    const onRuntimeError=(event:ErrorEvent)=>G(event.message||errorMessage(event.error));
    const onUnhandledRejection=(event:PromiseRejectionEvent)=>{if(!(event.reason instanceof AuthExpiredError))G(errorMessage(event.reason));};
    window.addEventListener(GLOBAL_ERROR_EVENT,onReportedError);
    window.addEventListener(AUTH_EXPIRED_EVENT,onAuthExpired);
    window.addEventListener('error',onRuntimeError);
    window.addEventListener('unhandledrejection',onUnhandledRejection);
    return()=>{
      window.removeEventListener(GLOBAL_ERROR_EVENT,onReportedError);
      window.removeEventListener(AUTH_EXPIRED_EVENT,onAuthExpired);
      window.removeEventListener('error',onRuntimeError);
      window.removeEventListener('unhandledrejection',onUnhandledRejection);
    };
  },[]);

  const login=(u:User,t:string)=>{
    localStorage.setItem('wm_token',t);
    localStorage.setItem('wm_user',JSON.stringify(u));
    A('');
    S(u);
  };
  const logout=()=>{
    localStorage.removeItem('wm_token');
    localStorage.removeItem('wm_user');
    A('');
    S(null);
  };

  return <>
    {session?<Shell user={session} logout={logout}/>:<Login onLogin={login} notice={authNotice}/>}
    {globalError&&<div className="global-error-backdrop">
      <section className="global-error-dialog" role="alertdialog" aria-modal="true" aria-labelledby="global-error-title">
        <button className="global-error-dismiss" type="button" aria-label="Dismiss error" onClick={()=>G('')}>×</button>
        <div className="global-error-mark">!</div>
        <h2 id="global-error-title">An error occurred</h2>
        <p>Something went wrong while processing your request.</p>
        <pre>{globalError}</pre>
        <button className="primary wide" type="button" onClick={()=>G('')}>Close</button>
      </section>
    </div>}
  </>;
}
function Login({onLogin,notice}:{onLogin:(u:User,t:string)=>void;notice:string}){
  const[email,E]=useState(demo?'lead@demo.com':''),[pw,P]=useState(demo?'demo':''),[err,Er]=useState('');
  return <div className="login"><form className="loginbox" onSubmit={async e=>{e.preventDefault();try{const r=await api.login(email,pw);onLogin(r.user,r.access_token);}catch(x){Er(String(x));}}}>
    <div className="logo"><Bot/></div><small>WORKMIND AI</small><h1>Welcome back</h1><p>Sign in to your workplace knowledge workspace.</p>
    <label>Email<input type="email" value={email} onChange={e=>E(e.target.value)}/></label>
    <label>Password<input type="password" value={pw} onChange={e=>P(e.target.value)}/></label>
    {notice&&<p className="error">{notice}</p>}{err&&<p className="error">{err}</p>}<button className="primary wide">Sign in →</button>
    {demo&&<aside>Demo: lead@demo.com · employee@demo.com · admin@demo.com<br/>Any password works while demo mode is enabled.</aside>}
  </form></div>;
}
function Shell({user,logout}:{user:User;logout:()=>void}){const nav=useNavigate();const[docs,D]=useState<Doc[]>([]),[people,U]=useState<User[]>([]),[menu,M]=useState(false);const refresh=async()=>{if(user.role!=='employee')D(await api.listDocs());if(user.role==='admin')U(await api.listUsers());};useEffect(()=>{refresh();},[user.role]);const links=user.role==='team_lead'?[['/lead','Overview',LayoutDashboard],['/upload','Upload documents',UploadCloud],['/documents','Knowledge library',Files]] as const:user.role==='admin'?[['/admin','People & permissions',Users],['/documents','Knowledge library',Files]] as const:[['/chat','Ask WorkMind',MessageSquare]] as const;return <div className="shell"><aside className={menu?'sidebar open':'sidebar'}><div className="brand"><span className="logo"><Bot/></span><span><b>WorkMind</b><small>AI KNOWLEDGE HUB</small></span></div><small className="navtitle">WORKSPACE</small>{links.map(([to,label,Icon])=><button className="navitem" onClick={()=>{nav(to);M(false)}} key={to}><Icon size={18}/>{label}</button>)}<div className="sidefoot"><div className="avatar">{user.name[0]}</div><span><b>{user.name}</b><small>{user.role.replace('_',' ')}</small></span><button className="ghost" onClick={logout}><LogOut size={17}/></button></div><button className="mobileclose" onClick={()=>M(false)}><X/></button></aside><main><header><button className="mobilemenu" onClick={()=>M(true)}><Menu/></button><div><small>WORKSPACE / {user.role.toUpperCase().replace('_',' ')}</small><h2>{user.role==='team_lead'?'Knowledge operations':user.role==='admin'?'Administration':'AI assistant'}</h2></div><span className="rolepill">{user.role.replace('_',' ')}</span></header><div className="content"><Routes>
<Route path="/" element={<Navigate to={user.role==='admin'?'/admin':user.role==='team_lead'?'/lead':'/chat'}/>}/>
<Route path="/lead" element={user.role==='team_lead'?<LeadHome docs={docs} refresh={refresh}/>:<Navigate to="/"/>}/>
<Route path="/upload" element={user.role==='team_lead'?<Upload refresh={refresh}/>:<Navigate to="/"/>}/>
<Route path="/documents" element={user.role!=='employee'?<Library docs={docs} refresh={refresh}/>:<Navigate to="/"/>}/>
<Route path="/review/:id" element={user.role==='team_lead'?<Review docs={docs} refresh={refresh}/>:<Navigate to="/"/>}/>
<Route path="/admin" element={user.role==='admin'?<Admin people={people} refresh={refresh}/>:<Navigate to="/"/>}/>
<Route path="/chat" element={<Chat/>}/><Route path="*" element={<Navigate to="/"/>}/>
</Routes></div></main></div>}
function Heading({tag,title,sub,action}:{tag:string;title:string;sub:string;action?:React.ReactNode}){return <div className="heading"><div><small>{tag}</small><h1>{title}</h1><p>{sub}</p></div>{action}</div>}
function Pill({s}:{s:Status}){return <span className={'pill '+s}>{s==='review'?'Needs review':s}</span>}
function LeadHome({docs,refresh}:{docs:Doc[];refresh:()=>void}){const nav=useNavigate();return <><Heading tag="KNOWLEDGE OPERATIONS" title="Team Lead dashboard" sub="Upload, validate and publish trusted company knowledge." action={<button className="primary" onClick={()=>nav('/upload')}><Plus size={16}/> Upload documents</button>}/><div className="stats">{[['Total documents',docs.length,Files],['Released',docs.filter(d=>d.status==='released').length,CheckCircle2],['Awaiting review',docs.filter(d=>d.status==='review').length,Clock],['Failed',docs.filter(d=>d.status==='failed').length,AlertCircle]].map(([l,v,I]:any)=><div className="stat"><I/><b>{v}</b><span>{l}</span></div>)}</div><section className="panel"><div className="panelhead"><div><h3>Recent documents</h3><p>Review extracted content before publishing.</p></div><button className="link" onClick={()=>nav('/documents')}>View library →</button></div><DocTable docs={docs.slice(0,6)} refresh={refresh}/></section><div className="hint"><ShieldCheck/><span><b>Publishing workflow</b><br/>Upload → inspect extracted content and structured JSON → verify → release. Only released documents should be searchable by employees.</span></div></>}
function Upload({refresh}:{refresh:()=>void}){const[files,F]=useState<File[]>([]),[cat,C]=useState('HR'),[busy,B]=useState(false),[msg,M]=useState('');return <><Heading tag="DOCUMENT INGESTION" title="Upload documents" sub="Files remain private to reviewers until they are verified and released."/><section className="panel"><label className="drop"><UploadCloud size={34}/><b>Drop files here or browse</b><span>PDF · DOCX · XLSX · PPTX · HTML · TXT · Markdown · Images</span><input type="file" multiple accept=".pdf,.docx,.doc,.xlsx,.xls,.pptx,.ppt,.html,.htm,.txt,.md,.png,.jpg,.jpeg,.tif,.tiff" onChange={e=>F(Array.from(e.target.files||[]))}/></label><label className="field">Knowledge category<select value={cat} onChange={e=>C(e.target.value)}>{['HR','IT','Finance','Engineering','Operations','Legal','Sales','General'].map(x=><option>{x}</option>)}</select></label>{files.map(f=><p className="fileline"><FileText size={16}/>{f.name} <span>{(f.size/1048576).toFixed(2)} MB</span></p>)}{msg&&<p className="success">{msg}</p>}<button className="primary" disabled={!files.length||busy} onClick={async()=>{B(true);try{for(const f of files)await api.upload(f,cat);F([]);M('Upload complete. Documents are awaiting extraction review.');await refresh();}catch(e){M(String(e));}finally{B(false);}}}>{busy?'Uploading…':`Upload ${files.length||''} file(s)`}</button></section></>}
function DocTable({docs,refresh}:{docs:Doc[];refresh:()=>void}){const nav=useNavigate();return <div className="tablewrap"><table><thead><tr><th>Document</th><th>Category</th><th>Uploaded</th><th>Status</th><th>Actions</th></tr></thead><tbody>{docs.map(d=><tr key={d.id}><td><FileText size={17}/> <b>{d.filename}</b><small>{d.size}</small></td><td>{d.category}</td><td>{d.uploaded}</td><td><Pill s={d.status}/></td><td><button className="ghost" onClick={()=>nav(`/review/${d.id}`)}><Eye size={16}/></button><button className="ghost" onClick={async()=>{if(confirm('Delete document?')){await api.remove(d.id);refresh();}}}><Trash2 size={16}/></button></td></tr>)}</tbody></table>{!docs.length&&<p className="empty">No documents uploaded yet.</p>}</div>}
function Library({docs,refresh}:{docs:Doc[];refresh:()=>void}){const[q,Q]=useState('');return <><Heading tag="DOCUMENT GOVERNANCE" title="Knowledge library" sub="Search documents and open a review to inspect structured extraction."/><section className="panel"><div className="search"><Search size={17}/><input placeholder="Search documents…" value={q} onChange={e=>Q(e.target.value)}/></div><DocTable docs={docs.filter(d=>d.filename.toLowerCase().includes(q.toLowerCase())||d.category.toLowerCase().includes(q.toLowerCase()))} refresh={refresh}/></section></>}
function Review({docs,refresh}:{docs:Doc[];refresh:()=>void}){const{id}=useParams(),nav=useNavigate(),doc=docs.find(d=>d.id===id);const[tab,T]=useState('preview'),[json,J]=useState(''),[busy,B]=useState(false);useEffect(()=>{if(doc)J(JSON.stringify(doc.extracted,null,2));},[doc]);if(!doc)return <p>Document not found. <button onClick={()=>nav('/documents')}>Back</button></p>;const publish=async()=>{let data;try{data=JSON.parse(json);}catch{alert('Invalid JSON. Fix the syntax first.');T('json');return;}B(true);try{await api.save(doc.id,data);await api.release(doc.id);await refresh();nav('/documents');}catch(e){alert(String(e));}finally{B(false);}};return <><Heading tag="DOCUMENT VALIDATION" title={doc.filename} sub={`${doc.category} · ${doc.size} · ${doc.uploaded}`}/><div className="hint"><ShieldCheck/><span><b>Human verification required</b><br/>Check the extracted text, tables and JSON. Publishing makes this document available to employee AI search.</span></div><section className="panel"><div className="tabs"><button className={tab==='preview'?'chosen':''} onClick={()=>T('preview')}><FileText size={16}/> Content preview</button><button className={tab==='json'?'chosen':''} onClick={()=>T('json')}><FileJson size={16}/> Structured JSON</button></div>{tab==='preview'?<pre className="preview">{doc.markdown||'No extracted Markdown available yet.'}</pre>:<textarea className="json" spellCheck={false} value={json} onChange={e=>J(e.target.value)}/>}<div className="publishbar"><span>Current status: <Pill s={doc.status}/></span><button className="primary" disabled={busy||doc.status==='released'} onClick={publish}><CheckCircle2 size={17}/>{busy?'Publishing…':'Verify & release to employees'}</button></div></section></>}
function Chat(){const[m,M]=useState<{role:string;content:string;sources?:string[]}[]>([]),[q,Q]=useState(''),[busy,B]=useState(false);const send=async()=>{if(!q.trim()||busy)return;const text=q;M(v=>[...v,{role:'user',content:text}]);Q('');B(true);try{const r=await api.chat(text);M(v=>[...v,{role:'assistant',content:r.answer,sources:r.sources}]);}catch(e){M(v=>[...v,{role:'assistant',content:String(e)}]);}finally{B(false);}};return <div className="chat"><div className="chathead"><Bot/><div><b>WorkMind Assistant</b><small>Company knowledge · Ask a question</small></div><button className="link" onClick={()=>M([])}>New chat</button></div><div className="chatbody">{!m.length?<div className="chatwelcome"><div className="logo"><Sparkles/></div><h1>How can I help you today?</h1><p>Ask about company policies, processes and internal documents.</p>{['What is our annual leave policy?','Summarize the IT security guidelines','How do I submit an expense claim?'].map(s=><button className="suggestion" onClick={()=>Q(s)}>{s} ↗</button>)}</div>:m.map((x,i)=><div className={'bubble '+x.role} key={i}><p>{x.content}</p>{x.sources?.length&&<small>Sources: {x.sources.join(' · ')}</small>}</div>)}{busy&&<p className="muted">Searching company knowledge…</p>}</div><form className="composer" onSubmit={e=>{e.preventDefault();send();}}><input value={q} onChange={e=>Q(e.target.value)} placeholder="Ask anything about your workplace…"/><button className="primary" disabled={!q.trim()||busy}><Send size={17}/></button></form><small className="disclaimer">AI responses can be inaccurate. Check important information against the source documents.</small></div>}
function Admin({people,refresh}:{people:User[];refresh:()=>void}){const[show,S]=useState(false),[editing,E]=useState<User|null>(null),[name,N]=useState(''),[email,Mail]=useState(''),[role,R]=useState<Role>('employee'),[team,T]=useState('');const open=(u?:User)=>{E(u||null);N(u?.name||'');Mail(u?.email||'');R(u?.role||'employee');T(u?.team||'');S(true);};const save=async(e:any)=>{e.preventDefault();await api.saveUser({id:editing?.id,name,email,role,team,active:true});S(false);refresh();};return <><Heading tag="ACCESS GOVERNANCE" title="People & permissions" sub="Create accounts and assign administrator, team lead or employee access." action={<button className="primary" onClick={()=>open()}><Plus size={16}/> Add user</button>}/><div className="stats"><div className="stat"><Users/><b>{people.length}</b><span>Total users</span></div><div className="stat"><ShieldCheck/><b>{people.filter(u=>u.role==='team_lead').length}</b><span>Team leads</span></div><div className="stat"><MessageSquare/><b>{people.filter(u=>u.role==='employee').length}</b><span>Employees</span></div></div><section className="panel"><div className="panelhead"><h3>User directory</h3></div><div className="tablewrap"><table><thead><tr><th>Name</th><th>Email</th><th>Team</th><th>Role</th><th>Actions</th></tr></thead><tbody>{people.map(u=><tr key={u.id}><td><b>{u.name}</b></td><td>{u.email}</td><td>{u.team||'—'}</td><td><span className="rolepill">{u.role.replace('_',' ')}</span></td><td><button className="ghost" onClick={()=>open(u)}>Edit</button><button className="ghost" onClick={async()=>{if(confirm('Remove this user?')){await api.removeUser(u.id);refresh();}}}><Trash2 size={16}/></button></td></tr>)}</tbody></table></div></section>{show&&<div className="modalback"><form className="modal" onSubmit={save}><button type="button" className="close" onClick={()=>S(false)}>×</button><h3>{editing?'Edit user':'Add user'}</h3><label>Name<input required value={name} onChange={e=>N(e.target.value)}/></label><label>Email<input type="email" required value={email} onChange={e=>Mail(e.target.value)}/></label><label>Role<select value={role} onChange={e=>R(e.target.value as Role)}><option value="employee">Employee</option><option value="team_lead">Team Lead</option><option value="admin">Admin</option></select></label><label>Team<input value={team} onChange={e=>T(e.target.value)}/></label><button className="primary wide">Save user</button></form></div>}</>}
export default App;

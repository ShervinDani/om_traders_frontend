import { useEffect, useState } from 'react';
import { adminApi } from './api/adminApi';
import { getErrorMessage } from './api/client';
import './AdminApp.css';

const STATUSES = [
  'REQUESTED','CONFIRMED','TECHNICIAN_ASSIGNED','QUOTATION_PENDING',
  'QUOTATION_SENT','APPROVED','REJECTED','IN_PROGRESS','COMPLETED','CANCELLED','BILLED'
];

function unwrap(value) { return value?.data ?? value; }
function listData(value) {
  const v = unwrap(value);
  return Array.isArray(v) ? v : (v?.content || []);
}
function useFetch(loader, initial = [], deps = []) {
  const [state, setState] = useState({ data: initial, loading: true, error: '' });
  useEffect(() => {
    let live = true;
    setState(s => ({ ...s, loading: true, error: '' }));
    Promise.resolve().then(loader)
      .then(v => live && setState({ data: unwrap(v), loading: false, error: '' }))
      .catch(e => live && setState({ data: initial, loading: false, error: getErrorMessage(e) }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
function useAction() {
  const [state, setState] = useState({ loading:false, error:'', success:'' });
  const run = async (fn, success='Saved successfully.') => {
    setState({ loading:true, error:'', success:'' });
    try { const result = await fn(); setState({loading:false,error:'',success}); return result; }
    catch(e) { setState({loading:false,error:getErrorMessage(e),success:''}); return null; }
  };
  return { state, run };
}
function Loading(){ return <div className="admin-empty"><span className="spinner"/>Loading...</div>; }
function Feedback({action}){ return <>{action.state.loading&&<div className="notice loading-notice">Working...</div>}{action.state.error&&<div className="notice error-notice">{action.state.error}</div>}{action.state.success&&<div className="notice success-notice">{action.state.success}</div>}</>; }
function PageHeader({eyebrow,title,description,action}){ return <div className="admin-page-header"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action}</div>; }
function Info({label,value}){ return <div className="info-item"><span>{label}</span><strong>{value ?? '—'}</strong></div>; }
function Status({value}){ return <span className="status-pill">{value || '—'}</span>; }

function AdminShell({path,onNavigate,children}) {
  const links=[
    ['/admin/dashboard','Overview'],['/admin/requests','Requests'],['/admin/services','Services'],
    ['/admin/technicians','Technicians'],['/admin/quotations','Quotations'],['/admin/invoices','Invoices'],
    ['/admin/projects','Projects'],['/admin/reviews','Reviews'],['/admin/settings','Business settings']
  ];
  const logout=()=>{localStorage.removeItem('om_admin_user');onNavigate({preventDefault(){}},'/admin/login');};
  return <div className="admin-shell admin-app">
    <aside className="admin-sidebar">
      <a href="/admin/dashboard" className="admin-brand" onClick={e=>onNavigate(e,'/admin/dashboard')}><span className="brand-mark">OM</span><span>OM <b>TRADERS</b><small>Admin workspace</small></span></a>
      <nav>{links.map(([href,label])=><a key={href} className={path===href||(href==='/admin/requests'&&path.startsWith('/admin/requests/'))?'selected':''} href={href} onClick={e=>onNavigate(e,href)}>{label}</a>)}</nav>
      <a className="view-site" href="/" onClick={e=>onNavigate(e,'/')}>View website ↗</a>
      <button className="sign-out" onClick={logout}>Sign out</button>
    </aside>
    <section className="admin-content">{children}</section>
  </div>;
}

function Dashboard({onNavigate}){
  const state=useFetch(adminApi.getDashboard,{});
  const recent=useFetch(()=>adminApi.getRequests({page:0,size:5}),{content:[]});
  const stats=state.data||{};
  return <><PageHeader eyebrow="Overview" title="Good morning, team." description="A live view of work moving through OM Traders." action={<button className="primary-action" onClick={()=>onNavigate({preventDefault(){}},'/admin/requests')}>Manage requests ↗</button>}/>
    {state.loading?<Loading/>:state.error?<div className="notice error-notice">{state.error}</div>:<>
      <div className="stat-grid admin-stats">
        <Stat label="Total requests" value={stats.totalRequests}/><Stat label="Pending" value={stats.pendingRequests} accent/>
        <Stat label="In progress" value={stats.inProgressRequests}/><Stat label="Completed" value={stats.completedRequests}/>
        <Stat label="Individual" value={stats.individualRequests}/><Stat label="Corporate" value={stats.corporateRequests}/>
      </div>
      <section className="admin-panel recent-panel"><div className="panel-heading"><div><p className="eyebrow">Latest activity</p><h2>Recent requests</h2></div><button className="text-action" onClick={()=>onNavigate({preventDefault(){}},'/admin/requests')}>View all ↗</button></div>
      {recent.loading?<Loading/>:<RequestTable data={listData(recent.data)} onSelect={r=>onNavigate({preventDefault(){}},`/admin/requests/${r.requestNumber}`)}/>}</section>
    </>}
  </>;
}
function Stat({label,value,accent}){return <div className={`stat ${accent?'accent':''}`}><span>{label}</span><strong>{value??0}</strong><small>current records</small></div>;}

function RequestTable({data,onSelect}){
  if(!data.length)return <div className="admin-empty">No requests found.</div>;
  return <div className="table-wrap"><table><thead><tr><th>Request</th><th>Customer</th><th>Service</th><th>Date</th><th>Status</th></tr></thead>
    <tbody>{data.map(r=><tr key={r.requestNumber} onClick={()=>onSelect?.(r)} style={{cursor:onSelect?'pointer':'default'}}>
      <td><strong>{r.requestNumber}</strong></td><td>{r.customerName}<small>{r.customerType}</small></td>
      <td>{r.serviceName||'—'}</td><td>{r.preferredDate||'—'}</td><td><Status value={r.status}/></td>
    </tr>)}</tbody></table></div>;
}

function RequestsPage({onNavigate}){
  const [filters,setFilters]=useState({search:'',status:'',customerType:'',fromDate:'',toDate:'',page:0,size:20});
  const [submitted,setSubmitted]=useState(filters);
  const state=useFetch(()=>adminApi.getRequests(submitted),{content:[]},[JSON.stringify(submitted)]);
  const update=e=>setFilters({...filters,[e.target.name]:e.target.value});
  const page=state.data?.page??0,totalPages=state.data?.totalPages??0;
  return <><PageHeader eyebrow="Operations" title="Service requests" description="Search the queue and open a request to work it through."/>
    <form className="filter-bar" onSubmit={e=>{e.preventDefault();setSubmitted({...filters,page:0});}}>
      <input name="search" value={filters.search} onChange={update} placeholder="Search request or customer"/>
      <select name="status" value={filters.status} onChange={update}><option value="">All statuses</option>{STATUSES.map(s=><option key={s}>{s}</option>)}</select>
      <select name="customerType" value={filters.customerType} onChange={update}><option value="">All customer types</option><option>INDIVIDUAL</option><option>CORPORATE</option></select>
      <input name="fromDate" type="date" value={filters.fromDate} onChange={update}/><input name="toDate" type="date" value={filters.toDate} onChange={update}/>
      <button className="primary-action">Apply filters</button>
    </form>
    {state.error&&<div className="notice error-notice">{state.error}</div>}
    {state.loading?<Loading/>:<section className="admin-panel"><RequestTable data={listData(state.data)} onSelect={r=>onNavigate({preventDefault(){}},`/admin/requests/${r.requestNumber}`)}/>
      {totalPages>1&&<div className="modal-actions"><button className="secondary-action" disabled={page<=0} onClick={()=>setSubmitted({...filters,page:page-1})}>Previous</button><span>Page {page+1} of {totalPages}</span><button className="secondary-action" disabled={page>=totalPages-1} onClick={()=>setSubmitted({...filters,page:page+1})}>Next</button></div>}
    </section>}
  </>;
}

function RequestDetail({requestNumber,onNavigate}){
  const state=useFetch(()=>adminApi.getRequest(requestNumber),{});
  const techs=useFetch(adminApi.getTechnicians,[]);
  const settings=useFetch(adminApi.getSettings,{});
  const action=useAction();
  const [request,setRequest]=useState(null);
  const [selected,setSelected]=useState([]);
  const [status,setStatus]=useState('');
  useEffect(()=>{if(state.data&&state.data.requestNumber){setRequest(state.data);setStatus(state.data.status||'');setSelected((state.data.technicians||[]).map(t=>String(t.id)));}},[state.data]);
  useEffect(()=>{if(settings.data&&settings.data.defaultTaxPercentage!=null){setTax(String(settings.data.defaultTaxPercentage));setTaxInclusive(!!settings.data.taxInclusive);setShowGstSplit(settings.data.showGstSplit!==false);}},[settings.data]);
  const [docType,setDocType]=useState('quotation');
  const [items,setItems]=useState([{description:'Electrical service',quantity:'1',unit:'JOB',unitPrice:'0'}]);
  const [tax,setTax]=useState('18'); const [discount,setDiscount]=useState('0'); const [taxInclusive,setTaxInclusive]=useState(false); const [showGstSplit,setShowGstSplit]=useState(true); const [validUntil,setValidUntil]=useState(''); const [notes,setNotes]=useState('');
  if(state.loading)return <Loading/>; if(state.error)return <div className="notice error-notice">{state.error}</div>;
  const r=request||state.data||{};
  const updateStatus=async()=>{const x=await action.run(()=>adminApi.updateRequestStatus(requestNumber,status),'Request status updated.');if(x)setRequest(unwrap(x));};
  const assign=async()=>{const x=await action.run(()=>adminApi.assignTechnicians(requestNumber,selected.map(Number)),'Technicians assigned.');if(x)setRequest(unwrap(x));};
  const addItem=()=>setItems([...items,{description:'',quantity:'1',unit:'JOB',unitPrice:'0'}]);
  const changeItem=(i,key,value)=>setItems(items.map((x,n)=>n===i?{...x,[key]:value}:x));
  const createDoc=async()=>{const payload={taxPercentage:Number(tax),discountAmount:Number(discount),taxInclusive,showGstSplit,items:items.map(i=>({description:i.description,quantity:Number(i.quantity),unit:i.unit,unitPrice:Number(i.unitPrice)})),...(docType==='quotation'?{validUntil:validUntil||null,notes}:{})};
    const x=await action.run(()=>docType==='quotation'?adminApi.createQuotation(requestNumber,payload):adminApi.createInvoice(requestNumber,payload),`${docType==='quotation'?'Quotation':'Invoice'} created.`);
    if(x){const d=unwrap(x);onNavigate({preventDefault(){}},docType==='quotation'?`/admin/quotations/${d.quotationNumber}`:`/admin/invoices/${d.invoiceNumber}`);}
  };
  return <><PageHeader eyebrow="Service request" title={requestNumber} description="Manage the request from intake through completion." action={<button className="text-action" onClick={()=>onNavigate({preventDefault(){}},'/admin/requests')}>← All requests</button>}/>
    <Feedback action={action}/><div className="detail-layout"><main><section className="admin-panel"><div className="panel-heading"><div><p className="eyebrow">Customer</p><h2>{r.customerName}</h2></div><Status value={r.status}/></div><div className="info-grid">
      <Info label="Email" value={r.customerEmail}/><Info label="Phone" value={r.customerPhone}/><Info label="Company" value={r.companyName||'—'}/><Info label="Customer type" value={r.customerType}/>
      <Info label="Service" value={r.serviceName}/><Info label="Category" value={r.serviceCategory}/><Info label="Location" value={r.location}/><Info label="Preferred" value={`${r.preferredDate||''} ${r.preferredTime||''}`}/>
      <Info label="Manpower" value={r.manpowerRequired||'—'}/><div className="info-wide"><span>Description</span><p>{r.description||'—'}</p></div>
    </div></section>
    <section className="admin-panel"><p className="eyebrow">Documents</p><h2>Create {docType}</h2>
      <div className="form-grid"><label className="admin-field">Document<select value={docType} onChange={e=>setDocType(e.target.value)}><option value="quotation">Quotation</option><option value="invoice">Invoice</option></select></label><label className="admin-field">GST %<input type="number" min="0" step="0.01" value={tax} onChange={e=>setTax(e.target.value)}/></label><label className="admin-field">GSTIN<input value={settings.data?.gstNumber||''} readOnly placeholder="Set in Business settings"/></label><label className="admin-field">Discount<input type="number" min="0" step="0.01" value={discount} onChange={e=>setDiscount(e.target.value)}/></label>{docType==='quotation'?<label className="admin-field">Valid until<input type="date" value={validUntil} onChange={e=>setValidUntil(e.target.value)}/></label>:<label className="admin-field">Invoice date<input type="text" value={new Date().toLocaleDateString('en-IN')} readOnly/></label>}<label className="admin-field check-field"><input type="checkbox" checked={taxInclusive} onChange={e=>setTaxInclusive(e.target.checked)}/> Prices include GST</label><label className="admin-field check-field"><input type="checkbox" checked={showGstSplit} onChange={e=>setShowGstSplit(e.target.checked)}/> Show CGST / SGST</label>{docType==='quotation'&&<label className="admin-field wide">Notes<textarea rows="3" value={notes} onChange={e=>setNotes(e.target.value)}/></label>}</div><p className="form-help">GSTIN is managed in <strong>Business settings</strong> and is automatically printed on the quotation/invoice PDF.</p>
      <div className="document-items">{items.map((item,i)=><div key={i} className="document-edit-row"><input placeholder="Description" value={item.description} onChange={e=>changeItem(i,'description',e.target.value)}/><input type="number" min="0.01" placeholder="Qty" value={item.quantity} onChange={e=>changeItem(i,'quantity',e.target.value)}/><input placeholder="Unit" value={item.unit} onChange={e=>changeItem(i,'unit',e.target.value)}/><input type="number" min="0" placeholder="Unit price" value={item.unitPrice} onChange={e=>changeItem(i,'unitPrice',e.target.value)}/></div>)}</div>
      <div className="modal-actions"><button className="secondary-action" onClick={addItem}>+ Add item</button><button className="primary-action" onClick={createDoc} disabled={action.state.loading}>Create {docType}</button></div>
    </section></main>
    <aside className="detail-actions"><section className="admin-panel"><p className="eyebrow">Workflow</p><h2>Update status</h2><select value={status} onChange={e=>setStatus(e.target.value)}>{STATUSES.map(s=><option key={s}>{s}</option>)}</select><button className="primary-action full-action" onClick={updateStatus} disabled={!status||status===r.status}>Save status</button></section>
      <section className="admin-panel"><p className="eyebrow">Assignment</p><h2>Technicians</h2>{listData(techs.data).map(t=><label key={t.id} className="tech-check"><input type="checkbox" checked={selected.includes(String(t.id))} onChange={e=>setSelected(e.target.checked?[...selected,String(t.id)]:selected.filter(x=>x!==String(t.id)))} disabled={!t.active}/>{t.name}{!t.active&&' (inactive)'}</label>)}<button className="primary-action full-action" onClick={assign} disabled={action.state.loading||!selected.length}>Assign technicians</button></section>
    </aside></div></>;
}

const resources={
 services:{title:'Services',eyebrow:'Catalog',description:'Manage services customers can request.',load:adminApi.getServices,create:adminApi.createService,update:adminApi.updateService,toggle:adminApi.updateServiceStatus,
 fields:[['name','Name','text'],['category','Category','select'],['description','Description','textarea'],['imageUrl','Image URL','text']],columns:['name','category','description']},
 technicians:{title:'Technicians',eyebrow:'People',description:'Manage technicians available for assignment.',load:adminApi.getTechnicians,create:adminApi.createTechnician,update:adminApi.updateTechnician,toggle:adminApi.updateTechnicianStatus,
 fields:[['name','Name','text'],['phone','Phone','text'],['email','Email','email'],['skills','Skills','textarea']],columns:['name','phone','email','skills']},
 projects:{title:'Projects',eyebrow:'Portfolio',description:'Publish completed work to the website.',load:adminApi.getProjects,create:adminApi.createProject,update:adminApi.updateProject,remove:adminApi.deleteProject,
 fields:[['title','Title','text'],['category','Category','select'],['description','Description','textarea'],['location','Location','text'],['imageUrl','Image URL','text'],['completedDate','Completed date','date'],['active','Active','checkbox']],columns:['title','category','location','completedDate']},
 reviews:{title:'Reviews',eyebrow:'Trust',description:'Moderate customer feedback before publication.',load:adminApi.getReviews,create:adminApi.createReview,update:adminApi.updateReview,reviewStatus:adminApi.updateReviewStatus,
 fields:[['customerName','Customer name','text'],['companyName','Company name','text'],['rating','Rating','number'],['review','Review','textarea']],columns:['customerName','companyName','rating','status']}
};
function ResourcePage({type}){
 const c=resources[type], [reload,setReload]=useState(0), state=useFetch(c.load,[],[reload]), action=useAction(); const [edit,setEdit]=useState(null); const items=listData(state.data);
 const save=async(form)=>{const payload={...form};if('rating'in payload)payload.rating=Number(payload.rating);if('active'in payload)payload.active=Boolean(payload.active);const x=await action.run(()=>edit?.id?c.update(edit.id,payload):c.create(payload),`${c.title.slice(0,-1)} saved.`);if(x){setEdit(null);setReload(v=>v+1);}};
 const toggle=async item=>{const x=await action.run(()=>c.toggle(item.id,!item.active),'Status updated.');if(x)setReload(v=>v+1);};
 const remove=async item=>{if(window.confirm(`Delete ${item.name||item.title}?`)){const x=await action.run(()=>c.remove(item.id),'Deleted successfully.');if(x)setReload(v=>v+1);}};
 return <><PageHeader eyebrow={c.eyebrow} title={c.title} description={c.description} action={<button className="primary-action" onClick={()=>setEdit({})}>Add {c.title.slice(0,-1)} +</button>}/><Feedback action={action}/>{state.loading?<Loading/>:<section className="admin-panel"><div className="table-wrap"><table><thead><tr>{c.columns.map(x=><th key={x}>{x}</th>)}<th>Actions</th></tr></thead><tbody>{items.map(item=><tr key={item.id}>{c.columns.map(col=><td key={col}>{col==='status'?<Status value={item[col]}/>:String(item[col]??'—')}</td>)}<td><button className="text-action" onClick={()=>setEdit(item)}>Edit</button>{c.toggle&&<button className="text-action" onClick={()=>toggle(item)}>{item.active?'Disable':'Enable'}</button>}{c.reviewStatus&&<><button className="text-action" onClick={async()=>{const x=await action.run(()=>c.reviewStatus(item.id,'APPROVED'),'Review approved.');if(x)setReload(v=>v+1);}}>Approve</button><button className="text-action" onClick={async()=>{const x=await action.run(()=>c.reviewStatus(item.id,'REJECTED'),'Review rejected.');if(x)setReload(v=>v+1);}}>Reject</button></>}{c.remove&&<button className="danger-action" onClick={()=>remove(item)}>Delete</button>}</td></tr>)}</tbody></table></div>{!items.length&&<div className="admin-empty">No {c.title.toLowerCase()} found.</div>}</section>}{edit&&<ResourceModal config={c} item={edit.id?edit:null} onClose={()=>setEdit(null)} onSave={save}/>}</>;
}
function ResourceModal({config,item,onClose,onSave}){
 const initial={};config.fields.forEach(([n])=>initial[n]=item?.[n]??(n==='active'?true:n==='rating'?5:''));
 const [form,setForm]=useState(initial); const update=(n,v)=>setForm({...form,[n]:v});
 return <div className="modal-backdrop"><div className="modal" role="dialog"><div className="modal-header"><h2>{item?'Edit':'Add'} {config.title.slice(0,-1)}</h2><button className="icon-button" onClick={onClose}>×</button></div><form className="admin-form" onSubmit={e=>{e.preventDefault();onSave(form)}}><div className="admin-form-grid">{config.fields.map(([n,label,type])=><label className="admin-field" key={n}>{label}{type==='textarea'?<textarea rows="4" value={form[n]} onChange={e=>update(n,e.target.value)}/>:type==='select'?<select value={form[n]} onChange={e=>update(n,e.target.value)}><option value="">Select</option>{['RESIDENTIAL','COMMERCIAL','INDUSTRIAL'].map(o=><option key={o}>{o}</option>)}</select>:type==='checkbox'?<input type="checkbox" checked={!!form[n]} onChange={e=>update(n,e.target.checked)}/>:<input type={type} value={form[n]} min={type==='number'?1:undefined} max={n==='rating'?5:undefined} onChange={e=>update(n,e.target.value)}/>}</label>)}</div><div className="modal-actions"><button type="button" className="secondary-action" onClick={onClose}>Cancel</button><button className="primary-action">Save</button></div></form></div></div>;
}

function DocumentList({type,onNavigate}){
 const isQ=type==='quotation'; const state=useFetch(isQ?adminApi.getQuotations:adminApi.getInvoices,[]);
 const items=listData(state.data);
 return <><PageHeader eyebrow={isQ?'Sales':'Billing'} title={isQ?'Quotations':'Invoices'} description={`All ${isQ?'quotations':'invoices'} created in the system.`}/>{state.loading?<Loading/>:<section className="admin-panel"><div className="table-wrap"><table><thead><tr><th>Number</th><th>Request</th><th>Total</th><th>Status</th><th>Action</th></tr></thead><tbody>{items.map(d=><tr key={isQ?d.quotationNumber:d.invoiceNumber}><td>{isQ?d.quotationNumber:d.invoiceNumber}</td><td>{d.requestNumber}</td><td>{d.totalAmount}</td><td><Status value={d.status}/></td><td><button className="text-action" onClick={()=>onNavigate({preventDefault(){}},isQ?`/admin/quotations/${d.quotationNumber}`:`/admin/invoices/${d.invoiceNumber}`)}>Open</button></td></tr>)}</tbody></table></div>{!items.length&&<div className="admin-empty">No documents found.</div>}</section>}</>;
}

function QuotationPage({number,onNavigate}){
 const state=useFetch(()=>adminApi.getQuotation(number),{}); const action=useAction(); if(state.loading)return <Loading/>;if(state.error)return <div className="notice error-notice">{state.error}</div>;
 const q=state.data; const send=()=>action.run(()=>adminApi.sendQuotation(number),'Quotation sent.'); const accept=()=>action.run(()=>adminApi.acceptQuotation(number),'Quotation accepted.'); const reject=()=>action.run(()=>adminApi.rejectQuotation(number),'Quotation rejected.');
 return <><PageHeader eyebrow="Sales" title={q.quotationNumber} description={`Quotation for ${q.requestNumber}`} action={<button className="text-action" onClick={()=>onNavigate({preventDefault(){}},'/admin/quotations')}>← Quotations</button>}/><Feedback action={action}/><section className="admin-panel document-panel"><div className="document-head"><div><p className="eyebrow">Quotation</p><h2>{q.quotationNumber}</h2></div><Status value={q.status}/></div><div className="document-totals"><Info label="Subtotal" value={q.subtotal}/><Info label="Taxable" value={q.taxableAmount}/><Info label="GST" value={q.taxAmount}/><Info label="CGST" value={q.showGstSplit ? q.cgstAmount : "—"}/><Info label="SGST" value={q.showGstSplit ? q.sgstAmount : "—"}/><Info label="Discount" value={q.discountAmount}/><Info label="Total" value={q.totalAmount}/></div><div className="document-meta"><span>GST {q.taxPercentage}%</span><span>{q.taxInclusive ? "Prices inclusive of GST" : "Prices exclusive of GST"}</span></div><div className="document-items">{(q.items||[]).map(i=><div key={i.id}><span>{i.description} · {i.quantity} {i.unit} × {i.unitPrice}</span><strong>{i.amount}</strong></div>)}</div><div className="modal-actions">{q.status==='DRAFT'&&<button className="primary-action" onClick={send}>Send quotation</button>}{q.status==='SENT'&&<><button className="secondary-action" onClick={reject}>Reject</button><button className="primary-action" onClick={accept}>Accept</button></>}</div></section></>;
}
function InvoicePage({number,onNavigate}){const state=useFetch(()=>adminApi.getInvoice(number),{});const action=useAction();if(state.loading)return <Loading/>;if(state.error)return <div className="notice error-notice">{state.error}</div>;const i=state.data;return <><PageHeader eyebrow="Billing" title={i.invoiceNumber} description={`Invoice for ${i.requestNumber}`} action={<button className="text-action" onClick={()=>onNavigate({preventDefault(){}},'/admin/invoices')}>← Invoices</button>}/><Feedback action={action}/><section className="admin-panel document-panel"><div className="document-head"><div><p className="eyebrow">Invoice</p><h2>{i.invoiceNumber}</h2></div><Status value={i.status}/></div><div className="document-totals"><Info label="Subtotal" value={i.subtotal}/><Info label="Taxable" value={i.taxableAmount}/><Info label="GST" value={i.taxAmount}/><Info label="CGST" value={i.showGstSplit ? i.cgstAmount : "—"}/><Info label="SGST" value={i.showGstSplit ? i.sgstAmount : "—"}/><Info label="Discount" value={i.discountAmount}/><Info label="Total" value={i.totalAmount}/></div><div className="document-meta"><span>GST {i.taxPercentage}%</span><span>{i.taxInclusive ? "Prices inclusive of GST" : "Prices exclusive of GST"}</span></div><div className="document-items">{(i.items||[]).map(x=><div key={x.id}><span>{x.description} · {x.quantity} {x.unit} × {x.unitPrice}</span><strong>{x.amount}</strong></div>)}</div>{i.status==='DRAFT'&&<button className="primary-action" onClick={()=>action.run(()=>adminApi.sendInvoice(number),'Invoice sent.')}>Send invoice</button>}</section></>;}


function SettingsPage(){
 const state=useFetch(adminApi.getSettings,{}); const action=useAction(); const [form,setForm]=useState(null);
 useEffect(()=>{if(state.data&&state.data.legalName){setForm(state.data);}},[state.data]);
 if(state.loading&&!form)return <Loading/>; if(state.error&&!form)return <div className="notice error-notice">{state.error}</div>;
 const update=(name,value)=>setForm({...form,[name]:value});
 const save=async(e)=>{e.preventDefault();const payload={...form,defaultTaxPercentage:Number(form.defaultTaxPercentage),taxInclusive:Boolean(form.taxInclusive),showGstSplit:Boolean(form.showGstSplit)};await action.run(()=>adminApi.updateSettings(payload),'Business settings saved.');};
 if(!form)return null;
 return <><PageHeader eyebrow="Configuration" title="Business settings" description="These details are used on quotations, invoices and customer emails."/><Feedback action={action}/><form className="admin-panel admin-form" onSubmit={save}><div className="admin-form-grid">
  <label className="admin-field">Business name<input value={form.legalName||''} onChange={e=>update('legalName',e.target.value)} required/></label>
  <label className="admin-field">GSTIN<input value={form.gstNumber||''} onChange={e=>update('gstNumber',e.target.value)}/></label>
  <label className="admin-field">Address<textarea rows="3" value={form.address||''} onChange={e=>update('address',e.target.value)}/></label>
  <label className="admin-field">City<input value={form.city||''} onChange={e=>update('city',e.target.value)}/></label>
  <label className="admin-field">State<input value={form.state||''} onChange={e=>update('state',e.target.value)}/></label>
  <label className="admin-field">Pincode<input value={form.pincode||''} onChange={e=>update('pincode',e.target.value)}/></label>
  <label className="admin-field">Phone 1<input value={form.phone1||''} onChange={e=>update('phone1',e.target.value)}/></label>
  <label className="admin-field">Phone 2<input value={form.phone2||''} onChange={e=>update('phone2',e.target.value)}/></label>
  <label className="admin-field">Email<input type="email" value={form.email||''} onChange={e=>update('email',e.target.value)}/></label>
  <label className="admin-field">Logo URL<input value={form.logoUrl||''} onChange={e=>update('logoUrl',e.target.value)} placeholder="https://..."/></label>
  <label className="admin-field">Default GST %<input type="number" min="0" step="0.01" value={form.defaultTaxPercentage ?? 18} onChange={e=>update('defaultTaxPercentage',e.target.value)}/></label>
  <label className="admin-field check-field"><input type="checkbox" checked={!!form.taxInclusive} onChange={e=>update('taxInclusive',e.target.checked)}/> Prices include GST</label>
  <label className="admin-field check-field"><input type="checkbox" checked={!!form.showGstSplit} onChange={e=>update('showGstSplit',e.target.checked)}/> Show CGST / SGST split</label>
  <label className="admin-field">Quotation note<textarea rows="4" value={form.quotationNote||''} onChange={e=>update('quotationNote',e.target.value)}/></label>
  <label className="admin-field">Invoice note<textarea rows="4" value={form.invoiceNote||''} onChange={e=>update('invoiceNote',e.target.value)}/></label>
  <label className="admin-field">Signature name<input value={form.signatureName||''} onChange={e=>update('signatureName',e.target.value)}/></label>
  <label className="admin-field">Signature title<input value={form.signatureTitle||''} onChange={e=>update('signatureTitle',e.target.value)}/></label>
 </div><div className="settings-preview"><p className="eyebrow">Document header preview</p><h2>{form.legalName}</h2><p>{form.address}, {form.city} - {form.pincode}, {form.state}</p><p>MOBILE : {form.phone1} {form.phone2 ? ` ${form.phone2}` : ''}</p><p>E-MAIL: {form.email} {form.gstNumber ? ` · GST NO: ${form.gstNumber}` : ''}</p></div><div className="modal-actions"><button className="primary-action">Save business settings</button></div></form></>;
}

export default function AdminApp({path,onNavigate}){
 const rm=path.match(/^\/admin\/requests\/(.+)$/), qm=path.match(/^\/admin\/quotations\/(.+)$/), im=path.match(/^\/admin\/invoices\/(.+)$/);
 let page;
 if(rm)page=<RequestDetail requestNumber={decodeURIComponent(rm[1])} onNavigate={onNavigate}/>;
 else if(qm)page=<QuotationPage number={decodeURIComponent(qm[1])} onNavigate={onNavigate}/>;
 else if(im)page=<InvoicePage number={decodeURIComponent(im[1])} onNavigate={onNavigate}/>;
 else if(path==='/admin/dashboard')page=<Dashboard onNavigate={onNavigate}/>;
 else if(path==='/admin/requests')page=<RequestsPage onNavigate={onNavigate}/>;
 else if(path==='/admin/services')page=<ResourcePage type="services"/>;
 else if(path==='/admin/technicians')page=<ResourcePage type="technicians"/>;
 else if(path==='/admin/projects')page=<ResourcePage type="projects"/>;
 else if(path==='/admin/reviews')page=<ResourcePage type="reviews"/>;
 else if(path==='/admin/quotations')page=<DocumentList type="quotation" onNavigate={onNavigate}/>;
 else if(path==='/admin/invoices')page=<DocumentList type="invoice" onNavigate={onNavigate}/>;
 else if(path==='/admin/settings')page=<SettingsPage/>;
 else page=<Dashboard onNavigate={onNavigate}/>;
 return <AdminShell path={path} onNavigate={onNavigate}>{page}</AdminShell>;
}

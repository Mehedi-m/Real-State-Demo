(function(){
 const defaultRoles=[
  {name:'Admin',modules:['hrms','crm','legal','procurement','accounting','projects','inventory','sales','analytics','notifications','documents','esign','admin']},
  {name:'HR',modules:['hrms','analytics','notifications','documents']},
  {name:'Sales',modules:['crm','sales','analytics','notifications','documents','esign']},
  {name:'Procurement',modules:['procurement','inventory','projects','notifications','documents']},
  {name:'Accounts',modules:['accounting','procurement','analytics','notifications','documents']},
  {name:'Legal',modules:['legal','projects','notifications','documents','esign']},
  {name:'Architect',modules:['projects','inventory','notifications','documents','esign']},
  {name:'Project Manager',modules:['projects','inventory','procurement','accounting','analytics','notifications','documents','esign']},
  {name:'Management',modules:['crm','legal','procurement','accounting','projects','inventory','sales','analytics','notifications','documents','esign']}
 ];
 const ROLE_KEY='estateERP_roles';
 const USER_KEY='estateERP_users';
 const SESSION_KEY='estateERP_session';
 const NOTIFICATION_KEY='estateERP_notifications';
 const PREFERENCE_KEY='estateERP_notificationPrefs';
 const safeRead=(key,fallback)=>{try{const value=JSON.parse(localStorage.getItem(key));return value===null?fallback:value}catch(error){return fallback}};
 const roles=()=>{
  const saved=safeRead(ROLE_KEY,null);
  if(Array.isArray(saved)&&saved.length)return saved;
  localStorage.setItem(ROLE_KEY,JSON.stringify(defaultRoles));
  return defaultRoles;
 };
 roles();
 const getCurrentUser=()=>safeRead(SESSION_KEY,null)||{id:'DEMO-ADMIN',name:'Mehedi Hasan',email:'admin@estate.demo',role:'Admin'};
 const getRole=name=>roles().find(role=>role.name===name);
 const hasModule=(module,roleName=getCurrentUser().role)=>{
  const role=getRole(roleName);
  return !!role&&Array.isArray(role.modules)&&role.modules.includes(module);
 };
 const readNotifications=()=>safeRead(NOTIFICATION_KEY,[]);
 const writeNotifications=items=>localStorage.setItem(NOTIFICATION_KEY,JSON.stringify(items));
 const addNotification=(title,message,options={})=>{
  const current=getCurrentUser();
  const items=readNotifications();
  const item={
   id:'NTF-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),
   title:String(title||'Update'),
   message:String(message||''),
   href:options.href||'notifications.html',
   category:options.category||'General',
   targetRoles:options.targetRoles||[],
   createdAt:new Date().toISOString(),
   readBy:[]
  };
  items.unshift(item);
  writeNotifications(items.slice(0,250));
  if(options.toast!==false&&document.body){
   const toast=document.createElement('div');
   toast.className='app-notification-toast';
   toast.innerHTML=`<strong>${escapeText(item.title)}</strong><span>${escapeText(item.message)}</span>`;
   document.body.appendChild(toast);
   window.setTimeout(()=>toast.remove(),4200);
  }
  document.dispatchEvent(new CustomEvent('estateerp:notifications'));
  return item;
 };
 const visibleNotifications=(roleName=getCurrentUser().role)=>readNotifications().filter(item=>!item.targetRoles?.length||item.targetRoles.includes(roleName));
 const unreadCount=(roleName=getCurrentUser().role)=>visibleNotifications(roleName).filter(item=>!(item.readBy||[]).includes(roleName)).length;
 const markNotificationRead=(id,roleName=getCurrentUser().role)=>{
  const items=readNotifications();
  const item=items.find(entry=>entry.id===id);
  if(!item)return;
  item.readBy=Array.isArray(item.readBy)?item.readBy:[];
  if(!item.readBy.includes(roleName))item.readBy.push(roleName);
  writeNotifications(items);
  document.dispatchEvent(new CustomEvent('estateerp:notifications'));
 };
 const markAllRead=(roleName=getCurrentUser().role)=>{
  const items=readNotifications();
  items.forEach(item=>{
   if(!item.targetRoles?.length||item.targetRoles.includes(roleName)){
    item.readBy=Array.isArray(item.readBy)?item.readBy:[];
    if(!item.readBy.includes(roleName))item.readBy.push(roleName);
   }
  });
  writeNotifications(items);
  document.dispatchEvent(new CustomEvent('estateerp:notifications'));
 };
 const clearReadNotifications=(roleName=getCurrentUser().role)=>{
  const items=readNotifications().filter(item=>{
   const visible=!item.targetRoles?.length||item.targetRoles.includes(roleName);
   return !visible||!(item.readBy||[]).includes(roleName);
  });
  writeNotifications(items);
  document.dispatchEvent(new CustomEvent('estateerp:notifications'));
 };
 if(localStorage.getItem(NOTIFICATION_KEY)===null){
  writeNotifications([
   {id:'DEMO-NTF-001',title:'Milestone approval pending',message:'Land Handover Review is ready for the Engineer → PM → Management gate.',href:'milestone-planning.html',category:'Projects',targetRoles:['Admin','Architect','Project Manager','Management'],createdAt:new Date(Date.now()-25*60000).toISOString(),readBy:[]},
   {id:'DEMO-NTF-002',title:'Site issue needs follow-up',message:'Concrete pump delivery delay is assigned to Imran Hossain.',href:'issues-risk.html',category:'Issues & Risks',targetRoles:['Admin','Project Manager','Management','Architect'],createdAt:new Date(Date.now()-95*60000).toISOString(),readBy:[]},
   {id:'DEMO-NTF-003',title:'Work order progress updated',message:'Tower A Level 5 slab is currently 65% complete.',href:'team-work-orders.html',category:'Work Orders',targetRoles:['Admin','Project Manager','Architect'],createdAt:new Date(Date.now()-4*3600000).toISOString(),readBy:[]}
  ]);
 }
 function escapeText(value){
  return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 }
 const monitoredData={
  estateERP_projects:{label:'Project',href:'project-setup.html',roles:['Admin','Project Manager','Management']},
  estateERP_milestones:{label:'Milestone',href:'milestone-planning.html',roles:['Admin','Architect','Project Manager','Management']},
  estateERP_workOrders:{label:'Work order',href:'team-work-orders.html',roles:['Admin','Architect','Project Manager','Management']},
  estateERP_dailySiteUpdates:{label:'Daily site update',href:'daily-site-updates.html',roles:['Admin','Architect','Project Manager','Management']},
  estateERP_contractors:{label:'Contractor',href:'contractors.html',roles:['Admin','Procurement','Project Manager','Management']},
  estateERP_issuesRisks:{label:'Issue or risk',href:'issues-risk.html',roles:['Admin','Legal','Architect','Project Manager','Management']},
  estateERP_boqItems:{label:'BOQ item',href:'boq-tracking.html',roles:['Admin','Procurement','Architect','Project Manager','Management']},
  estateERP_materialIssues:{label:'Material issue',href:'boq-tracking.html',roles:['Admin','Procurement','Architect','Project Manager','Management']},
  estateERP_purchaseRequisitions:{label:'Purchase requisition',href:'purchase-requisition.html',roles:['Admin','Project Manager','Procurement','Accounts','Management']},
  estateERP_rfqs:{label:'RFQ',href:'rfq-comparison.html',roles:['Admin','Procurement','Accounts','Management']},
  estateERP_purchaseOrders:{label:'Purchase order',href:'purchase-order.html',roles:['Admin','Procurement','Accounts','Management']},
  estateERP_goodsReceipts:{label:'Goods receipt',href:'grn.html',roles:['Admin','Procurement','Project Manager','Accounts']},
  estateERP_vendorInvoices:{label:'Vendor invoice',href:'vendor-invoices.html',roles:['Admin','Procurement','Accounts','Management']},
  estateERP_paymentRequests:{label:'Payment request',href:'payment-requests.html',roles:['Admin','Procurement','Accounts','Management']},
  estateERP_apBills:{label:'Accounts payable bill',href:'accounts-payable.html',roles:['Admin','Accounts','Management']},
  estateERP_paymentVouchers:{label:'Payment voucher',href:'accounts-payable.html',roles:['Admin','Accounts','Management']},
  estateERP_bookings:{label:'Sales booking',href:'unit-booking.html',roles:['Admin','Sales','Accounts','Management']},
  estateERP_arReceipts:{label:'Customer receipt',href:'accounts-receiveable.html',roles:['Admin','Sales','Accounts','Management']},
  estateERP_leaves:{label:'Leave request',href:'leave.html',roles:['Admin','HR','Management']},
  estateERP_attendance:{label:'Attendance',href:'attendance.html',roles:['Admin','HR','Management']}
 };
 const storagePrototype=window.Storage.prototype;
 const originalSetItem=storagePrototype.setItem;
 storagePrototype.setItem=function(key,value){
  const before=this===localStorage&&monitoredData[key]?this.getItem(key):null;
  originalSetItem.call(this,key,value);
  if(this===localStorage&&monitoredData[key]&&before!==String(value))notifyDataChange(key,before,String(value));
 };
 function notifyDataChange(key,beforeRaw,afterRaw){
  const config=monitoredData[key];
  const parse=raw=>{try{const value=JSON.parse(raw||'[]');return Array.isArray(value)?value:[]}catch(error){return []}};
  const before=parse(beforeRaw),after=parse(afterRaw);
  const previous=new Map(before.map(item=>[String(item.id??item._id??item.reference??''),item]));
  const changes=[];
  after.forEach(item=>{
   const id=String(item.id??item._id??item.reference??'');
   if(!id)return;
   const old=previous.get(id);
   const name=item.name||item.title||item.reference||item.itemName||item.projectName||config.label;
   if(!old)changes.push({recordId:id,action:'Created',title:config.label+' added',message:String(name)});
   else if(old.status!==item.status)changes.push({recordId:id,action:'Status changed',title:config.label+' status changed',message:String(name)+' is now '+String(item.status||'updated')});
   else if(Number(old.progress)!==Number(item.progress)&&item.progress!==undefined)changes.push({recordId:id,action:'Progress updated',title:config.label+' progress updated',message:String(name)+' is now '+Number(item.progress||0)+'% complete'});
   else if(JSON.stringify(old)!==JSON.stringify(item))changes.push({recordId:id,action:'Updated',title:config.label+' updated',message:String(name)+' was updated.'});
  });
  previous.forEach((item,id)=>{
   if(!after.some(record=>String(record.id??record._id??record.reference??'')===id)){
    const name=item.name||item.title||item.reference||item.itemName||item.projectName||config.label;
    changes.push({recordId:id,action:'Deleted',title:config.label+' removed',message:String(name)+' was removed.'});
   }
  });
  if(changes.length){
   const audit=safeRead('estateERP_auditTrail',[]);
   if(Array.isArray(audit)){
    const now=new Date().toISOString();
    changes.forEach(change=>audit.unshift({
     id:'AUD-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),
     module:config.label,recordId:change.recordId,reference:change.recordId,
     action:change.action,remarks:change.message,user:getCurrentUser().name,createdAt:now
    }));
    localStorage.setItem('estateERP_auditTrail',JSON.stringify(audit.slice(0,1000)));
   }
  }
  changes.slice(0,3).forEach(change=>addNotification(change.title,change.message,{href:config.href,category:config.label,targetRoles:config.roles,toast:false}));
  if(changes.length>3)addNotification(config.label+' records updated',(changes.length-3)+' additional records were updated.',{href:config.href,category:config.label,targetRoles:config.roles,toast:false});
 }
 window.ERPApp={
  defaultRoles,
  getRoles:roles,
  saveRoles:items=>localStorage.setItem(ROLE_KEY,JSON.stringify(items)),
  getUsers:()=>{const items=safeRead(USER_KEY,[]);return Array.isArray(items)?items:[]},
  saveUsers:items=>localStorage.setItem(USER_KEY,JSON.stringify(items)),
  getCurrentUser,
  setCurrentUser:user=>localStorage.setItem(SESSION_KEY,JSON.stringify(user)),
  clearCurrentUser:()=>localStorage.removeItem(SESSION_KEY),
  hasModule,
  notify:addNotification,
  getNotifications:visibleNotifications,
  unreadCount,
  markNotificationRead,
  markAllRead,
  clearReadNotifications,
  getNotificationPreferences:()=>safeRead(PREFERENCE_KEY,{}),
  saveNotificationPreferences:value=>localStorage.setItem(PREFERENCE_KEY,JSON.stringify(value))
 };
 if(window.addEventListener){
  window.addEventListener('storage',event=>{
   if([NOTIFICATION_KEY,SESSION_KEY,ROLE_KEY].includes(event.key))document.dispatchEvent(new CustomEvent('estateerp:notifications'));
  });
 }

 const isDashboard = /(^|\/)index\.html$/i.test(location.pathname);
 const isUniversalDashboard = /(^|\/)dashboard\.html$/i.test(location.pathname);
 const base = isDashboard ? 'modules/' : '';
 const dashboardHref = isDashboard ? 'modules/dashboard.html' : 'dashboard.html';
 const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
 const hrmsQuery = new URLSearchParams(location.search).get('page');
 const crmPages = {
  'crm.html':'CRM Overview',
  'followups.html':'Follow-ups',
  'communication-log.html':'Communication Log',
  'lead-scoring.html':'Lead Scoring',
  'customer-profile.html':'Customer Profiles',
  'crm-analytics.html':'CRM Analytics',
  'quotation-offer.html':'Quotations & Offers',
  'booking.html':'Booking / Reservation'
 };
 let activeCrm = crmPages[page] || '';
 if(page==='crm.html'&&hrmsQuery==='leads')activeCrm='Lead Management';
 if(page==='crm.html'&&hrmsQuery==='customers')activeCrm='Customers';
 const legalPages = {
  'legal-verification.html':'Legal Verification',
  'document-checklist.html':'Document Checklist',
  'approvals.html':'Approvals',
  'risk-management.html':'Risk Management'
 };
 const activeLegal = legalPages[page] || '';
 const salesPages = {
  'unit-booking.html':'Unit Booking',
  'unit-inventory.html':'Unit Inventory',
  'handover.html':'Customer Handover',
  'handover.html':'Customer Handover'
 };
 const activeSales = salesPages[page] || '';
 const inventoryPages = {
  'warehouse-stores.html':'Warehouse & Stores',
  'item-stock.html':'Item Stock',
  'material-issue.html':'Material Issue Note',
  'stock-valuation.html':'Stock Valuation',
  'asset-management.html':'Asset Management'
 };
 const activeInventory = inventoryPages[page] || '';

 const procurementPages = {
  'vendor-management.html':'Vendor Management',
  'item-catalog.html':'Item / BOQ Catalog',
  'purchase-requisition.html':'Purchase Requisition',
  'rfq-comparison.html':'RFQ & Comparison',
  'purchase-order.html':'Purchase Orders',
  'grn.html':'Goods Receipt',
  'vendor-invoices.html':'Vendor Invoices',
  'payment-requests.html':'Payment Requests'
 };
 const activeProcurement = procurementPages[page] || '';

 const accountingPages = {
  'journal-entries.html':'Journal Entries',
  'accounts-payable.html':'Accounts Payable',
  'accounts-receiveable.html':'Accounts Receivable',
  'financial-log.html':'Financial Log',
  'project-costing.html':'Project Costing',
  'budget-vs-actual.html':'Budget vs Actual',
  'financial-statement.html':'Financial Statements'
 };
 const activeAccounting = accountingPages[page] || '';

 const projectPages = {
  'project-setup.html':'Project Setup',
  'milestone-planning.html':'Milestone Planning',
  'team-work-orders.html':'Team & Work Orders',
  'contractors.html':'Contractors',
  'daily-site-updates.html':'Daily Site Updates',
  'issues-risk.html':'Issues & Risks',
  'boq-tracking.html':'BOQ Tracking'
 };
 const activeProject = projectPages[page] || '';
 const notificationPages = {'notifications.html':'Notifications','notification-settings.html':'Notification Settings'};
 const documentPages = {'document-vault.html':'Document Vault'};
 const esignPages = {'esign.html':'E-Sign'};
 const activeNotification = notificationPages[page] || '';
 const activeDocument = documentPages[page] || '';
 const activeEsign = esignPages[page] || '';

 const hrmsPages = {
  'hrms.html':'Overview',
  'employee-details.html':'Employees',
  'attendance.html':'Attendance',
  'leave.html':'Leave Management',
  'payroll.html':'Payroll',
  'recruitment.html':'Recruitment',
  'onboarding.html':'Onboarding',
  'performance.html':'Performance & KPI',
  'employee-self-service.html':'Employee Self Service',
  'petty-cash-voucher.html':'Petty Cash Voucher',
  'meeting-rooms.html':'Meeting Rooms',
  'chat-notice.html':'Chat & Notices'
 };

 let activeHrms = hrmsPages[page] || '';
 if(page==='hrms.html'&&hrmsQuery==='employees')activeHrms='Employees';
 if(page==='hrms.html'&&(!hrmsQuery||hrmsQuery==='overview'))activeHrms='Overview';
 const q = (name, file) => activeHrms === name ? ` class="active"` : '';

 const sidebar = document.querySelector('.sidebar');
 if(!sidebar) return;

 sidebar.className = 'sidebar estate-sidebar';
 sidebar.id = 'sidebar';
 sidebar.innerHTML = `
  <div class="sidebar-content">
   <a href="${dashboardHref}" class="dashboard-link${isDashboard||isUniversalDashboard?' active':''}">
    <i data-lucide="layout-dashboard"></i>Dashboard
   </a>
   <div class="menu-label">WORKSPACE</div>
   <details class="menu-group" data-module="hrms"${activeHrms?' open':''}>
    <summary class="menu-heading"><i data-lucide="users"></i>HRMS<i data-lucide="chevron-down" class="arrow"></i></summary>
    <div class="submenu">
     <a href="${base}hrms.html"${q('Overview','hrms.html')}>Overview</a>
     <a href="${base}hrms.html?page=employees"${q('Employees','employee-details.html')}>Employees</a>
     <a href="${base}attendance.html"${q('Attendance','attendance.html')}>Attendance</a>
     <a href="${base}leave.html"${q('Leave Management','leave.html')}>Leave Management</a>
     <a href="${base}payroll.html"${q('Payroll','payroll.html')}>Payroll</a>
     <a href="${base}recruitment.html"${q('Recruitment','recruitment.html')}>Recruitment</a>
     <a href="${base}onboarding.html"${q('Onboarding','onboarding.html')}>Onboarding</a>
     <a href="${base}performance.html"${q('Performance & KPI','performance.html')}>Performance & KPI</a>
     <a href="${base}employee-self-service.html"${q('Employee Self Service','employee-self-service.html')}>Employee Self Service</a>
     <a href="${base}petty-cash-voucher.html"${q('Petty Cash Voucher','petty-cash-voucher.html')}>Petty Cash Voucher</a>
     <a href="${base}meeting-rooms.html"${q('Meeting Rooms','meeting-rooms.html')}>Meeting Rooms</a>
     <a href="${base}chat-notice.html"${q('Chat & Notices','chat-notice.html')}>Chat & Notices</a>
    </div>
   </details>
   ${page==='employee-self-service.html'?`
   <div class="menu-label">MY WORKSPACE</div>
   <div class="submenu employee-self-service-menu">
    <a href="#" data-page="dashboard" class="active">My Dashboard</a>
    <a href="#" data-page="profile">My Profile</a>
    <a href="#" data-page="leave">Leave Requests</a>
    <a href="#" data-page="attendance">My Attendance</a>
    <a href="#" data-page="payslips">My Payslips</a>
   </div>`:''}
   <details class="menu-group" data-module="crm"${activeCrm?' open':''}>
    <summary class="menu-heading"><i data-lucide="contact-round"></i>CRM<i data-lucide="chevron-down" class="arrow"></i></summary>
    <div class="submenu">
     <a href="${base}crm.html"${activeCrm==='CRM Overview'?' class="active"':''}>Overview</a>
     <a href="${base}crm.html?page=leads"${activeCrm==='Lead Management'?' class="active"':''}>Lead Management</a>
     <a href="${base}crm.html?page=customers"${activeCrm==='Customers'?' class="active"':''}>Customers</a>
     <a href="${base}customer-profile.html"${activeCrm==='Customer Profiles'?' class="active"':''}>Customer Profiles</a>
     <a href="${base}followups.html"${activeCrm==='Follow-ups'?' class="active"':''}>Follow-ups</a>
     <a href="${base}communication-log.html"${activeCrm==='Communication Log'?' class="active"':''}>Communication Log</a>
     <a href="${base}lead-scoring.html"${activeCrm==='Lead Scoring'?' class="active"':''}>Lead Scoring</a>
     <a href="${base}crm-analytics.html"${activeCrm==='CRM Analytics'?' class="active"':''}>CRM Analytics</a>
     <a href="${base}quotation-offer.html"${activeCrm==='Quotations & Offers'?' class="active"':''}>Quotations & Offers</a>
     <a href="${base}booking.html"${activeCrm==='Booking / Reservation'?' class="active"':''}>Booking / Reservation</a>
    </div>
   </details>
   <details class="menu-group" data-module="legal"${activeLegal?' open':''}>
    <summary class="menu-heading"><i data-lucide="scale"></i>Legal<i data-lucide="chevron-down" class="arrow"></i></summary>
    <div class="submenu">
     <a href="${base}legal-verification.html"${activeLegal==='Legal Verification'?' class="active"':''}>Legal Verification</a>
     <a href="${base}document-checklist.html"${activeLegal==='Document Checklist'?' class="active"':''}>Document Checklist</a>
     <a href="${base}approvals.html"${activeLegal==='Approvals'?' class="active"':''}>Approvals</a>
     <a href="${base}risk-management.html"${activeLegal==='Risk Management'?' class="active"':''}>Risk Management</a>
    </div>
   </details>
   <details class="menu-group" data-module="procurement"${activeProcurement?' open':''}>
    <summary class="menu-heading"><i data-lucide="shopping-cart"></i>Procurement<i data-lucide="chevron-down" class="arrow"></i></summary>
    <div class="submenu">
     <a href="${base}vendor-management.html"${activeProcurement==='Vendor Management'?' class="active"':''}>Vendor Management</a>
     <a href="${base}item-catalog.html"${activeProcurement==='Item / BOQ Catalog'?' class="active"':''}>Item / BOQ Catalog</a>
     <a href="${base}purchase-requisition.html"${activeProcurement==='Purchase Requisition'?' class="active"':''}>Purchase Requisition</a>
     <a href="${base}rfq-comparison.html"${activeProcurement==='RFQ & Comparison'?' class="active"':''}>RFQ & Comparison</a>
     <a href="${base}purchase-order.html"${activeProcurement==='Purchase Orders'?' class="active"':''}>Purchase Orders</a>
     <a href="${base}grn.html"${activeProcurement==='Goods Receipt'?' class="active"':''}>Goods Receipt</a>
     <a href="${base}vendor-invoices.html"${activeProcurement==='Vendor Invoices'?' class="active"':''}>Vendor Invoices</a>
     <a href="${base}payment-requests.html"${activeProcurement==='Payment Requests'?' class="active"':''}>Payment Requests</a>
    </div>
   </details>
   <details class="menu-group" data-module="accounting"${activeAccounting?' open':''}>
    <summary class="menu-heading"><i data-lucide="wallet"></i>Accounting<i data-lucide="chevron-down" class="arrow"></i></summary>
    <div class="submenu">
     <a href="${base}journal-entries.html"${activeAccounting==='Journal Entries'?' class="active"':''}>Journal Entries</a>
     <a href="${base}accounts-payable.html"${activeAccounting==='Accounts Payable'?' class="active"':''}>Accounts Payable</a>
     <a href="${base}accounts-receiveable.html"${activeAccounting==='Accounts Receivable'?' class="active"':''}>Accounts Receivable</a>
     <a href="${base}financial-log.html"${activeAccounting==='Financial Log'?' class="active"':''}>Financial Log</a>
     <a href="${base}project-costing.html"${activeAccounting==='Project Costing'?' class="active"':''}>Project Costing</a>
     <a href="${base}budget-vs-actual.html"${activeAccounting==='Budget vs Actual'?' class="active"':''}>Budget vs Actual</a>
     <a href="${base}financial-statement.html"${activeAccounting==='Financial Statements'?' class="active"':''}>Financial Statements</a>
    </div>
   </details>
   <details class="menu-group" data-module="projects"${activeProject?' open':''}>
    <summary class="menu-heading"><i data-lucide="building-2"></i>Projects<i data-lucide="chevron-down" class="arrow"></i></summary>
   <div class="submenu">
    <a href="${base}project-setup.html"${activeProject==='Project Setup'?' class="active"':''}>Project Setup</a>
    <a href="${base}milestone-planning.html"${activeProject==='Milestone Planning'?' class="active"':''}>Milestone Planning</a>
    <a href="${base}team-work-orders.html"${activeProject==='Team & Work Orders'?' class="active"':''}>Team & Work Orders</a>
    <a href="${base}contractors.html"${activeProject==='Contractors'?' class="active"':''}>Contractors</a>
    <a href="${base}daily-site-updates.html"${activeProject==='Daily Site Updates'?' class="active"':''}>Daily Site Updates</a>
    <a href="${base}issues-risk.html"${activeProject==='Issues & Risks'?' class="active"':''}>Issues & Risks</a>
    <a href="${base}boq-tracking.html"${activeProject==='BOQ Tracking'?' class="active"':''}>BOQ Tracking</a>
   </div>
   </details>
   <details class="menu-group" data-module="inventory"${activeInventory?' open':''}>
    <summary class="menu-heading"><i data-lucide="boxes"></i>Inventory<i data-lucide="chevron-down" class="arrow"></i></summary>
    <div class="submenu">
     <a href="${base}warehouse-stores.html"${activeInventory==='Warehouse & Stores'?' class="active"':''}>Warehouse & Stores</a>
     <a href="${base}item-stock.html"${activeInventory==='Item Stock'?' class="active"':''}>Item Stock</a>
     <a href="${base}material-issue.html"${activeInventory==='Material Issue Note'?' class="active"':''}>Material Issue Note</a>
     <a href="${base}stock-valuation.html"${activeInventory==='Stock Valuation'?' class="active"':''}>Stock Valuation</a>
     <a href="${base}asset-management.html"${activeInventory==='Asset Management'?' class="active"':''}>Asset Management</a>
    </div>
   </details>
   <details class="menu-group" data-module="sales"${activeSales?' open':''}>
    <summary class="menu-heading"><i data-lucide="handshake"></i>Sales<i data-lucide="chevron-down" class="arrow"></i></summary>
    <div class="submenu">
     <a href="${base}unit-booking.html"${activeSales==='Unit Booking'?' class="active"':''}>Unit Booking</a>
     <a href="${base}unit-inventory.html"${activeSales==='Unit Inventory'?' class="active"':''}>Unit Inventory</a>
    </div>
   </details>
   <details class="menu-group" data-module="analytics">
    <summary class="menu-heading"><i data-lucide="chart-no-axes-combined"></i>Analytics<i data-lucide="chevron-down" class="arrow"></i></summary>
    <div class="submenu"><a href="${base}analytics.html">Overview</a><a href="${base}analytics.html?page=finance">Finance Analytics</a><a href="${base}analytics.html?page=sales">Sales Analytics</a><a href="${base}analytics.html?page=projects">Project Analytics</a><a href="${base}analytics.html?page=reports">Custom Reports</a></div>
   </details>
   <div class="menu-label">SYSTEM</div>
   <details class="menu-group" data-module="notifications"${activeNotification?' open':''}>
    <summary class="menu-heading"><i data-lucide="bell"></i>Notifications<i data-lucide="chevron-down" class="arrow"></i></summary>
    <div class="submenu">
     <a href="${base}notifications.html"${activeNotification==='Notifications'?' class="active"':''}>Inbox <span class="notification-menu-count"></span></a>
     <a href="${base}notification-settings.html"${activeNotification==='Notification Settings'?' class="active"':''}>Channel Settings</a>
    </div>
   </details>
   <a class="system-link${activeDocument?' active':''}" data-nav-module="documents" href="${base}document-vault.html"><i data-lucide="files"></i>Document Vault</a>
   <a class="system-link${activeEsign?' active':''}" data-nav-module="esign" href="${base}esign.html"><i data-lucide="signature"></i>E-Sign</a>
   <details class="menu-group" data-module="admin"${['user-management.html','settings.html','integrations.html'].includes(page)?' open':''}>
    <summary class="menu-heading"><i data-lucide="settings"></i>Settings<i data-lucide="chevron-down" class="arrow"></i></summary>
    <div class="submenu">
     <a href="${base}user-management.html"${page==='user-management.html'?' class="active"':''}>Users & Roles</a>
     <a href="${base}user-management.html#roles">Role Modules</a>
     <a href="${base}settings.html?page=branches"${page==='settings.html'&&hrmsQuery==='branches'?' class="active"':''}>Company & Branches</a>
     <a href="${base}settings.html?page=workflow"${page==='settings.html'&&hrmsQuery==='workflow'?' class="active"':''}>Approval Workflows</a>
     <a href="${base}settings.html?page=permissions"${page==='settings.html'&&hrmsQuery==='permissions'?' class="active"':''}>Action Permissions</a>
     <a href="${base}settings.html?page=audit"${page==='settings.html'&&hrmsQuery==='audit'?' class="active"':''}>Audit Trail</a>
    </div>
   </details>
  </div>
  <div class="sidebar-user">
   <div class="avatar">${escapeText(getCurrentUser().name.slice(0,1).toUpperCase())}</div>
   <div class="user-info"><h4>${escapeText(getCurrentUser().name)}</h4><p>${escapeText(getCurrentUser().role)}</p></div>
  </div>`;

 const role=getCurrentUser().role;
 sidebar.querySelectorAll('.menu-group[data-module]').forEach(group=>group.hidden=!hasModule(group.dataset.module,role));
 sidebar.querySelectorAll('[data-nav-module]').forEach(link=>link.hidden=!hasModule(link.dataset.navModule,role));
 const pageModules={
  ...Object.fromEntries(Object.keys(hrmsPages).map(name=>[name,'hrms'])),
  ...Object.fromEntries(Object.keys(crmPages).map(name=>[name,'crm'])),
  ...Object.fromEntries(Object.keys(legalPages).map(name=>[name,'legal'])),
  ...Object.fromEntries(Object.keys(procurementPages).map(name=>[name,'procurement'])),
  ...Object.fromEntries(Object.keys(accountingPages).map(name=>[name,'accounting'])),
  ...Object.fromEntries(Object.keys(projectPages).map(name=>[name,'projects'])),
  ...Object.fromEntries(Object.keys(inventoryPages).map(name=>[name,'inventory'])),
  ...Object.fromEntries(Object.keys(salesPages).map(name=>[name,'sales'])),
  'notifications.html':'notifications','notification-settings.html':'notifications',
  'document-vault.html':'documents','esign.html':'esign','user-management.html':'admin','integrations.html':'admin'
 };
 let requestedModule=pageModules[page];
 if(page==='crm.html'&&hrmsQuery)requestedModule='crm';
 if(page==='analytics.html')requestedModule='analytics';
 if(page==='settings.html'||page==='integrations.html')requestedModule='admin';
 if(requestedModule&&!hasModule(requestedModule,role)){
  const main=document.querySelector('main');
  if(main){
   main.querySelectorAll('.page,.system-page,.main-content').forEach(element=>element.hidden=true);
   const message=document.createElement('section');
   message.className='role-access-denied';
   message.innerHTML=`<h1>Access restricted</h1><p>Your <strong>${escapeText(role)}</strong> demo role does not have access to this module.</p><a href="${dashboardHref}">Return to dashboard</a>`;
   main.appendChild(message);
  }
 }
 const groups = sidebar.querySelectorAll('.menu-group');
 groups.forEach(group=>group.addEventListener('toggle',()=>{
  if(group.open)groups.forEach(other=>{if(other!==group)other.open=false});
 }));
 if(page==='employee-self-service.html'){
  sidebar.addEventListener('click',event=>{
   const link=event.target.closest('a[data-page]');
   if(!link)return;
   event.preventDefault();
   sidebar.querySelectorAll('a[data-page]').forEach(item=>item.classList.toggle('active',item===link));
   if(typeof UI!=='undefined')UI.openPage(link.dataset.page);
  });
 }
 if(window.lucide)lucide.createIcons();

 const sharedPageTitles = {
  'dashboard.html':'Dashboard',
  'analytics.html':'Analytics & Reports',
  'crm.html':'CRM Overview',
  'followups.html':'Follow-ups',
  'communication-log.html':'Communication Log',
  'lead-scoring.html':'Lead Scoring',
  'customer-profile.html':'Customer Profiles',
  'crm-analytics.html':'CRM Analytics',
  'quotation-offer.html':'Quotations & Offers',
  'booking.html':'Booking / Reservation',
  'legal-verification.html':'Legal Verification',
  'document-checklist.html':'Document Checklist',
  'approvals.html':'Approvals',
  'risk-management.html':'Risk Management',
  'unit-booking.html':'Unit Booking',
  'unit-inventory.html':'Unit Inventory',
  'warehouse-stores.html':'Warehouse & Stores',
  'item-stock.html':'Item Stock',
  'material-issue.html':'Material Issue Note',
  'stock-valuation.html':'Stock Valuation',
  'asset-management.html':'Asset Management',
  'vendor-management.html':'Vendor Management',
  'item-catalog.html':'Item / BOQ Catalog',
  'purchase-requisition.html':'Purchase Requisition',
  'rfq-comparison.html':'RFQ & Comparison',
  'purchase-order.html':'Purchase Orders',
  'grn.html':'Goods Receipt',
  'vendor-invoices.html':'Vendor Invoices',
  'payment-requests.html':'Payment Requests',
  'journal-entries.html':'Journal Entries',
  'accounts-payable.html':'Accounts Payable',
  'accounts-receiveable.html':'Accounts Receivable',
  'financial-log.html':'Financial Log',
  'project-costing.html':'Project Costing',
  'budget-vs-actual.html':'Budget vs Actual',
  'financial-statement.html':'Financial Statements',
  'project-setup.html':'Project Setup',
  'milestone-planning.html':'Milestone Planning',
  'team-work-orders.html':'Team & Work Orders',
  'contractors.html':'Contractors',
  'daily-site-updates.html':'Daily Site Updates',
  'issues-risk.html':'Issues & Risks',
  'boq-tracking.html':'BOQ Tracking',
  'notifications.html':'Notifications',
  'notification-settings.html':'Notification Settings',
  'settings.html':'Settings',
  'document-vault.html':'Document Vault',
  'esign.html':'E-Sign',
  'user-management.html':'Users & Roles',
  'demo-login.html':'Switch Demo User'
 };
 if(sharedPageTitles[page]){
  const pageTitle=page==='crm.html'&&hrmsQuery==='leads'?'Lead Management':page==='crm.html'&&hrmsQuery==='customers'?'Customers':sharedPageTitles[page];
  const header=document.querySelector('header.navbar,header.topbar');
  if(header){
   const inMain=header.parentElement.tagName==='MAIN';
   header.className='navbar estate-navbar';
   header.innerHTML=`
    <div class="navbar-left">
     <button class="mobile-toggle" type="button" aria-label="Toggle menu"><i data-lucide="menu"></i></button>
     <div class="brand"><h2>ESTATE ERP</h2><p>Company Workspace</p></div>
     <div class="page-info"><h3>${pageTitle}</h3><p>Company Workspace</p></div>
    </div>
    <div class="navbar-right">
     <button class="icon-button" type="button" title="Search"><i data-lucide="search"></i></button>
     <button class="icon-button" type="button" title="Notifications" aria-label="Open notifications"><i data-lucide="bell"></i><span class="notification-dot"></span></button>
     <a class="profile" href="${base}demo-login.html" title="Switch demo user"><div class="avatar">${escapeText(getCurrentUser().name.slice(0,1).toUpperCase())}</div><div class="profile-details"><h4>${escapeText(getCurrentUser().name)}</h4><p>${escapeText(getCurrentUser().role)}</p></div><i data-lucide="chevron-down" class="profile-chevron"></i></a>
    </div>`;
   const next=header.nextElementSibling;
   if(inMain&&(!next||!next.classList.contains('navbar-spacer'))){
    const spacer=document.createElement('div');
    spacer.className='navbar-spacer';
    spacer.setAttribute('aria-hidden','true');
    header.after(spacer);
   }
   header.querySelector('.mobile-toggle').addEventListener('click',()=>sidebar.classList.toggle('show'));
   if(window.lucide)lucide.createIcons();
  }
 }
 const header=document.querySelector('header.navbar,header.topbar');
 if(header){
  const user=getCurrentUser();
  const name=header.querySelector('.profile-details h4');
  const title=header.querySelector('.profile-details p');
  const avatar=header.querySelector('.profile .avatar');
  if(name)name.textContent=user.name;
  if(title)title.textContent=user.role;
  if(avatar)avatar.textContent=user.name.slice(0,1).toUpperCase();
  const profile=header.querySelector('.profile');
  if(profile&&!profile.matches('a')){profile.style.cursor='pointer';profile.addEventListener('click',()=>location.href=(isDashboard?'modules/':'')+'demo-login.html');}
  const bell=header.querySelector('[title="Notifications"]');
  if(bell){
   bell.setAttribute('aria-haspopup','true');
   bell.addEventListener('click',toggleNotificationPanel);
   refreshNotificationBell();
  }
 }
 if(isDashboard){
  const main=document.querySelector('.main-content');
  const welcome=main?.querySelector('.welcome-section');
  if(main&&welcome){
   const moduleLinks=[
    ['projects','Projects','project-setup.html'],['procurement','Procurement','purchase-requisition.html'],
    ['accounting','Accounting','financial-log.html'],['crm','CRM','crm.html'],
    ['hrms','HRMS','hrms.html'],['inventory','Inventory','warehouse-stores.html']
   ].filter(item=>hasModule(item[0],getCurrentUser().role)).slice(0,4);
   const banner=document.createElement('section');
   banner.className='role-workspace-banner';
   banner.innerHTML=`<div><span>DEMO WORKSPACE</span><strong>${escapeText(getCurrentUser().role)} view</strong><small>Navigation and module access follow this role.</small></div><div class="role-quick-links">${moduleLinks.map(item=>`<a href="modules/${item[2]}">${item[1]}</a>`).join('')||'<span>No modules assigned</span>'}</div>`;
   welcome.before(banner);
  }
 }
 function refreshNotificationBell(){
  const count=unreadCount();
  const dot=header?.querySelector('.notification-dot');
  if(dot){
   dot.textContent=count?String(count):'';
   dot.classList.toggle('has-count',count>0);
   dot.setAttribute('aria-label',count+' unread notifications');
  }
  const menuCount=sidebar.querySelector('.notification-menu-count');
  if(menuCount)menuCount.textContent=count?String(count):'';
  renderNotificationPanel();
 }
 function toggleNotificationPanel(){
  let panel=document.getElementById('appNotificationPanel');
  if(panel){panel.remove();return}
  panel=document.createElement('div');
  panel.id='appNotificationPanel';
  document.body.appendChild(panel);
  renderNotificationPanel();
  panel.addEventListener('click',event=>{
   const mark=event.target.closest('[data-mark-notification]');
   if(mark){event.preventDefault();markNotificationRead(mark.dataset.markNotification);return}
   const link=event.target.closest('a[data-notification-id]');
   if(link)markNotificationRead(link.dataset.notificationId);
   const markAll=event.target.closest('[data-mark-all]');
   if(markAll){event.preventDefault();markAllRead();return}
  });
  document.addEventListener('click',closeNotificationPanelOnOutside,{once:true});
 }
 function closeNotificationPanelOnOutside(event){
  if(event.target.closest('#appNotificationPanel')||event.target.closest('[title="Notifications"]')){
   document.addEventListener('click',closeNotificationPanelOnOutside,{once:true});
   return;
  }
  document.getElementById('appNotificationPanel')?.remove();
 }
 function renderNotificationPanel(){
  const panel=document.getElementById('appNotificationPanel');
  if(!panel)return;
  const currentRole=getCurrentUser().role;
  const items=visibleNotifications(currentRole).slice(0,6);
  panel.innerHTML=`<div class="notification-panel-head"><div><strong>Notifications</strong><small>${unreadCount(currentRole)} unread</small></div><button type="button" data-mark-all>Mark all read</button></div>${items.length?items.map(item=>{
   const unread=!(item.readBy||[]).includes(currentRole);
   const href=(isDashboard?'modules/':'')+escapeText(item.href||'notifications.html');
   return `<a class="notification-item ${unread?'unread':''}" data-notification-id="${escapeText(item.id)}" href="${href}"><span class="notification-item-copy"><strong>${escapeText(item.title)}</strong><small>${escapeText(item.message)}</small><time>${new Date(item.createdAt).toLocaleString()}</time></span><span class="notification-unread-mark">${unread?'New':''}</span></a>`;
  }).join(''):'<p class="notification-empty">You are all caught up.</p>'}<a class="notification-panel-footer" href="${isDashboard?'modules/':''}notifications.html">View notification inbox</a>`;
 }
 document.addEventListener('estateerp:notifications',refreshNotificationBell);
})();

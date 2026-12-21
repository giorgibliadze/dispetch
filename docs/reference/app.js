'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statuses={open:'ხელმისაწვდომია',assigned:'მძღოლი დანიშნულია',transit:'გზაშია',delivered:'ჩაბარებულია',cancelled:'გაუქმებულია'};
const roles={customer:'დამკვეთი',driver:'მძღოლი',admin:'ადმინისტრატორი',terminal:'ტერმინალი'};
const seed=[
{id:1008,car:'2024 Tesla Model Y',vin:'TEST0000000000001',origin:'ფოთი · ტერმინალი A',destination:'თბილისი · დიღომი',condition:'დადის',price:250,date:'2026-12-19',status:'open',owner:'GAT Logistics (დემო)',note:'ავტომობილი მზად არის გასატანად.',offers:[{driver:'მძღოლი 02 (დემო)',price:270}],mine:true},
{id:1007,car:'2023 BMW X5',vin:'TEST0000000000002',origin:'ფოთი · ტერმინალი B',destination:'თბილისი · საბურთალო',condition:'არ დადის',price:320,date:'2026-12-19',status:'open',owner:'Auto Import (დემო)',note:'საჭიროა ჯალამბარი.',offers:[],mine:false},
{id:1006,car:'2025 Toyota Camry',vin:'TEST0000000000003',origin:'ფოთი · ტერმინალი A',destination:'თბილისი · ისანი',condition:'დადის',price:240,date:'2026-12-20',status:'open',owner:'GAT Logistics (დემო)',note:'გასატანი დოკუმენტები მზადაა.',offers:[],mine:true},
{id:1005,car:'2022 Mercedes-Benz GLE',vin:'TEST0000000000004',origin:'ფოთი · ტერმინალი C',destination:'თბილისი · გლდანი',condition:'დადის',price:290,date:'2026-12-19',status:'assigned',owner:'GAT Logistics (დემო)',driver:'მძღოლი 01 (დემო)',note:'დატვირთვის წინ გადაიღეთ ფოტოები.',offers:[],mine:true},
{id:1004,car:'2023 Hyundai IONIQ 5',vin:'TEST0000000000005',origin:'ფოთი · ტერმინალი B',destination:'თბილისი · ვარკეთილი',condition:'დადის',price:260,date:'2026-12-18',status:'transit',owner:'GAT Logistics (დემო)',driver:'მძღოლი 02 (დემო)',note:'',offers:[],mine:true},
{id:1003,car:'2021 Porsche Macan',vin:'TEST0000000000006',origin:'ფოთი · ტერმინალი A',destination:'თბილისი · ვაკე',condition:'დადის',price:280,date:'2026-12-18',status:'delivered',owner:'GAT Logistics (დემო)',driver:'მძღოლი 01 (დემო)',note:'',offers:[],mine:true},
{id:1002,car:'2022 Ford Escape',vin:'TEST0000000000007',origin:'ფოთი · ტერმინალი C',destination:'თბილისი · დიდი დიღომი',condition:'არ დადის',price:300,date:'2026-12-20',status:'open',owner:'Auto Import (დემო)',note:'საჭიროა ჯალამბარი.',offers:[],mine:false}
];
let ownDriver='მძღოლი 01 (დემო)';const ownCustomer='GAT Logistics (დემო)';
let loads;try{loads=JSON.parse(localStorage.getItem('autoload-demo-v1'))||structuredClone(seed)}catch{loads=structuredClone(seed)}
let role='customer',view='all',selected=1008,modalAction=null,toastTimer;
function todayGeorgia(){const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tbilisi',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const d=Object.fromEntries(parts.map(p=>[p.type,p.value]));return d.year+'-'+d.month+'-'+d.day}
function save(){try{localStorage.setItem('autoload-demo-v1',JSON.stringify(loads))}catch{}}
function notify(msg){logNotice(msg);clearTimeout(toastTimer);$('toast').textContent=tr(msg);$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500)}
function tag(s){return '<span class="tag '+esc(s)+'">'+esc(statuses[s]||s)+'</span>'}
function selectRole(r){role=r;view=r==='terminal'?'verify':r==='driver'?'drivers':'all';selected=null;resetFilters();$('statusFilter').value='';render();document.querySelector('.sidebar').classList.remove('open');window.scrollTo(0,0)}
function resetFilters(){['search','statusFilter','conditionFilter'].forEach(x=>$(x).value='');$('sort').value='new'}
function navBtn(label,icon,key){return '<button class="side-btn '+(view===key?'active':'')+'" data-view="'+key+'"><span class="ico">'+icon+'</span>'+label+'</button>'}
function render(){
 $('roles').innerHTML=Object.entries(roles).map(([r,label],i)=>'<button class="side-btn '+(role===r?'active':'')+'" data-role="'+r+'"><span class="ico">'+['▤','▰','⚙','▣'][i]+'</span>'+label+'</button>').join('');
 const navs=role==='terminal'?[['QR გადამოწმება','▣','verify']]:role==='customer'?[['გადაზიდვების ბირჟა','▦','all'],['ჩემი განცხადებები','▤','mine'],['შეთავაზებები','◈','offers']]:role==='driver'?[['ხელმისაწვდომი','▦','all'],['ჩემი შეკვეთები','▰','mine'],['ჩემი შეთავაზებები','◈','offers']]:[['ყველა გადაზიდვა','▦','all'],['ჩაბარებული','✓','delivered'],['გაუქმებული','×','cancelled']];
 if(role!=='terminal')navs.push(['ევაკუატორების კატალოგი','▰','drivers']);
 if(role==='customer'||role==='admin')navs.push(['უფლებამოსილებები','▧','authorizations'],['ონლაინ ნოტარიუსი','◷','notary']);
 if(role==='driver')navs.push(['მძღოლის იდენტიფიკაცია','▣','identity'],['უფლებამოსილებები','▧','authorizations']);
 if(role==='admin')navs.push(['მძღოლის იდენტიფიკაცია','▣','identity'],['QR გადამოწმება','▣','verify']);
 navs.push(...suiteNav(role));
 $('noticeCount').textContent=suite.notices.length;
 $('nav').innerHTML=navs.map(a=>navBtn(...a)).join('');
 $('activeDriver').hidden=role!=='driver';$('activeDriver').value=ownDriver;
 const docMode=['authorizations','notary','identity','verify'].includes(view),driverMode=view==='drivers',suiteMode=view.startsWith('suite:');
 $('workspace').hidden=docMode||driverMode||suiteMode;$('stats').hidden=docMode||driverMode||suiteMode;$('docs').hidden=!docMode;$('drivers').hidden=!driverMode;$('suite').hidden=!suiteMode;
 if(suiteMode){$('newLoad').hidden=true;$('breadcrumb').textContent=roles[role];renderSuite();localize(document.body);return}
 if(driverMode){$('newLoad').hidden=true;$('breadcrumb').textContent=roles[role];renderDrivers();localize(document.body);return}
 if(docMode){$('newLoad').hidden=true;$('breadcrumb').textContent=roles[role];renderDocs();localize(document.body);return}
 $('heading').textContent=role==='admin'?'ადმინისტრირება':role==='driver'?'მძღოლის სამუშაო სივრცე':'გადაზიდვების ბირჟა';
 $('subheading').textContent=role==='admin'?'აკონტროლეთ შეკვეთები და განაახლეთ სტატუსები.':role==='driver'?'იპოვეთ ტვირთი, შესთავაზეთ ფასი და მართეთ შეკვეთები.':'განათავსეთ ავტომობილი და მიიღეთ შეთავაზებები მძღოლებისგან.';
 $('breadcrumb').textContent=roles[role];$('newLoad').hidden=role==='driver';
 const scoped=role==='customer'?loads.filter(l=>l.mine):role==='driver'?loads.filter(l=>l.driver===ownDriver||l.status==='open'):loads;
 const statData=[['ხელმისაწვდომი',scoped.filter(l=>l.status==='open').length,'▦','მზადაა გადასაზიდად'],['დანიშნული',scoped.filter(l=>l.status==='assigned').length,'▰','მძღოლი შერჩეულია'],['გზაშია',scoped.filter(l=>l.status==='transit').length,'◷','აქტიური გადაზიდვა'],['ჩაბარებული',scoped.filter(l=>l.status==='delivered').length,'✓','დასრულებული']];
 $('stats').innerHTML=statData.map(([a,b,c,d])=>'<div class="stat"><div class="stat-top"><span>'+a+'</span><span class="stat-icon">'+c+'</span></div><strong>'+b+'</strong><small>'+d+'</small></div>').join('');
 const list=visibleLoads();
 $('boardTitle').textContent=navs.find(a=>a[2]===view)?.[0]||'გადაზიდვები';$('count').textContent=list.length+' განცხადება';
 if(!list.some(l=>l.id===selected))selected=list[0]?.id??null;
 $('list').innerHTML=list.length?list.map(l=>'<button class="load '+(l.id===selected?'selected':'')+'" data-id="'+l.id+'"><div><div class="load-top"><h3>'+esc(l.car)+'</h3>'+tag(l.status)+'</div><div class="meta">#'+l.id+' · '+esc(l.vin)+'</div><div class="route"><span class="from">●</span>'+esc(l.origin.split(' · ')[0])+' <span>→</span> '+esc(l.destination)+'</div></div><div class="price">'+l.price+' ₾<small>'+esc(l.date)+'</small></div><div></div><div class="condition">'+esc(l.condition)+(l.offers.length?' · '+l.offers.length+' შეთავაზება':'')+'</div></button>').join(''):'<div class="empty">განცხადებები ვერ მოიძებნა. შეცვალეთ ფილტრები ან დაამატეთ ახალი შეკვეთა.</div>';
 renderDetails();localize(document.body);
}
function visibleLoads(){
 let list=loads.filter(l=>role==='driver'?(view==='all'?l.status==='open':view==='mine'?l.driver===ownDriver:l.offers.some(o=>o.driver===ownDriver)):role==='customer'?(view==='mine'?l.mine:view==='offers'?l.mine&&l.offers.length>0:true):view==='all'||l.status===view);
 const q=$('search').value.trim().toLowerCase(),s=$('statusFilter').value,c=$('conditionFilter').value;
 list=list.filter(l=>(!q||[l.car,l.vin,l.id,l.origin,l.destination].some(v=>(String(v)+' '+tr(String(v))).toLowerCase().includes(q)))&&(!s||l.status===s)&&(!c||l.condition===c));
 return list.sort((a,b)=>$('sort').value==='priceHigh'?b.price-a.price:$('sort').value==='priceLow'?a.price-b.price:b.id-a.id)
}
function row(k,v){return '<div class="detail-row"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>'}
function action(label,act,style='primary'){return '<button class="'+style+'" data-action="'+act+'">'+label+'</button>'}
function renderDetails(){
 const l=loads.find(x=>x.id===selected);if(!l){$('details').innerHTML='<div class="empty">აირჩიეთ განცხადება დეტალების სანახავად.</div>';return}
 let buttons='', canManage=role==='admin'||(role==='customer'&&l.mine);
 if(l.driver&&['assigned','transit','delivered'].includes(l.status)&&(canManage||role==='driver'&&l.driver===ownDriver))buttons+=action('უფლებამოსილების ნახვა','doc','ghost');
 if(l.status==='open'&&role==='driver')buttons=action('შეკვეთის აღება','take')+action('სხვა ფასის შეთავაზება','offer','ghost');
 if(l.status==='open'&&canManage)buttons=action('ევაკუატორის არჩევა','chooseDriver')+action('განცხადების რედაქტირება','edit','ghost')+action('გაუქმება','cancelLoad','ghost danger');
 if(l.status==='assigned'&&(role==='admin'||(role==='driver'&&l.driver===ownDriver)))buttons=action('გადაზიდვის დაწყება','start');
 if(l.status==='transit'&&(role==='admin'||(role==='driver'&&l.driver===ownDriver)))buttons=action('ჩაბარების დადასტურება','deliver');
 if(role==='admin')buttons+=action('სტატუსის შეცვლა','updateStatus','ghost')+action('განცხადების წაშლა','delete','ghost danger');
 if(canManage||role==='driver'&&l.driver===ownDriver)buttons+=action('მონიტორინგი და ფოტოები','track','ghost');
 if(canManage)buttons+=action('ფინანსები და გადახდა','finance','ghost');
 let offers=(canManage||role==='driver')&&l.offers.length?'<div class="offers"><h3>ფასის შეთავაზებები</h3>'+l.offers.filter(o=>canManage||o.driver===ownDriver).map(o=>'<div class="offer"><div><span>'+esc(o.driver)+'</span><b>'+o.price+' ₾</b></div>'+(canManage&&l.status==='open'?'<button class="primary" data-offer="'+esc(o.driver)+'">შეთავაზების მიღება</button>':'')+'</div>').join('')+'</div>':'';
 $('details').innerHTML='<div class="detail-head">'+tag(l.status)+'<h2>'+esc(l.car)+'</h2><div class="meta">შეკვეთა #'+l.id+'</div></div><div class="detail-body"><div class="route-panel"><div class="route-stop"><span class="pin"></span><div><small>გატანის ადგილი</small><b>'+esc(l.origin)+'</b></div></div><div class="route-stop"><span class="pin dest"></span><div><small>ჩაბარების ადგილი</small><b>'+esc(l.destination)+'</b></div></div></div>'+row('VIN',l.vin)+row('მდგომარეობა',l.condition)+row('გატანის თარიღი',l.date)+row('დამკვეთი',l.owner)+row('მძღოლი',l.driver||'არ არის დანიშნული')+(l.note?'<p class="note">'+esc(l.note)+'</p>':'')+'<div class="detail-price"><span>გადაზიდვის ფასი</span><strong>'+l.price+' ₾</strong></div><div class="actions">'+(buttons||'<p class="note">ამ როლიდან შეკვეთის ნახვა შეგიძლიათ.</p>')+'</div>'+offers+'</div>';
}
function field(label,name,type,value='',extras=''){return '<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extras+'></label>'}
function openModal(title,subtitle,fields,submit,fn){$('modalTitle').textContent=title;$('modalSubtitle').textContent=subtitle;$('modalFields').innerHTML=fields;$('submit').textContent=submit;modalAction=fn;localize($('dialog'));$('dialog').showModal()}
function editLoad(l,prefill=''){
 const d=l||{car:'',vin:prefill,origin:'ფოთი · ',destination:'თბილისი · ',condition:'დადის',price:'',date:todayGeorgia(),note:''};
 openModal(l?'განცხადების რედაქტირება':'ახალი განცხადება','მიუთითეთ ავტომობილისა და გადაზიდვის ინფორმაცია.',
 '<div class="form-grid">'+field('ავტომობილი (წელი, მარკა, მოდელი)','car','text',d.car,'required maxlength="80" placeholder="2024 Toyota Camry"')+field('VIN (17 სიმბოლო)','vin','text',d.vin,'required pattern="[A-HJ-NPR-Za-hj-npr-z0-9]{17}" maxlength="17" placeholder="17 სიმბოლო"')+field('გატანის ადგილი','origin','text',d.origin,'required maxlength="120"')+field('ჩაბარების ადგილი','destination','text',d.destination,'required maxlength="120"')+'<label>მდგომარეობა<select name="condition"><option value="დადის" '+(d.condition==='დადის'?'selected':'')+'>დადის</option><option value="არ დადის" '+(d.condition==='არ დადის'?'selected':'')+'>არ დადის</option></select></label>'+field('ფასი (₾)','price','number',d.price,'required min="1" max="100000" step="1"')+field('გატანის თარიღი','date','date',d.date,'required')+'<label class="full">დამატებითი ინფორმაცია<textarea name="note" maxlength="500">'+esc(d.note)+'</textarea></label></div>',l?'შენახვა':'გამოქვეყნება',f=>{
 const data=Object.fromEntries(f);data.price=Number(data.price);data.vin=data.vin.toUpperCase();
 if(loads.some(x=>x.vin===data.vin&&x.id!==l?.id&&x.status!=='cancelled'&&x.status!=='delivered')){notify('ასეთი VIN უკვე აქტიურ განცხადებაშია.');return false}
 if(l)Object.assign(l,data);else{const id=Math.max(1000,...loads.map(x=>x.id))+1;loads.unshift({...data,id,owner:ownCustomer,status:'open',offers:[],mine:true});selected=id;view='all';resetFilters()}
 notify(l?'განცხადება განახლდა':'ახალი განცხადება გამოქვეყნდა');return true
 });
}
function confirmModal(title,desc,fn){openModal(title,desc,'','დადასტურება',()=>{fn();return true})}
function doAction(act){const l=loads.find(x=>x.id===selected);if(!l)return;
 if(act==='track'||act==='finance'){suiteOrder=l.id;view='suite:'+act;render();window.scrollTo(0,0);return}
 if(act==='chooseDriver'){driverLoad=l.id;view='drivers';render();window.scrollTo(0,0);return}
 if(act==='doc'){documentLoad=l.id;view='authorizations';render();return}
 if(act==='edit')return editLoad(l);
 if(act==='take'&&driverSlots(drivers.find(d=>d.key===ownDriver))<=0){notify('ადგილები შევსებულია');return}
 if(act==='take')return confirmModal('შეკვეთის აღება',l.car+' · '+l.price+' ₾',()=>{l.driver=ownDriver;l.status='assigned';view='mine';notify('შეკვეთა აიღეთ')});
 if(act==='offer')return openModal('ფასის შეთავაზება',l.car+' · მოთხოვნილი ფასი '+l.price+' ₾',field('თქვენი ფასი (₾)','price','number',l.price,'required min="1" max="100000" step="1"'),'გაგზავნა',f=>{l.offers=l.offers.filter(o=>o.driver!==ownDriver);l.offers.push({driver:ownDriver,price:Number(f.get('price'))});notify('შეთავაზება გაიგზავნა');return true});
 if(act==='start')return confirmModal('გადაზიდვის დაწყება','შეკვეთა გადავა გზაში მყოფ სტატუსზე.',()=>{l.status='transit';notify('გადაზიდვა დაიწყო')});
 if(act==='deliver')return confirmModal('ჩაბარების დადასტურება','ადასტურებთ ავტომობილის ჩაბარებას?',()=>{l.status='delivered';notify('ჩაბარება დადასტურდა')});
 if(act==='cancelLoad')return confirmModal('განცხადების გაუქმება','განცხადება აღარ იქნება ხელმისაწვდომი.',()=>{l.status='cancelled';notify('განცხადება გაუქმდა')});
 if(act==='delete')return confirmModal('განცხადების წაშლა','ეს სატესტო ჩანაწერი წაიშლება.',()=>{loads=loads.filter(x=>x.id!==l.id);selected=null;notify('განცხადება წაიშალა')});
 if(act==='updateStatus')return openModal('სტატუსის შეცვლა','ადმინისტრატორის მოქმედება','<label>სტატუსი<select name="status">'+Object.entries(statuses).map(([s,label])=>'<option value="'+s+'" '+(l.status===s?'selected':'')+'>'+label+'</option>').join('')+'</select></label>','შენახვა',f=>{l.status=f.get('status');if(l.status==='open'||l.status==='cancelled')delete l.driver;else if(!l.driver)l.driver=ownDriver;notify('სტატუსი განახლდა');return true});
}
$('statusFilter').insertAdjacentHTML('beforeend',Object.entries(statuses).map(([s,label])=>'<option value="'+s+'">'+label+'</option>').join(''));
$('roles').onclick=e=>{let b=e.target.closest('[data-role]');if(b)selectRole(b.dataset.role)};
$('nav').onclick=e=>{let b=e.target.closest('[data-view]');if(b){view=b.dataset.view;resetFilters();selected=null;render();document.querySelector('.sidebar').classList.remove('open');window.scrollTo(0,0)}};
$('list').onclick=e=>{let b=e.target.closest('[data-id]');if(b){selected=Number(b.dataset.id);render();if(innerWidth<=980)$('details').scrollIntoView({behavior:'smooth',block:'start'})}};
$('details').onclick=e=>{let b=e.target.closest('[data-action]');if(b)doAction(b.dataset.action);let o=e.target.closest('[data-offer]');if(o){let l=loads.find(x=>x.id===selected),offer=l.offers.find(x=>x.driver===o.dataset.offer);if(offer&&drivers.some(d=>d.key===offer.driver&&driverSlots(d)<=0)){notify('ადგილები შევსებულია');return}if(offer)confirmModal('შეთავაზების მიღება',offer.driver+' · '+offer.price+' ₾',()=>{l.price=offer.price;l.driver=offer.driver;l.status='assigned';notify('მძღოლი დანიშნულია')})}};
['search','statusFilter','conditionFilter','sort'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',render));
$('clear').onclick=()=>{resetFilters();render()};$('newLoad').onclick=()=>editLoad();$('menu').onclick=()=>document.querySelector('.sidebar').classList.toggle('open');$('reset').onclick=()=>confirmModal('დემოს განულება','ყველა ცვლილება წაიშლება და საწყისი სატესტო მონაცემები აღდგება.',()=>{loads=structuredClone(seed);resetDocs();resetDrivers();resetSuite();view=role==='terminal'?'verify':'all';selected=null;resetFilters();notify('სატესტო მონაცემები აღდგა')});$('close').onclick=$('cancel').onclick=()=>$('dialog').close();
$('modalForm').onsubmit=e=>{e.preventDefault();if(modalAction(new FormData(e.target))!==false){save();$('dialog').close();render()}};
$('noticeShortcut').onclick=()=>{view='suite:notices';render();window.scrollTo(0,0)};
$('activeDriver').onchange=()=>{ownDriver=$('activeDriver').value;identityChoice=ownDriver;selected=null;render()};
$('lang').value=language;$('lang').onchange=()=>{setLanguage($('lang').value);render()};
if(location.hash.startsWith('#verify=')){role='terminal';view='verify';verifyInput=decodeURIComponent(location.hash.slice(8));}
render();

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('A-E sites retain valid classifications and support mixed-category bookings',()=>{
 const source=readFileSync(new URL('../app.js',import.meta.url),'utf8')
  .replace(/^import[^\n]*\n/,'').replace(/\nbootstrap\(\);\s*$/,'');
 const appNode={innerHTML:''};
 const document={
  title:'',
  querySelector:query=>query==='#app'?appNode:null,
  querySelectorAll:()=>[],
  createElement:()=>({style:{},remove(){}}),
  body:{append(){}}
 };
 const {
  s,defs,columns,codedSitePackage,sitePackageId,siteMatchesPackage,
  selectedSiteCards,fieldHtml,openForm,formValidate,seededDemoPackages,seededDemoRates,showVal,quoteCampaign,campaignContractData
 }=new Function('localStorage','document','crypto','createClient','window',source+
  '\nreturn {s,defs,columns,codedSitePackage,sitePackageId,siteMatchesPackage,selectedSiteCards,fieldHtml,openForm,formValidate,seededDemoPackages,seededDemoRates,showVal,quoteCampaign,campaignContractData};'
 )({getItem:()=>null,setItem:()=>{}},document,{randomUUID:()=> 'test-uid'},()=>{}, {});
 s.demo=true;s.staff={role:'admin'};
 s.data.packages=seededDemoPackages();s.data.package_rates=seededDemoRates();
 const pkg=letter=>s.data.packages.find(p=>p.code===letter);
 const id=letter=>pkg(letter).id;
 const site=(name,code,packageId,siteType='roadside')=>({id:name,name,code,package_id:packageId,site_type:siteType,governorate:'صلاح الدين',address:'تكريت',active:true});
 s.data.ad_sites=[
  site('siteA','A01',id('A')),
  site('siteB','B-12',id('B')),
  site('siteC','C_03',id('C')),
  site('siteD','D.4',id('D')),
  site('siteE','E/8',id('E'),'rooftop'),
  site('legacyA','A-09',null),
  site('legacyE','E10',null),
  site('notA','ALAM-15',null),
  site('conflict','A-22',id('B')),
 ];
 s.data.customers=[{id:'customer-1',name:'عميل',phone:'07712345678'}];
 assert.equal(codedSitePackage('A01'),'A');
 assert.equal(codedSitePackage('a - 12'),'A');
 assert.equal(codedSitePackage('B-12'),'B');
 assert.equal(codedSitePackage('E/8'),'E');
 assert.equal(codedSitePackage('ALAM-15'),'');
 assert.equal(codedSitePackage('X-03'),'');
 assert.equal(sitePackageId(s.data.ad_sites.find(x=>x.id==='legacyA')),id('A'));
 assert.equal(sitePackageId(s.data.ad_sites.find(x=>x.id==='conflict')),null);
 assert.equal(siteMatchesPackage(s.data.ad_sites.find(x=>x.id==='siteA'),id('B')),false);
 assert.equal(siteMatchesPackage(s.data.ad_sites.find(x=>x.id==='legacyA'),id('A')),true);

 assert.ok(defs.ad_sites.fields.some(f=>f[0]==='package_id'&&f[3]===true));
 assert.ok(columns.ad_sites.some(f=>f[0]==='package_id'));
 assert.match(showVal('ad_sites',s.data.ad_sites[0],'package_id'),/الباقة A/);
 assert.match(showVal('ad_sites',s.data.ad_sites[7],'package_id'),/غير مصنّف/);
 const selected={siteIds:[],table:'campaigns'};
 s.modal=selected;
 for(const letter of ['A','B','C','D','E']){
  const html=selectedSiteCards({package_id:id(letter)});
  assert.match(html,new RegExp('القطع المتاحة للباقة '+letter));
  for(const other of ['A','B','C','D','E']){
   assert.equal(html.includes('data-site-id="site'+other+'"'),true, 'all valid categories remain selectable');
  }
 }
 assert.match(selectedSiteCards({package_id:id('A')}),/data-site-id="legacyA"/);
 assert.doesNotMatch(selectedSiteCards({package_id:id('A')}),/data-site-id="notA"/);
 assert.doesNotMatch(selectedSiteCards({package_id:id('A')}),/data-site-id="conflict"/);
 assert.match(selectedSiteCards({package_id:id('E')}),/data-site-id="legacyE"/);
 assert.match(selectedSiteCards({package_id:''}),/data-site-id="siteA"/);

 s.modal.siteIds=['siteB'];
 assert.match(selectedSiteCards({package_id:id('A')}),/data-site-id="siteB" checked/);

 assert.doesNotThrow(()=>formValidate('ad_sites', {code:'A01',name:'جديدة A',package_id:id('A'),site_type:'roadside'}));
 assert.throws(()=>formValidate('ad_sites',{code:'A01',package_id:id('B'),site_type:'roadside'}),/لا يطابق الباقة/);
 assert.throws(()=>formValidate('ad_sites',{code:'A01',package_id:'',site_type:'roadside'}),/حدد باقة/);
 assert.throws(()=>formValidate('ad_sites',{code:'E-10',package_id:id('E'),site_type:'rooftop'}),/عقار/);

 // A booked site cannot be reclassified as B without correcting the linked campaign.
 s.data.campaigns=[{id:'booked-A',package_id:id('A'),customer_id:'customer-1'}];
 s.data.campaign_sites=[{id:'link-1',campaign_id:'booked-A',site_id:'siteA'}];
 assert.throws(()=>formValidate('ad_sites',{id:'siteA',code:'B-21',package_id:id('B'),site_type:'roadside'}),/مرتبطة بحملة/);
 assert.doesNotThrow(()=>formValidate('ad_sites',{id:'siteA',code:'A01',package_id:id('A'),site_type:'roadside'}));
 s.data.campaigns=[];s.data.campaign_sites=[];

 const campaign={customer_id:'customer-1',package_id:id('A'),start_date:'2026-11-14',months:3,locations:'تكريت',price:280,currency:'USD'};
 assert.doesNotThrow(()=>formValidate('campaigns',campaign));
 s.modal.siteIds=['siteA','legacyA'];
 assert.doesNotThrow(()=>formValidate('campaigns',campaign));
 s.modal.siteIds=['siteE'];
 assert.throws(()=>formValidate('campaigns',campaign),/siteE|E\/8|قياس|القطع/);
 s.data.properties=[{id:'roof',area_m2:10,width_m:2,height_m:5}];
 s.data.ad_sites.find(x=>x.id==='siteE').rooftop_property_id='roof';
 const mixed=['siteA','siteB','siteE'];
 s.modal.siteIds=mixed;
 const q=quoteCampaign({...campaign,quantity:3,ad_faces:2},mixed);
 assert.equal(q.total,280+520+10*3*12);
 assert.equal(q.quantity,3);
 assert.equal(q.area,10);
 assert.equal(quoteCampaign({...campaign,quantity:3,ad_faces:1},mixed).total,140+260+10*3*12);
 assert.equal(quoteCampaign({...campaign,months:1},mixed),null);
 assert.doesNotThrow(()=>formValidate('campaigns',campaign));
 s.modal.siteIds=[];

 // A newly generated contract can only use the selected campaign's exact pieces.
 const cam={id:'cam-A',customer_id:'customer-1',title:'حملة A',package_id:id('A'),
  start_date:'2026-11-14',months:3,quantity:1,locations:'تكريت',price:280,currency:'USD'};
 s.data.campaigns=[cam];
 s.data.campaign_sites=[{campaign_id:cam.id,site_id:'siteA'}];
 const expected={
  campaign_id:cam.id,customer_id:cam.customer_id,package_id:cam.package_id,
  contract_type:'cabin',site_id:'siteA',duration_months:3,rented_area_m2:null,
  start_date:'2026-11-14',end_date:'2027-02-13',amount:280,currency:'USD'
 };
 assert.throws(()=>formValidate('customer_contracts',{...expected,site_id:'siteB'}),/بيانات العقد يجب أن تتطابق/);
 assert.doesNotThrow(()=>formValidate('customer_contracts',expected));
 s.data.campaign_sites.push({campaign_id:cam.id,site_id:'siteB'},{campaign_id:cam.id,site_id:'siteE'});
 const mixedContract=campaignContractData({...cam,quantity:3,price:1160,requested_area_m2:10});
 assert.equal(mixedContract.campaign_sites_snapshot.length,3);
 assert.equal(mixedContract.rented_area_m2,10);
 assert.equal(mixedContract.amount,1160);

 s.modal={table:'customer_contracts'};
 const siteField=defs.customer_contracts.fields.find(f=>f[0]==='site_id');
 const dropdown=fieldHtml(siteField,{package_id:id('A')},{package_id:id('A')});
 assert.match(dropdown,/value="siteA"/);
 assert.match(dropdown,/value="legacyA"/);
 assert.doesNotMatch(dropdown,/value="siteB"/);
 assert.doesNotMatch(dropdown,/value="siteE"/);

 openForm('ad_sites',{id:'legacyA',name:'قديمة',code:'A-09',site_type:'roadside',active:true});
 assert.equal(s.modal.data.package_id,id('A'),'legacy code automatically selects category when site is edited');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/,'').replace(/\nbootstrap\(\);\s*$/,'');
function setup(){
 const app=new Function('localStorage','document','crypto','createClient','window',source+'\nreturn {s,seededDemoPackages,seededDemoRates,packageRate,packageRateValue,packagePriceInput,quoteCampaign,quoteCustomerContract,EXPENSE_CATEGORY_OPTIONS,EXPENSE_CATEGORY_LABELS,EXPENSE_DEPARTMENTS};')({getItem:()=>null,setItem:()=>{}},{},{randomUUID:()=> 'x'},()=>{},{});
 app.s.data.packages=app.seededDemoPackages();app.s.data.package_rates=app.seededDemoRates();app.s.settings.usd_iqd=1650;return app;
}
test('other expense category and board maintenance department are selectable',()=>{
 const a=setup();
 assert.ok(a.EXPENSE_CATEGORY_OPTIONS.includes('other'));
 assert.equal(a.EXPENSE_CATEGORY_LABELS.other,'أخرى');
 assert.deepEqual(a.EXPENSE_DEPARTMENTS.find(([id])=>id==='board_maintenance'),['board_maintenance','قسم صيانة القطع']);
});
test('custom IQD tariff preserves exact entered rate across currencies and quotes',()=>{
 const a=setup(),pkg=a.s.data.packages.find(p=>p.code==='A'),rate=a.packageRate(pkg,3);
 Object.assign(rate,{usd_price:278.79,input_amount:460000,input_currency:'IQD'});
 assert.equal(a.packageRateValue(rate,'IQD'),460000);
 assert.equal(a.packagePriceInput('460000.00','IQD'),'460000');
 assert.equal(a.packagePriceInput('280.00','USD'),'280');
 assert.equal(a.packagePriceInput('12.25','USD'),'12.25');
 assert.equal(a.quoteCampaign({package_id:pkg.id,months:3,quantity:2,currency:'IQD'},[]).total,920000);
 assert.equal(a.quoteCampaign({package_id:pkg.id,months:3,quantity:1,ad_faces:1,currency:'IQD'},[]).total,230000);
 assert.equal(a.quoteCustomerContract({package_id:pkg.id,duration_months:3,currency:'IQD'}).amount,460000);
 a.s.settings.usd_iqd=1600;
 assert.equal(a.packageRateValue(rate,'IQD'),460000);
 assert.equal(a.quoteCampaign({package_id:pkg.id,months:3,quantity:1,currency:'USD'},[]).total,287.5);
});

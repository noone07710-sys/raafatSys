import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/,'').replace(/\nbootstrap\(\);\s*$/,'');
const pdf=readFileSync(new URL('../contract-pdf.js',import.meta.url),'utf8');
test('customer contract derives paid advance and due balance, including old contracts and print FX',()=>{
 const app=new Function('localStorage','document','crypto','createClient','window',source+'\nreturn {s,customerContractPaymentRows,customerContractPdfPayload};')({getItem:()=>null,setItem:()=>{}},{baseURI:'https://example.test/'},{randomUUID:()=> 'x'},()=>{},{});
 const {s}=app;s.settings.usd_iqd=1500;
 s.data.campaigns=[{id:'c',currency:'USD',price:1000,next_payment_due_date:'2027-01-06'}];
 s.data.campaign_payments=[{campaign_id:'c',amount:400,paid_at:'2026-12-06'}];
 const contract={id:'old',campaign_id:'c',amount:1000,currency:'USD'};
 const before=JSON.stringify(s.data.campaign_payments);
 assert.deepEqual(app.customerContractPdfPayload(contract).paymentRows,[
  {label:'الدفعة المقدمة',date:'2026-12-06',amount:400},
  {label:'الدفعة المتبقية',date:'2027-01-06',amount:600}
 ]);
 assert.deepEqual(app.customerContractPaymentRows(contract,{amount:1500000,currency:'IQD'}).map(x=>x.amount),[600000,900000]);
 assert.equal(JSON.stringify(s.data.campaign_payments),before);
 s.data.campaign_payments.push({campaign_id:'c',amount:600,paid_at:'2027-01-06'});
 assert.equal(app.customerContractPaymentRows(contract,contract).at(-1).status,'مسدد بالكامل');
 assert.equal(app.customerContractPaymentRows(contract,contract).some(x=>x.label==='الدفعة المتبقية'),false);
 assert.deepEqual(app.customerContractPaymentRows({...contract,campaign_id:'missing'},contract),[]);
 assert.match(pdf,/painter\.section\('جدول الدفعات المالية'\)/);
});

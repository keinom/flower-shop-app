// Real page rendering with fixture DB boundaries; no credentials or writes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const root = path.resolve(__dirname, '..');
const calls = [];
const flags = {admin:false, customer:false};
const base = {status:'受付',product_name:'季節のアレンジメント',quantity:2,delivery_name:'検証フラワー株式会社',delivery_address:'東京都千代田区 丸の内1-1-1\n検証ビル 営業統括本部 10階',delivery_phone:'03-0000-0000',order_type:'配達',delivery_date:'2026-12-01',delivery_time_start:'09:00:00',delivery_time_end:'10:00:00',shipping_date:null,shipping_deadline:null,total_amount:11000,customers:{id:'customer-1',name:'検証商事株式会社'}};
const rows = [
 {...base,id:'morning'},
 {...base,id:'pickup',order_type:'来店',delivery_name:'検証ご来店のお客様',delivery_time_start:'08:00:00',delivery_time_end:'08:30:00'},
 {...base,id:'long',delivery_name:'検証株式会社 法人営業統括本部\n記念行事ご担当者様',product_name:'お祝いの花束と季節のアレンジメント',order_type:'生け込み',delivery_time_start:null,delivery_time_end:null,customers:null},
 {...base,id:'shipping',order_type:'発送',delivery_name:'検証ギフトのお届け先',delivery_date:'2026-12-03',shipping_date:'2026-12-01',shipping_deadline:'15:00:00'},
 {...base,id:'tomorrow',delivery_name:'翌日の検証注文',delivery_date:'2026-12-02'},
 {...base,id:'cancelled',status:'キャンセル'},
 {...base,id:'history',status:'履歴'},
];
function from(table) {
 const filters=[]; const query={table,filters};calls.push(query);
 const q=new Proxy({}, {get(_t,key){
  if(key==='then')return(resolve,reject)=>{
   let data=rows.filter(row=>filters.every(([op,k,v,w])=>op==='in'?v.includes(row[k]):op==='eq'?row[k]===v:op==='neq'?row[k]!==v:op==='not'&&v==='eq'?row[k]!==w:true));
   return Promise.resolve({data,error:null}).then(resolve,reject);
  };
  return(...args)=>{filters.push([key,...args]);return q;};
 }});return q;
}
const originalLoad=Module._load;
Module._load=function(request,parent,isMain){
 if(request==='@/lib/supabase/server')return{createClient:async()=>({from})};
 if(request==='@/lib/orderStatusUi')return{ORDER_STATUS_UI:flags};
 if(request==='next/link')return{__esModule:true,default:({href,children,...props})=>React.createElement('a',{href,...props},children)};
 if(request==='next/navigation')return{useRouter:()=>({push(){},refresh(){}})};
 if(request==='server-only')return{};
 if(/(^|\/)actions$/.test(request))return new Proxy({},{get:()=>async()=>null});
 return originalLoad.call(this,request.startsWith('@/')?path.join(root,'src',request.slice(2)):request,parent,isMain);
};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,file);
async function render(date='2026-12-01',view='1'){
 calls.length=0;
 const Page=require('../src/app/admin/daily/page.tsx').default;
 return renderToStaticMarkup(await Page({searchParams:Promise.resolve({date,view})}));
}
(async()=>{
 process.env.TZ='Asia/Tokyo';
 let html=await render();
 for(const id of ['morning','pickup','long','shipping'])assert.ok(html.includes(`/admin/orders/${id}`),id);
 for(const id of ['tomorrow','cancelled','history'])assert.ok(!html.includes(`/admin/orders/${id}`),id);
 assert.match(html,/15:00 発送締切/);assert.match(html,/12月3日/);assert.match(html,/09:00〜10:00/);assert.match(html,/時間未定/);
 assert.match(html,/href="\/print\/daily\?date=2026-12-01"/);
 assert.match(html,/date=2026-11-30&amp;view=1/);assert.match(html,/date=2026-12-02&amp;view=1/);
 assert.equal((html.match(/<details/g)||[]).length,3);assert.doesNotMatch(html,/<details[^>]*\bopen|<select/);
 assert.match(html,/東京都千代田区/);assert.match(html,/03-0000-0000/);assert.match(html,/¥11,000/);
 // Priority is category-based even when pickup is earlier than delivery.
 const headings=[...html.matchAll(/<h3[^>]*>(.*?)<span>/g)].map(m=>m[1]);
 assert.deepEqual(headings,['配達','来店','発送','生け込み']);
 const ikebana=html.match(/<article\b[^>]*>[\s\S]*?<\/article>/g).find(article=>article.includes('/admin/orders/long'));
 assert.doesNotMatch(ikebana,/<details|東京都千代田区|03-0000-0000|¥11,000/);
 assert.match(ikebana,/時間未定/);assert.doesNotMatch(ikebana,/お祝いの花束|商品名未入力|×|maps\/search/);assert.match(ikebana,/注文詳細/);
 const articles=()=>html.match(/<article\b[^>]*>[\s\S]*?<\/article>/g);
 const delivery=articles().find(a=>a.includes('/admin/orders/morning'));
 assert.match(delivery,/季節のアレンジメント/);assert.match(delivery,/× 2/);
 const mapLinks=[...delivery.matchAll(/<a[^>]+href="(https:\/\/www\.google\.com\/maps\/search\/[^"]*)"[^>]*>/g)];
 assert.equal(mapLinks.length,2);
 for(const link of mapLinks){
  const url=new URL(link[1].replaceAll('&amp;','&'));
  assert.equal(url.searchParams.get('api'),'1');
  assert.equal(url.searchParams.get('query'),base.delivery_address);
  assert.match(link[0],/target="_blank"/);assert.match(link[0],/rel="noopener noreferrer"/);
 }
 assert.match(delivery.split('<details')[0],/地図 ↗/);
 const preview=process.env.HANACHO_DAILY_PREVIEW_DIR;
 if(preview){fs.mkdirSync(preview,{recursive:true});fs.writeFileSync(path.join(preview,'one.html'),html);}
 html=await render('2026-12-01','2');assert.match(html,/\/admin\/orders\/tomorrow/);assert.equal((html.match(/<details/g)||[]).length,4);
 assert(calls.every(q=>q.filters.some(f=>f[0]==='in'&&f[2].length===2)));
 if(preview)fs.writeFileSync(path.join(preview,'two.html'),html);
 html=await render('2026-12-04');assert.match(html,/この日の予定はありません/);assert.doesNotMatch(html,/<details/);
 if(preview)fs.writeFileSync(path.join(preview,'empty.html'),html);
 html=await render('2026-12-01','unexpected');assert.doesNotMatch(html,/\/admin\/orders\/tomorrow/);assert.equal((html.match(/<details/g)||[]).length,3);
 // No placeholder/quantity for ikebana; no map link for missing addresses.
 const longRow=rows.find(r=>r.id==='long');const product=longRow.product_name;
 longRow.product_name=null;html=await render();
 assert.doesNotMatch(articles().find(a=>a.includes('/admin/orders/long')),/商品名未入力|×/);
 longRow.product_name=product;
 for(const address of [null,'','  \n  ']){
  rows.push({...base,id:'no-address',delivery_address:address});html=await render();
  const row=articles().find(a=>a.includes('/admin/orders/no-address'));
  assert.doesNotMatch(row,/maps\/search|地図 ↗/);assert.match(row,/未登録/);rows.pop();
 }
 rows.push({...base,id:'special-address',delivery_address:' 東京都千代田区1-1 & #2 + 別館\n3階 '});html=await render();
 const special=articles().find(a=>a.includes('/admin/orders/special-address'));
 const specialUrl=new URL(special.match(/href="(https:\/\/www\.google\.com\/maps\/search\/[^"]*)"/)[1].replaceAll('&amp;','&'));
 assert.equal(specialUrl.searchParams.get('query'),rows.at(-1).delivery_address.trim());rows.pop();
 // Missing/future types must not disappear from the daily list.
 rows.push({...base,id:'unclassified',order_type:null},{...base,id:'future-type',order_type:'未分類の区分'});
 html=await render();
 assert.deepEqual([...html.matchAll(/<h3[^>]*>(.*?)<span>/g)].map(m=>m[1]),['配達','来店','発送','その他','生け込み']);
 assert.match(html,/\/admin\/orders\/unclassified/);assert.match(html,/\/admin\/orders\/future-type/);
 assert.equal((html.match(/<article/g)||[]).length,6);
 rows.splice(-2);
 flags.admin=true;html=await render();assert.match(html,/<select/);
 assert.deepEqual(require('../src/lib/orderStatusUi.ts').ORDER_STATUS_UI,{admin:false,customer:false});
 console.log('PASS: category priority, ikebana without products or quantities, encoded map links and empty addresses, missing/future types retained, single/two-day grouping, shipping-date selection, exclusions, dates in JST, collapsed contact details, print link, empty state, optional status UI.');
})().catch(error=>{console.error(error);process.exitCode=1;});

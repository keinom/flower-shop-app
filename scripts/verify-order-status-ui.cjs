/** node scripts/verify-order-status-ui.cjs
 * Render real page trees with fixture data and mocked external boundaries.
 * No DB writes or production credentials. Uses the existing TypeScript compiler.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const root = path.resolve(__dirname, '..');
const originalLoad = Module._load;
const flags = { admin: false, customer: false };
const queries = [];
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
const statuses = ['受付', '完了', 'キャンセル', '履歴'];
const orders = statuses.map((status, i) => ({
  id: `order-${i}`, customer_id:'customer-1', status, order_type:'配達',
  created_at:`${today}T09:00:00+09:00`, delivery_date:today,
  product_name:`Fixture product ${i}`, quantity:1, total_amount:1000,
  delivery_name:'Fixture destination', purpose:null,
  customers:{id:'customer-1',name:'Fixture customer'},
}));
function table(name) {
  const calls=[];const state={table:name,calls};queries.push(state);
  const q=new Proxy({}, {get(_t,key){
    if(key==='then') return (resolve,reject)=>{
      let rows=name==='orders'?orders:name==='customers'?[{id:'customer-1',profile_id:'user-1',name:'Fixture customer'}]:name==='order_status_logs'?[{id:'log-1',old_status:'受付',new_status:'完了',created_at:`${today}T09:00:00+09:00`,profiles:null}]:[];
      for(const [op,k,v,w] of calls) {
        if(op==='eq') rows=rows.filter(row=>row[k]===v);
        if(op==='not'&&v==='eq') rows=rows.filter(row=>row[k]!==w);
      }
      const data=calls.some(c=>c[0]==='single')?(rows[0]??null):rows;
      return Promise.resolve({data,error:null}).then(resolve,reject);
    };
    return (...args)=>{calls.push([key,...args]);return q};
  }});return q;
}
const db={from:table,auth:{getUser:async()=>({data:{user:{id:'user-1'}}})},rpc:async()=>({data:statuses.map(status=>({status,order_count:1}))}),storage:{from:()=>({getPublicUrl:()=>({data:{publicUrl:''}})})}};
Module._load=function(request,parent,isMain){
  if(request==='@/lib/orderStatusUi') return {ORDER_STATUS_UI:flags};
  if(request==='@/lib/supabase/server') return {createClient:async()=>db,getCurrentUserProfile:async()=>({profile:{role:'admin'}})};
  if(request==='next/link') return {__esModule:true,default:({href,children,...props})=>React.createElement('a',{...props,href},children)};
  if(request==='next/navigation') return {useRouter:()=>({push(){},refresh(){}}),useSearchParams:()=>new URLSearchParams('status=受付'),redirect:()=>{throw Error('unexpected redirect')},notFound:()=>{throw Error('unexpected notFound')}};
  if(request==='server-only') return {};
  if(/(^|\/)actions$/.test(request)) return new Proxy({}, {get:()=>async()=>null});
  // Unrelated widgets (photos, payments, file uploads) have their own tests.
  if(request.startsWith('@/components/admin/') && !/OrderSearchForm$|InlineStatusSelect$|DailyViewToggle$|DailyOrderList$/.test(request)) {
    const name=path.basename(request);return {[name]:()=>React.createElement('span',{'data-widget':name})};
  }
  const resolved=request.startsWith('@/')?path.join(root,'src',request.slice(2)):request;
  return originalLoad.call(this,resolved,parent,isMain);
};
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(mod,file)=>{
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText;
  mod._compile(code,file);
};
async function render(file,props={}) {
  queries.length=0;
  const page=require(path.join(root,file)).default;
  const html=renderToStaticMarkup(await page(props));
  if(process.env.HANACHO_UI_PREVIEW_DIR && !flags.admin && !flags.customer) {
    const name=file.replace(/^src\/app\//,'').replace(/[^a-z0-9]/gi,'-')+'.html';
    fs.mkdirSync(process.env.HANACHO_UI_PREVIEW_DIR,{recursive:true});
    fs.writeFileSync(path.join(process.env.HANACHO_UI_PREVIEW_DIR,name),html);
  }
  return html;
}
const params={params:Promise.resolve({id:'order-0'}),searchParams:Promise.resolve({})};
(async()=>{
  const defaults=require('../src/lib/orderStatusUi.ts').ORDER_STATUS_UI;
  assert.deepEqual(defaults,{admin:false,customer:false});
  let html=await render('src/app/admin/page.tsx');
  assert.doesNotMatch(html,/対応中の注文|受付中|期日超過/);
  assert.match(html,/注文を登録/);assert.match(html,/今日の新着注文/);
  for(let i=0;i<4;i++) assert.match(html,new RegExp(`Fixture product ${i}`));
  const todayQuery=queries.find(q=>q.table==='orders');
  assert(todayQuery.calls.some(c=>c[0]==='gte'&&c[1]==='created_at'));
  assert(!todayQuery.calls.some(c=>c[0]==='not'&&c[1]==='status'));
  html=await render('src/app/admin/orders/page.tsx',{searchParams:Promise.resolve({searched:'1',status:'受付'})});
  assert.doesNotMatch(html,/>ステータス<|name="status"|status=/);
  assert(!queries.some(q=>q.calls.some(c=>c[0]==='eq'&&c[1]==='status')));
  html=await render('src/app/admin/daily/page.tsx',{searchParams:Promise.resolve({date:today})});
  assert.doesNotMatch(html,/<select|status=/);
  html=await render('src/app/admin/orders/[id]/page.tsx',params);
  assert.doesNotMatch(html,/新しいステータス|>ステータス<|>変更履歴<|name="new_status"/);
  assert(!queries.some(q=>q.table==='order_status_logs'));
  html=await render('src/app/customer/page.tsx',{searchParams:Promise.resolve({status:'受付'})});
  assert.doesNotMatch(html,/対応中です|status=|>受付<|>完了<|>キャンセル<|>履歴</);
  assert(!queries.some(q=>q.calls.some(c=>c[0]==='eq'&&c[1]==='status')));
  html=await render('src/app/customer/orders/[id]/page.tsx',{...params,searchParams:Promise.resolve({created:'1'})});
  assert.doesNotMatch(html,/ステータス|対応状況の履歴|受付完了|>受付<|>配達中</);
  assert.match(html,/ご注文を受け付けました/);assert.match(html,/注文を編集する/);
  assert(!queries.some(q=>q.table==='order_status_logs'));
  // Restoring staff workflow must not expose progress to customers.
  flags.admin=true;
  html=await render('src/app/admin/page.tsx');assert.match(html,/対応中の注文|受付中/);
  html=await render('src/app/admin/orders/page.tsx',{searchParams:Promise.resolve({searched:'1',status:'受付'})});
  assert.match(html,/>ステータス<|name="status"/);
  assert(queries.some(q=>q.calls.some(c=>c[0]==='eq'&&c[1]==='status')));
  html=await render('src/app/admin/orders/[id]/page.tsx',params);assert.match(html,/name="new_status"/);
  html=await render('src/app/customer/orders/[id]/page.tsx',params);assert.doesNotMatch(html,/現在のステータス|対応状況の履歴/);
  flags.customer=true;
  html=await render('src/app/customer/orders/[id]/page.tsx',params);assert.match(html,/現在のステータス/);
  console.log('PASS: both audiences hidden, legacy filters ignored, all statuses in today registrations, editing rule retained, staff restoration independent of customer visibility.');
})().catch(error=>{console.error(error);process.exitCode=1});

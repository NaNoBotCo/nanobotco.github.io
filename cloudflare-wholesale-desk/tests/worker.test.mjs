import {Script} from 'node:vm';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import worker from '../src/worker.js';

test('Access signatures, D1 conflicts, invoice locks, and static-asset protection',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('../migrations/0001_initial.sql',import.meta.url),'utf8'));
 class Stmt{
  constructor(sql){this.sql=sql;this.args=[]}
  bind(...args){this.args=args;return this}
  first(){return db.prepare(this.sql).get(...this.args)||null}
  run(){const before=Number(db.prepare('SELECT total_changes() AS n').get().n);db.prepare(this.sql).run(...this.args);const after=Number(db.prepare('SELECT total_changes() AS n').get().n);return {meta:{changes:after-before}}}
  all(){return {results:db.prepare(this.sql).all(...this.args)}}
 }
 const keys=await webcrypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk=await webcrypto.subtle.exportKey('jwk',keys.publicKey);jwk.kid='unit-test';
 const oldFetch=globalThis.fetch;
 globalThis.fetch=async url=>{
  if(url==='https://ci-team.cloudflareaccess.com/cdn-cgi/access/certs')return new Response(JSON.stringify({keys:[jwk]}));
  throw Error('Unexpected external fetch '+url);
 };
 const env={DB:{prepare:sql=>new Stmt(sql)},ASSETS:{fetch:async()=>new Response('Shell',{headers:{'content-type':'text/html'}})},ACCESS_TEAM_DOMAIN:'ci-team.cloudflareaccess.com',ACCESS_AUD:'test-audience',AUTHORIZED_EMAILS:'owner@example.com'};
 const b64=v=>Buffer.from(v).toString('base64url');
 const now=Math.floor(Date.now()/1000);
 async function token(email='owner@example.com',more={}){
  const a=b64(JSON.stringify({alg:'RS256',kid:jwk.kid}));
  const b=b64(JSON.stringify({iss:'https://ci-team.cloudflareaccess.com',aud:'test-audience',iat:now-30,exp:now+300,email,...more}));
  const sig=await webcrypto.subtle.sign('RSASSA-PKCS1-v1_5',keys.privateKey,new TextEncoder().encode(a+'.'+b));
  return a+'.'+b+'.'+b64(new Uint8Array(sig));
 }
 const origin='https://desk.test';
 function req(path,options={}){const headers={};
  if(options.token)headers['cf-access-jwt-assertion']=options.token;
  if(options.body){headers.origin=options.origin||origin;headers['content-type']='application/json'}
  return new Request(origin+path,{method:options.method||'GET',headers,body:options.body?JSON.stringify(options.body):undefined});
 }
 async function call(path,options={}){const res=await worker.fetch(req(path,options),env,{});let data;try{data=await res.json()}catch{}return {status:res.status,data};}
 try{
  assert.equal((await call('/api/session')).status,401);
  assert.equal((await call('/')).status,401,'static HTML must be protected');
  assert.equal((await call('/api/session',{token:await token('stranger@example.com')})).status,403);
  assert.equal((await call('/api/session',{token:await token('owner@example.com',{aud:'wrong'})})).status,401);
  assert.equal((await call('/api/session',{token:await token('owner@example.com',{exp:now-1})})).status,401);
  const t=await token();
  assert.equal((await call('/api/session',{token:t})).status,200);
  const init=await call('/api/workspace',{token:t});
  assert.equal(init.status,200);assert.equal(init.data.revision,0);
  const state={version:1,pricing:{wholesaleMOQ:10},settings:{sellerName:'Test'},products:[],customers:[],documents:[],sequences:{}};
  let resp=await call('/api/workspace',{token:t,method:'PUT',body:{revision:0,state}});assert.equal(resp.status,200,JSON.stringify(resp));
  assert.equal(resp.data.revision,1,'audit-trigger writes must not cause a false conflict');
  assert.equal((await call('/api/workspace',{token:t,method:'PUT',body:{revision:0,state}})).status,409);
  assert.equal((await call('/api/workspace',{token:t,method:'PUT',body:{revision:1,state},origin:'https://stranger.test'})).status,403);
  state.products=[{id:'p1',sku:'TR5',moqOverride:''}];
  state.documents=[{id:'doc-1',number:'INV-2026-0001',type:'invoice',status:'issued',salesChannel:'wholesale',currency:'THB',vatEnabled:false,items:[{id:'line-1',qty:10,unitPrice:450,discount:0,productId:'p1'}],payments:[]}];
  resp=await call('/api/workspace',{token:t,method:'PUT',body:{revision:1,state}});assert.equal(resp.status,200,JSON.stringify(resp));
  const modified=structuredClone(state);modified.documents[0].items[0].unitPrice=100;
  assert.equal((await call('/api/workspace',{token:t,method:'PUT',body:{revision:2,state:modified}})).status,409);
  const paid=structuredClone(state);paid.documents[0].payments.push({id:'pay-1',amount:500});
  resp=await call('/api/workspace',{token:t,method:'PUT',body:{revision:2,state:paid}});assert.equal(resp.status,200,JSON.stringify(resp));
  assert.equal((await call('/api/audit',{token:t})).data.entries.length,3);

  // Archive rows are independent of the operational workspace and require Access.
  const ar='/api/supplier-revisions';
  const item={sku:'DEMO-PART',name:'Sample part',spec:'Medium',unit:'piece',packCount:10,costUSDPack:3,costTHBPack:100};
  const source={supplier:'Example supplier',label:'2026-12',rows:[item]};
  assert.equal((await call(ar)).status,401);
  assert.equal((await call(ar,{token:t,method:'POST',body:source,origin:'https://stranger.test'})).status,403);
  assert.equal((await call(ar,{token:t,method:'POST',body:{...source,rows:[item,{...item,sku:'demo-part'}]}})).status,422);
  assert.equal((await call(ar,{token:t,method:'POST',body:{...source,rows:[{...item,costTHBPack:-1}]}})).status,422);
  const inserted=await call(ar,{token:t,method:'POST',body:source});
  assert.equal(inserted.status,201,JSON.stringify(inserted));
  const duplicate=await call(ar,{token:t,method:'POST',body:source});
  assert.equal(duplicate.status,200);assert.equal(duplicate.data.duplicate,true);assert.equal(duplicate.data.id,inserted.data.id);
  assert.equal((await call(ar,{token:t})).data.revisions.length,1);
  assert.deepEqual((await call(ar+'/'+inserted.data.id,{token:t})).data.rows,[item]);
  assert.equal((await call(ar+'/'+inserted.data.id,{token:t,method:'DELETE'})).status,405);
  const changed=await call(ar,{token:t,method:'POST',body:{...source,label:'2027-01',rows:[{...item,costTHBPack:120}]}});
  assert.equal(changed.status,201);assert.notEqual(changed.data.id,inserted.data.id);
  assert.equal((await call(ar,{token:t})).data.revisions.length,2);
  assert.equal((await call('/api/workspace',{token:t})).data.revision,3);
  assert.deepEqual((await call('/api/workspace',{token:t})).data.state,paid);

  const protectedAsset=await worker.fetch(req('/',{token:t}),env,{});
  assert.equal(protectedAsset.status,200);
  assert.equal(protectedAsset.headers.get('cache-control'),'no-store');
  const misconfigured={...env,ACCESS_AUD:'CHANGE_ME'};
  assert.equal((await worker.fetch(req('/',{token:t}),misconfigured,{})).status,503,'misconfigured Access fails closed');
 }finally{globalThis.fetch=oldFetch;db.close()}
});

test('embedded browser scripts parse',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)){
  if(match[1].trim())new Script(match[1],{filename:'index.html inline script'});
 }
});


test('customer history uses only actual issued invoice snapshots',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const start=html.indexOf('function historicalInvoiceLines('),end=html.indexOf('function invoiceHistoryTable(',start);
 assert.ok(start>=0&&end>start);
 const history=new Script(html.slice(start,end)+';historicalInvoiceLines').runInNewContext();
 const doc={id:'one',customerId:'c1',status:'issued',type:'invoice',number:'INV-2026-0001',issueDate:'2026-10-01',currency:'THB',items:[{sku:'SAMPLE',description:'Sample part',unit:'piece',qty:10,unitPrice:100,discount:10}]};
 const later={...doc,id:'two',issueDate:'2026-12-01',number:'INV-2026-0002',currency:'USD',items:[{...doc.items[0],unitPrice:5}]};
 const docs=[doc,later,{...doc,status:'void'},{...doc,status:'draft'},{...doc,type:'quote'},{...doc,customerId:'c2'}];
 const snapshot=JSON.stringify(docs),rows=history(docs,'c1');
 assert.equal(rows.length,2);assert.equal(rows[0].documentId,'two');
 assert.equal(rows[0].currency,'USD');assert.equal(rows[1].currency,'THB');
 assert.equal(rows[1].unitPrice,100);assert.equal(rows[1].amount,900);
 assert.equal(JSON.stringify(docs),snapshot);assert.equal(history(docs,'').length,0);
 assert.equal(history([{...doc,items:[{...doc.items[0],unitPrice:null}]}],'c1')[0].amount,null);
});

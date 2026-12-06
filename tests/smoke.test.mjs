import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import mysql from 'mysql2/promise';
import sharp from 'sharp';
const root = new URL('../', import.meta.url);
const base = process.env.TEST_BASE_URL ?? 'http://localhost:3100';
const menu = JSON.parse(await readFile(new URL('db/menu.json', root), 'utf8'));
let cookie = '';
async function api(path, status, options = {}) {
  const r = await fetch(base + path, {...options, headers: {...options.headers, ...(cookie ? {cookie} : {})}});
  const body = await r.json();
  assert.equal(r.status, status, JSON.stringify(body));
  return body;
}
function payload(method, body) { return {method,headers:{'content-type':'application/json'},body:JSON.stringify(body)}; }
test('vendor routes reject anonymous and wrong-PIN callers, then accept the PIN', async () => {
  assert.ok(process.env.VENDOR_PIN, 'VENDOR_PIN must be set');
  await api('/api/orders',401);
  await api('/api/orders/1/status',401,payload('PATCH',{status:'Preparing'}));
  const page = await fetch(base+'/vendor'); const html = await page.text();
  assert.ok(html.includes('PIN') && !html.includes('count-grid'));
  await api('/api/vendor/login',401,payload('POST',{pin:'definitely-wrong-pin'}));
  const login = await fetch(base+'/api/vendor/login',payload('POST',{pin:process.env.VENDOR_PIN}));
  assert.equal(login.status,200);
  cookie = login.headers.getSetCookie()[0].split(';')[0];
  assert.match(login.headers.getSetCookie()[0],/HttpOnly/);
  await api('/api/orders',200);
});
test('vendor token expiry is enforced on the server and logout clears the cookie', async () => {
  const {createHmac} = await import('node:crypto');
  const mk = exp => `${exp}.${createHmac('sha256',process.env.VENDOR_SESSION_SECRET).update('vendor-session-v2:'+exp).digest('hex')}`;
  const get = token => fetch(base+'/api/orders',{headers:{cookie:'food020_vendor='+token}}).then(r=>r.status);
  const now = Math.floor(Date.now()/1000);
  assert.equal(await get(mk(now+600)),200);
  assert.equal(await get(mk(now-10)),401);
  assert.equal(await get(mk(now+600).replace(/.$/,c=>c==='0'?'1':'0')),401);
  assert.equal(await get(String(now+600)+'.deadbeef'),401);
  const out = await fetch(base+'/api/vendor/login',{method:'DELETE'});
  assert.equal(out.status,200); assert.match(out.headers.getSetCookie()[0],/Max-Age=0/);
});
test('all 12 menu images are real square PNGs and are served', async () => {
  const files = await readdir(new URL('public/images/foods/',root));
  assert.deepEqual(files.sort(), menu.map(food=>food[3].split('/').pop()).sort());
  for (const [,,,path] of menu) {
    const {width,height,format} = await sharp(await readFile(new URL('public'+path,root))).metadata();
    assert.equal(format,'png'); assert.equal(width,height);
    assert.equal((await fetch(base+path,{method:'HEAD'})).status,200);
  }
});
test('Thai customer, tracking and vendor pages respond', async () => {
  for (const [path,text] of [['/','ครัวป้าศรีหน้ามอ'],['/vendor','หน้าจอครัว'],['/order/Q-001','ติดตามออเดอร์']]) {
    const r = await fetch(base+path,{headers:cookie?{cookie}:{}}); assert.equal(r.status,200); assert.ok((await r.text()).includes(text));
  }
});
test('real DB checkout, tracker and kitchen status workflow', async () => {
  const list = await api('/api/foods',200);
  assert.equal(list.length,12);
  const drinks = await api('/api/foods?category='+encodeURIComponent('เครื่องดื่ม'),200);
  assert.equal(drinks.length,3);
  await api('/api/orders',400,payload('POST',{customer_name:'',items:[]}));
  await api('/api/orders',400,payload('POST',{customer_name:'Demo',items:[{food_id:2147483647,quantity:1}]}));
  let order;
  const customer_name = 'ทดสอบระบบ '+ crypto.randomUUID();
  try {
    order = await api('/api/orders',201,payload('POST',{customer_name,items:[{food_id:list[0].id, quantity:2, unit_price:1}]}));
    assert.match(order.order_code,/^Q-\d{3,}$/);
    const path = '/api/orders/'+order.order_code;
    const statusPath = '/api/orders/'+order.id+'/status';
    const pending = await api(path,200);
    assert.equal(pending.status,'Pending'); assert.equal(pending.total_price,Number(list[0].price)*2); assert.equal(pending.items[0].quantity,2);
    const {counts, orders} = await api('/api/orders',200);
    assert.ok(counts.Pending >= 1); assert.equal(orders.find(o=>o.id===order.id).customer_name,customer_name);
    await api(statusPath,400,payload('PATCH',{status:'Ready'}));
    const attempts = await Promise.all([1,2].map(()=>fetch(base+statusPath,{...payload('PATCH',{status:'Preparing'}),headers:{'content-type':'application/json',cookie}})));
    assert.deepEqual(attempts.map(r=>r.status).sort(),[200,400]);
    await api(statusPath,400,payload('PATCH',{status:'Pending'}));
    await api(statusPath,200,payload('PATCH',{status:'Ready'}));
    await api(statusPath,200,payload('PATCH',{status:'Completed'}));
    assert.equal((await api(path,200)).status,'Completed');
    await api(statusPath,400,payload('PATCH',{status:'Ready'}));
  } finally {
    if (order?.id) {
      const db=await mysql.createConnection({host:process.env.DB_HOST,port:Number(process.env.DB_PORT),user:process.env.DB_USER,database:process.env.DB_NAME,password:process.env.DB_PASSWORD});
      try { await db.execute('DELETE FROM orders_020_tb WHERE id = ? AND customer_name = ?', [order.id,customer_name]); } finally { await db.end(); }
    }
  }
});

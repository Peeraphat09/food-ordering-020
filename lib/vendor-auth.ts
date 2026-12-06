import {createHmac,timingSafeEqual} from 'node:crypto';
export const VENDOR_COOKIE = 'food020_vendor';
export const vendorCookieMaxAge = 60*60*12;
function hmac(key:string,data:string) { return createHmac('sha256',key).update(data).digest('hex'); }
function safeEqual(a:string,b:string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x,y);
}
const secret = () => process.env.VENDOR_SESSION_SECRET ?? '';
/** Fails closed: needs both VENDOR_PIN (>=4 chars) and a separate VENDOR_SESSION_SECRET (>=16 chars). */
export function pinConfigured() { return (process.env.VENDOR_PIN ?? '').length >= 4 && secret().length >= 16; }
export function checkPin(pin:unknown) {
  return pinConfigured() && typeof pin === 'string' && safeEqual(hmac('pin-check',pin),hmac('pin-check',process.env.VENDOR_PIN ?? ''));
}
/** Token = "<expiryUnixSeconds>.<hmac(secret, expiry)>"; expiry is checked on the server every time. */
export function issueToken(now = Date.now()) {
  const exp = String(Math.floor(now/1000)+vendorCookieMaxAge);
  return `${exp}.${hmac(secret(),'vendor-session-v2:'+exp)}`;
}
export function validToken(token:string|undefined|null, now = Date.now()) {
  if (!pinConfigured() || !token) return false;
  const [exp,sig,...rest] = token.split('.');
  if (rest.length || !exp || !sig || !/^\d{1,12}$/.test(exp) || Number(exp) <= now/1000) return false;
  return safeEqual(sig,hmac(secret(),'vendor-session-v2:'+exp));
}
export function cookieFrom(request:Request) {
  const match = (request.headers.get('cookie') ?? '').split(/;\s*/).find(part=>part.startsWith(VENDOR_COOKIE+'='));
  return match?.slice(VENDOR_COOKIE.length+1);
}
/** For route handlers: a 401 Response when the caller is not the vendor, otherwise null. */
export function requireVendor(request:Request) {
  return validToken(cookieFrom(request)) ? null : Response.json({error:'กรุณาเข้าสู่ระบบหน้าจอครัว'},{status:401,headers:{'Cache-Control':'no-store'}});
}

import {json} from '@/lib/api';
import {VENDOR_COOKIE,checkPin,pinConfigured,issueToken,vendorCookieMaxAge} from '@/lib/vendor-auth';
const fails = new Map<string,{n:number;until:number}>();
function who(request:Request) { return request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'; }
export async function POST(request:Request) {
  if (!pinConfigured()) return json({error:'ยังไม่ได้ตั้งค่า VENDOR_PIN บนเซิร์ฟเวอร์'},503);
  const key = who(request), now = Date.now(), state = fails.get(key);
  if (state && state.until > now) return json({error:'ลองผิดหลายครั้ง กรุณารอสักครู่'},429);
  const body = await request.json().catch(()=>null);
  if (!checkPin(body?.pin)) {
    const n = (state?.n ?? 0)+1;
    fails.set(key,{n,until:n>=5?now+60_000:0});
    if (fails.size > 1000) fails.clear();
    return json({error:'PIN ไม่ถูกต้อง'},401);
  }
  fails.delete(key);
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const response = json({ok:true});
  response.headers.append('Set-Cookie',`${VENDOR_COOKIE}=${issueToken()}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${vendorCookieMaxAge}${secure}`);
  return response;
}
export async function DELETE() {
  const response = json({ok:true});
  response.headers.append('Set-Cookie',`${VENDOR_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
  return response;
}

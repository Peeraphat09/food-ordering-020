"use client";
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {Lock} from 'lucide-react';
import {request} from '@/lib/client';
export default function VendorLogin({configured}:{configured:boolean}) {
  const router = useRouter();
  const [pin,setPin] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy||!pin) return;
    setBusy(true); setError('');
    try { await request('/api/vendor/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin})}); router.refresh(); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return <main className="wrap page-content"><form onSubmit={submit} className="order-card" style={{maxWidth:420,margin:'2rem auto'}}>
    <p className="eyebrow">CAMPUS KITCHEN · 020</p><h1 style={{fontSize:'2rem'}}><Lock size={26}/> เข้าสู่หน้าจอครัว</h1>
    {!configured&&<p className="notice" role="alert">ยังไม่ได้ตั้งค่า VENDOR_PIN บนเซิร์ฟเวอร์</p>}
    <label htmlFor="pin" style={{display:'block',marginTop:'1rem'}}>PIN ของร้าน</label>
    <input id="pin" type="password" inputMode="numeric" autoComplete="current-password" value={pin} onChange={e=>setPin(e.target.value)} disabled={busy||!configured} style={{width:'100%',margin:'.4rem 0 .85rem',padding:'.75rem',borderRadius:'.65rem',border:'1px solid var(--line)',background:'#111827',color:'inherit'}}/>
    {error&&<p className="notice" role="alert">{error}</p>}
    <button className="primary full" disabled={busy||!pin||!configured}>{busy?'กำลังตรวจสอบ…':'เข้าสู่ระบบ'}</button>
  </form></main>;
}

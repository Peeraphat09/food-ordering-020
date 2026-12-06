"use client";
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowRight,Clock3,LogOut} from 'lucide-react';
import {request,usePoll} from '@/lib/client';
import {nextStatus,statuses,type Status} from '@/lib/rules';
import {baht,statusText,type Order,type OrderList} from '@/lib/types';
const sessionExpired='กรุณาเข้าสู่ระบบหน้าจอครัว';
const action:Record<Status,string>={Pending:'',Preparing:'เริ่มปรุง',Ready:'แจ้งพร้อมรับ',Completed:'ส่งอาหารแล้ว'};
export default function Vendor() {
  const [filter,setFilter]=useState<'All'|Status>('All');
  const [revision,refresh]=useState(0);
  const [busy,setBusy]=useState<number|null>(null);
  const [failed,setFailed]=useState('');
  const router=useRouter();
  const {data,error}=usePoll<OrderList>('/api/orders',revision);
  useEffect(()=>{if(error===sessionExpired) router.refresh();},[error,router]);
  async function logout() {
    try { await request('/api/vendor/login',{method:'DELETE'}); } finally { router.refresh(); }
  }
  async function update(order:Order,status:Status) {
    setBusy(order.id); setFailed('');
    try {
      await request(`/api/orders/${order.id}/status`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})});
    } catch (e) { const m=(e as Error).message; setFailed(m); if(m===sessionExpired) router.refresh(); }
    finally { refresh(n=>n+1); setBusy(null); }
  }
  const orders=data?.orders.filter(order=>filter==='All'||order.status===filter);
  return <main className="wrap page-content"><div className="section-head kitchen-title"><div><p className="eyebrow">CAMPUS KITCHEN · 020</p><h1>หน้าจอครัว</h1></div><div style={{display:'flex',gap:'.75rem',alignItems:'center',flexWrap:'wrap'}}><p className="refresh"><Clock3 size={16}/> อัปเดตทุก 4 วินาที</p><button className="primary" onClick={logout}><LogOut size={16}/> ออกจากระบบ</button></div></div>
    <div className="count-grid">{statuses.map(s=><button key={s} className={`count-card ${s}`} aria-pressed={filter===s} onClick={()=>setFilter(s)}><span>{statusText[s]}</span><strong>{data?.counts[s]??'—'}</strong></button>)}</div>
    <div className="tabs" aria-label="กรองตามสถานะ">{(['All',...statuses] as const).map(s=><button key={s} className={filter===s?'selected':''} aria-pressed={filter===s} onClick={()=>setFilter(s)}>{s==='All'?'ทั้งหมด':statusText[s]}</button>)}</div>
    {(error||failed)&&<p className="notice" role="alert">{failed||error}</p>}{!error&&!data&&<p role="status">กำลังโหลดออเดอร์…</p>}{orders?.length===0&&<p>ไม่มีออเดอร์ในสถานะนี้</p>}
    <div className="order-grid">{orders?.map(order=>{
      const elapsed=Math.max(0,((order.status==='Completed'?Date.parse(order.updated_at):Date.now())-Date.parse(order.created_at))/1000);
      const next=nextStatus(order.status);
      return <article key={order.id} className="order-card"><div className="section-head"><h2>{order.order_code}</h2><span className={`pill wait-${elapsed<300?'green':elapsed<=600?'amber':'red'}`}><Clock3 size={15}/> {Math.floor(elapsed/60)}:{String(Math.floor(elapsed%60)).padStart(2,'0')}</span></div>
      <p>{order.customer_name} · {statusText[order.status]}</p><ul className="item-list">{order.items.map(item=><li key={item.food_id}><span>{item.food_name}</span><strong>× {item.quantity}</strong></li>)}</ul><div className="section-head cart-total"><span>ยอดรวม</span><strong>{baht(order.total_price)}</strong></div>
      {next&&<button className="primary full" disabled={busy!==null} onClick={()=>update(order,next)}>{busy===order.id?'กำลังอัปเดต…':action[next]} <ArrowRight size={18}/></button>}</article>;
    })}</div></main>;
}

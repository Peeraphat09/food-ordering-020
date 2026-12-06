"use client";
import {useEffect,useRef,useState,type FormEvent} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowRight,Clock3,Minus,Plus,ShoppingBag,Trash2,X} from 'lucide-react';
import {latestKey,request,usePoll} from '@/lib/client';
import {baht,type Food} from '@/lib/types';
const categories=['ทั้งหมด','จานเดียว','เมนูเส้น','กับข้าว','เครื่องดื่ม'];
export default function Customer() {
  const [cat,setCat] = useState('ทั้งหมด');
  const [cart,setCart] = useState<Record<number,number>>({});
  const [name,setName] = useState('');
  const [latest,setLatest] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const router = useRouter();
  const drawer = useRef<HTMLDialogElement>(null);
  const {data:foods,error:menuError} = usePoll<Food[]>('/api/foods');
  const visible = foods?.filter(food=>cat==='ทั้งหมด'||food.category===cat);
  const lines = (foods??[]).filter(food=>cart[food.id]>0);
  const total = lines.reduce((sum,food)=>sum+Math.round(food.price*100)*cart[food.id],0)/100;
  const qty = lines.reduce((sum,food)=>sum+cart[food.id],0);
  useEffect(()=>{try { setLatest(localStorage.getItem(latestKey)??''); } catch {}},[]);
  function change(id:number,delta:number) {
    setCart(previous=>({...previous,[id]:delta===0?0:Math.min(99,Math.max(0,(previous[id]??0)+delta))}));
  }
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy||!qty||!name.trim()) return;
    setBusy(true); setError('');
    try {
      const order=await request<{order_code:string}>('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customer_name:name,items:lines.map(food=>({food_id:food.id,quantity:cart[food.id]}))})});
      try { localStorage.setItem(latestKey,order.order_code); } catch {}
      router.push(`/order/${order.order_code}`);
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }
  return <main className="wrap page-content">
    <section className="hero"><div><p className="eyebrow">CAMPUS CANTEEN · 020</p><h1>หิวแล้วใช่ไหม?<br/><span>ป้าศรีจัดให้!</span></h1><p>เมนูตามสั่งหน้ามอ เลือกจานโปรดแล้วติดตามคิวได้เลย</p>{latest&&<Link className="latest" href={`/order/${latest}`}><Clock3 size={17}/> ติดตามออเดอร์ล่าสุด {latest} <ArrowRight size={16}/></Link>}</div><span className="hero-art" aria-hidden="true">🍳</span></section>
    <section aria-labelledby="menu-title" className="menu"><div className="section-head"><div><p className="eyebrow">เลือกจานโปรด</p><h2 id="menu-title">เมนูวันนี้</h2></div><button className="primary" onClick={()=>drawer.current?.showModal()}><ShoppingBag size={18}/> ตะกร้า ({qty})</button></div>
    <div className="tabs" aria-label="หมวดหมู่">{categories.map(item=><button key={item} className={cat===item?'selected':''} aria-pressed={cat===item} onClick={()=>setCat(item)}>{item}</button>)}</div>
    {menuError&&<p className="notice" role="status">{menuError}</p>}
    {!menuError&&!foods&&<p role="status">กำลังโหลดเมนู…</p>}
    {visible?.length===0&&<p>ยังไม่มีอาหารในหมวดนี้</p>}
    <div className="food-grid">{visible?.map(food=><article className="food-card" key={food.id}><div className="food-photo"><Image src={food.image_url} alt={food.name} fill sizes="(max-width: 560px) 48vw, (max-width: 900px) 33vw, 280px"/>{food.badge&&<span className="badge">{food.badge}</span>}</div><div className="food-info"><span className="category">{food.category}</span><h3>{food.name}</h3><div className="price-row"><strong>{baht(food.price)}</strong><button className="square" aria-label={`เพิ่ม ${food.name} ลงตะกร้า`} onClick={()=>change(food.id,1)} disabled={cart[food.id]>=99}><Plus size={21}/></button></div></div></article>)}</div></section>
    <dialog ref={drawer} className="drawer" aria-labelledby="cart-title" onCancel={e=>{if(busy) e.preventDefault();}}><div className="section-head"><h2 id="cart-title">ตะกร้าของคุณ</h2><button className="square subtle" aria-label="ปิดตะกร้า" disabled={busy} onClick={()=>drawer.current?.close()}><X/></button></div>
    <form onSubmit={submit}><div className="cart-lines">{!qty&&<p>ยังไม่มีอาหารในตะกร้า</p>}{lines.map(food=><div className="cart-line" key={food.id}><div><strong>{food.name}</strong><p>{baht(food.price*cart[food.id])}</p></div><div className="qty"><button type="button" disabled={busy} aria-label={`ลดจำนวน ${food.name}`} onClick={()=>change(food.id,-1)}><Minus size={16}/></button><b>{cart[food.id]}</b><button type="button" disabled={busy||cart[food.id]>=99} aria-label={`เพิ่มจำนวน ${food.name}`} onClick={()=>change(food.id,1)}><Plus size={16}/></button><button type="button" disabled={busy} aria-label={`นำ ${food.name} ออก`} onClick={()=>change(food.id,0)}><Trash2 size={16}/></button></div></div>)}</div>
    <div className="section-head cart-total"><strong>ยอดรวม</strong><strong>{baht(total)}</strong></div><label htmlFor="name">ชื่อสำหรับเรียกรับอาหาร</label><input id="name" value={name} onChange={e=>setName(e.target.value)} placeholder="เช่น มะลิ" autoComplete="given-name" maxLength={100} required disabled={busy}/>{error&&<p className="notice" role="alert">{error}</p>}<button className="primary full" disabled={busy||!qty||!name.trim()}>{busy?'กำลังส่งออเดอร์…':'ยืนยันสั่งอาหาร'} <ArrowRight size={18}/></button></form></dialog></main>;
}

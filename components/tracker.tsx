"use client";
import Link from 'next/link';
import {Check,ChevronLeft,Clock3} from 'lucide-react';
import {usePoll} from '@/lib/client';
import {statuses} from '@/lib/rules';
import {baht,statusText,type TrackerOrder} from '@/lib/types';
export default function Tracker({code}:{code:string}) {
  const {data:order,error}=usePoll<TrackerOrder>(`/api/orders/${encodeURIComponent(code)}`);
  const phase=order?statuses.indexOf(order.status):-1;
  return <main className="wrap track-wrap"><Link href="/" className="back"><ChevronLeft size={19}/> กลับไปที่เมนู</Link><article className={`tracker ${order?.status==='Ready'?'is-ready':''}`}><p className="eyebrow">ติดตามออเดอร์</p><h1>{code}</h1>
    {!order&&!error&&<p role="status">กำลังค้นหาออเดอร์…</p>}{error&&<p className="notice" role="status">{error}</p>}
    {order&&<><p className="current-status" role="status">{order.status==='Ready'?'อาหารพร้อมแล้ว! รับได้ที่หน้าร้าน':statusText[order.status]}</p><ol className="stepper">{statuses.map((status,i)=><li key={status} className={i<=phase?'done':''} aria-current={i===phase?'step':undefined}><span>{i<phase?<Check size={19}/>:i+1}</span>{statusText[status]}</li>)}</ol>
    <h2>รายการอาหาร</h2><ul className="item-list">{order.items.map(item=><li key={item.food_id}><span>{item.food_name} × {item.quantity}</span><span>{baht(item.unit_price*item.quantity)}</span></li>)}</ul><div className="section-head cart-total"><strong>ยอดรวม</strong><strong>{baht(order.total_price)}</strong></div></>}
    <p className="refresh"><Clock3 size={16}/> อัปเดตทุก 4 วินาที</p></article></main>;
}

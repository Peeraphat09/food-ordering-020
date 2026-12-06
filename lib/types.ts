import type { Status } from './rules';
export type Food = {id:number;name:string;category:string;price:number;image_url:string;badge:string|null};
export type Item = { food_id:number; food_name:string; unit_price:number; quantity:number };
export type Order = { id:number; order_code:string; customer_name:string; status:Status; total_price:number; created_at:string; updated_at:string; items:Item[] };
export type TrackerOrder = Omit<Order,'customer_name'|'id'>;
export type OrderList = {orders:Order[];counts:Record<Status,number>};
export const statusText:Record<Status,string> = {Pending:'รับออเดอร์แล้ว',Preparing:'กำลังปรุง',Ready:'พร้อมรับ',Completed:'รับอาหารแล้ว'};
export const baht = (value:number) => '฿'+new Intl.NumberFormat('th-TH',{maximumFractionDigits:2}).format(value);

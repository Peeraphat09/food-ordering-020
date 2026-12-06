import type { RowDataPacket } from 'mysql2/promise';
import { db } from './db';
import type { Order } from './types';
interface JoinedOrder extends Omit<Order,'items'|'total_price'>, RowDataPacket {
  total_price:string; food_id:number|null; food_name:string; unit_price:string; quantity:number;
}
export const ORDER_WINDOW_HOURS = 24;
export const ORDER_LIMIT = 200;
/** With a code: that one order. Without: newest ORDER_LIMIT orders from the last ORDER_WINDOW_HOURS hours. */
export async function readOrders(code?:string) {
  const [rows] = await db().execute<JoinedOrder[]>(`SELECT o.id,o.order_code,o.customer_name,o.status,o.total_price,o.created_at,o.updated_at,i.food_id,i.food_name,i.unit_price,i.quantity
    FROM (SELECT * FROM orders_020_tb ${code ? 'WHERE order_code = ?' : `WHERE created_at >= NOW() - INTERVAL ${ORDER_WINDOW_HOURS} HOUR ORDER BY id DESC LIMIT ${ORDER_LIMIT}`}) o
    LEFT JOIN order_items_020_tb i ON i.order_id=o.id ORDER BY o.id DESC,i.id`,code?[code]:[]);
  const orders = new Map<number,Order>();
  for (const row of rows) {
    let order = orders.get(row.id);
    if (!order) {
      const {id,order_code,customer_name,status,total_price,created_at,updated_at} = row;
      order = {id,order_code,customer_name,status,total_price:Number(total_price),created_at,updated_at,items:[]};
      orders.set(id,order);
    }
    if (row.food_id !== null) order.items.push({food_id:row.food_id,food_name:row.food_name,unit_price:Number(row.unit_price),quantity:row.quantity});
  }
  return [...orders.values()];
}

import {randomUUID} from 'node:crypto';
import type {RowDataPacket,ResultSetHeader} from 'mysql2/promise';
import {transaction} from '@/lib/db';
import {json,unavailable} from '@/lib/api';
import {readOrders} from '@/lib/orders';
import {requireVendor} from '@/lib/vendor-auth';
import {parseOrder,lineCents,queueCode} from '@/lib/rules';
interface PriceRow extends RowDataPacket { id:number; name:string; price:string }
export async function GET(request:Request) {
  const denied = requireVendor(request);
  if (denied) return denied;
  try {
    const orders = await readOrders();
    const counts = {Pending:0,Preparing:0,Ready:0,Completed:0};
    for (const order of orders) counts[order.status]++;
    return json({orders,counts});
  } catch (error) { return unavailable(error); }
}
export async function POST(request:Request) {
  const input = parseOrder(await request.json().catch(()=>null));
  if (!input) return json({error:'กรุณาระบุชื่อและจำนวนอาหารให้ถูกต้อง'},400);
  try {
    const order = await transaction(async conn=>{
      const ids = input.items.map(item=>item.food_id);
      const [foods] = await conn.execute<PriceRow[]>(`SELECT id,name,price FROM foods_020_tb WHERE is_available=1 AND id IN (${ids.map(()=>'?').join(',')})`,ids);
      if (foods.length !== ids.length) return null;
      const menu = new Map(foods.map(food=>[food.id,food]));
      const total = input.items.reduce((sum,item)=>sum+lineCents(menu.get(item.food_id)!.price,item.quantity),0);
      if (total > 9999999999) return null;
      const [result] = await conn.execute<ResultSetHeader>('INSERT INTO orders_020_tb (order_code,customer_name,total_price) VALUES (?,?,?)',[`X-${randomUUID().replaceAll('-','').slice(0,18)}`,input.customer_name,(total/100).toFixed(2)]);
      const order_code = queueCode(result.insertId);
      await conn.execute('UPDATE orders_020_tb SET order_code=? WHERE id=?',[order_code,result.insertId]);
      for (const {food_id,quantity} of input.items) {
        const food = menu.get(food_id)!;
        await conn.execute('INSERT INTO order_items_020_tb (order_id,food_id,food_name,unit_price,quantity) VALUES (?,?,?,?,?)',[result.insertId,food_id,food.name,food.price,quantity]);
      }
      return {id:result.insertId,order_code,status:'Pending',total_price:total/100};
    });
    return order ? json(order,201) : json({error:'มีอาหารที่ไม่พร้อมขาย หรือยอดรวมเกินกำหนด'},400);
  } catch (error) { return unavailable(error); }
}

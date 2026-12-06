import {json,unavailable} from '@/lib/api';
import {readOrders} from '@/lib/orders';
export async function GET(_:Request,{params}:{params:Promise<{ref:string}>}) {
  const {ref} = await params;
  if (!/^Q-\d{3,10}$/.test(ref)) return json({error:'ไม่พบออเดอร์'},404);
  try {
    const [order] = await readOrders(ref);
    if (!order) return json({error:'ไม่พบออเดอร์'},404);
    const {order_code,status,total_price,created_at,updated_at,items} = order;
    return json({order_code,status,total_price,created_at,updated_at,items});
  } catch (error) { return unavailable(error); }
}

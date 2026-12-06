import type {RowDataPacket} from 'mysql2/promise';
import {json,unavailable} from '@/lib/api';
import {transaction} from '@/lib/db';
import {requireVendor} from '@/lib/vendor-auth';
import {canTransition,type Status} from '@/lib/rules';
interface StatusRow extends RowDataPacket { status:Status }
export async function PATCH(request:Request,{params}:{params:Promise<{ref:string}>}) {
  const denied = requireVendor(request);
  if (denied) return denied;
  const {ref} = await params;
  const id = Number(ref);
  const body = await request.json().catch(()=>null);
  const status:unknown = body?.status;
  if (!/^[1-9]\d{0,9}$/.test(ref) || id > 2147483647 || typeof status !== 'string') return json({error:'ข้อมูลสถานะไม่ถูกต้อง'},400);
  try {
    const result = await transaction(async conn => {
      const [[order]] = await conn.execute<StatusRow[]>('SELECT status FROM orders_020_tb WHERE id=? FOR UPDATE',[id]);
      if (!order) return 'missing';
      if (!canTransition(order.status,status)) return 'invalid';
      await conn.execute('UPDATE orders_020_tb SET status=? WHERE id=?',[status,id]);
      return 'ok';
    });
    if (result === 'missing') return json({error:'ไม่พบออเดอร์'},404);
    if (result === 'invalid') return json({error:'เปลี่ยนได้เฉพาะสถานะถัดไป'},400);
    return json({id,status});
  } catch (error) { return unavailable(error); }
}

import type {RowDataPacket} from 'mysql2/promise';
import {db} from '@/lib/db';
import {json,unavailable} from '@/lib/api';
import type {Food} from '@/lib/types';
interface FoodRow extends Omit<Food,'price'>, RowDataPacket {price:string}
export async function GET(request: Request) {
  const category = new URL(request.url).searchParams.get('category');
  try {
    const [rows] = await db().execute<FoodRow[]>(`SELECT id,name,category,price,image_url,badge FROM foods_020_tb WHERE is_available=1${category?' AND category=?':''} ORDER BY id`, category?[category]:[]);
    return json(rows.map(food=>({...food,price:Number(food.price)})));
  } catch (error) { return unavailable(error); }
}

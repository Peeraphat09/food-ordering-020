export const statuses = ['Pending', 'Preparing', 'Ready', 'Completed'] as const;
export type Status = typeof statuses[number];
export function nextStatus(current: Status) { return statuses[statuses.indexOf(current) + 1]; }
export function canTransition(current: Status, target: unknown) { return typeof target === 'string' && nextStatus(current) === target; }
export function queueCode(id: number) { return `Q-${String(id).padStart(3,'0')}`; }
export function lineCents(price: string | number, quantity: number) { return Math.round(Number(price) * 100) * quantity; }
function isRecord(value: unknown): value is Record<string, unknown> { return value !== null && typeof value === 'object'; }
export function parseOrder(value: unknown) {
  if (!isRecord(value) || typeof value.customer_name !== 'string' || !Array.isArray(value.items) || value.items.length < 1 || value.items.length > 50) return null;
  const customer_name = value.customer_name.trim();
  if (!customer_name || customer_name.length > 100) return null;
  const lines = new Map<number, number>();
  for (const item of value.items) {
    if (!isRecord(item)) return null;
    const {food_id,quantity} = item;
    if (typeof food_id !== 'number' || !Number.isInteger(food_id) || food_id < 1 || food_id > 2147483647 || typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return null;
    const sum = (lines.get(food_id) ?? 0) + quantity;
    if (sum > 99) return null;
    lines.set(food_id, sum);
  }
  return {customer_name, items: Array.from(lines, ([food_id,quantity]) => ({food_id,quantity}))};
}

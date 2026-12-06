export function json(body: unknown, status = 200) {
  return Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
}
export function unavailable(error: unknown) {
  console.error('Database request failed:', (error as {code?: string})?.code ?? 'unknown');
  return json({ error:'เชื่อมต่อฐานข้อมูลไม่สำเร็จ กรุณาลองใหม่' },503);
}

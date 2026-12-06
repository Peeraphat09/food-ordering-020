import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
const { DB_HOST, DB_PORT, DB_USER, DB_NAME, DB_PASSWORD } = process.env;
let db;
try {
  db = await mysql.createConnection({host:DB_HOST, port:Number(DB_PORT), user:DB_USER, database:DB_NAME, password:DB_PASSWORD, connectTimeout:7500});
  const [[identity]] = await db.query('SELECT DATABASE() AS active_db');
  if (identity.active_db !== DB_NAME) throw Error('Wrong database');
  console.log(`Connected to ${identity.active_db}`);
  if (process.argv.includes('--check')) {
    const [rows] = await db.query("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('foods_020_tb','orders_020_tb','order_items_020_tb')");
    console.log('Existing project tables:', rows.map(row => row.TABLE_NAME).join(', ') || 'none');
  } else {
    const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
    for (const sql of schema.split(';').map(s=>s.trim()).filter(Boolean)) await db.query(sql);
    const menu = JSON.parse(await readFile(new URL('../db/menu.json', import.meta.url), 'utf8'));
    await db.beginTransaction();
    for (const food of menu) {
      await db.execute('INSERT INTO foods_020_tb (name, category, price, image_url, badge) SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM foods_020_tb WHERE image_url = ?)', [...food, food[3]]);
    }
    await db.commit();
    const [stored] = await db.query('SELECT name, category, price, image_url, badge FROM foods_020_tb');
    const matches = menu.filter(([name, category, price, image_url, badge]) => stored.filter(row => row.image_url === image_url && row.name === name && row.category === category && Number(row.price) === price && row.badge === badge).length === 1);
    if (matches.length !== menu.length) throw Error('Seed read-back did not match the menu');
    console.log(`Verified ${matches.length} seeded menu items.`);
  }
} catch (error) {
  console.error('DB setup:', error.code ?? error.message);
  process.exitCode = 1;
} finally { if (db) await db.end(); }

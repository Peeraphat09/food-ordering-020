import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as rules from '../lib/rules.ts';

test('only the next kitchen status is allowed', () => {
  for (const [i, status] of rules.statuses.entries()) {
    for (const [j, target] of rules.statuses.entries()) {
      assert.equal(rules.canTransition(status, target), j === i + 1);
    }
  }
  assert.equal(rules.canTransition('Pending', 'Other'), false);
});
test('checkout trims the name, combines repeated items and drops submitted prices', () => {
  assert.deepEqual(rules.parseOrder({ customer_name:'  นักศึกษา  ', items:[{food_id:1,quantity:2,unit_price:1},{food_id:1,quantity:3}] }), {customer_name:'นักศึกษา',items:[{food_id:1,quantity:5}]});
});
test('checkout rejects empty or invalid entries and caps combined quantities', () => {
  for (const items of [[], [{food_id:1,quantity:0}], [{food_id:1,quantity:51},{food_id:1,quantity:50}], [{food_id:'1',quantity:1}], [null]]) {
    assert.equal(rules.parseOrder({customer_name:'มะลิ',items}), null);
  }
  assert.equal(rules.parseOrder({customer_name:'  ',items:[{food_id:1,quantity:1}]}), null);
});
test('queue codes grow without truncating', () => {
  assert.equal(rules.queueCode(1), 'Q-001');
  assert.equal(rules.queueCode(1000), 'Q-1000');
});
test('price math keeps cents exact', () => {
  assert.equal(rules.lineCents('55.10', 3) + rules.lineCents('20.05', 2), 20540);
});

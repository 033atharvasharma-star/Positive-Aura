import test from 'node:test'
import assert from 'node:assert/strict'
import {choices,offers,money} from '../src/marketing/catalogue.mjs'
const tiers=[{prices:[{currency:'USD',interval:'Annual',amount:120099},{currency:'INR',interval:'Monthly',amount:99}]}]
test('only available currencies and terms can be selected',()=>{
  assert.deepEqual(choices([], '', '').currencies,[])
  assert.equal(choices(tiers,'USD','Monthly').billing,'Annual')
  assert.equal(choices(tiers,'EUR','Monthly').selected,'INR')
  assert.equal(offers(tiers,'INR','Annual').length,0)
  assert.equal(offers(tiers,'USD','Annual')[0].price.amount,120099)
})
test('price display preserves minor units including zero',()=>{
  assert.match(money(120099,'USD'),/USD\s1,200\.99/)
  assert.match(money(0,'INR'),/INR\s0\.00/)
})

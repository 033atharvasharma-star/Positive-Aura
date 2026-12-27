export function choices(tiers,currency,interval){
  const prices=tiers.flatMap(t=>t.prices)
  const currencies=[...new Set(prices.map(p=>p.currency))].sort()
  const selected=currencies.includes(currency)?currency:currencies.includes('INR')?'INR':currencies[0]
  const periods=['Monthly','Annual'].filter(v=>prices.some(p=>p.currency===selected && p.interval===v))
  return {currencies,selected,periods,billing:periods.includes(interval)?interval:periods[0]}
}
export const offers=(tiers,currency,interval)=>tiers.flatMap(tier=>tier.prices
  .filter(p=>p.currency===currency && p.interval===interval).map(price=>({price,tier})))
export const money=(minor,currency)=>new Intl.NumberFormat('en',{style:'currency',currency,currencyDisplay:'code'}).format(minor/100)

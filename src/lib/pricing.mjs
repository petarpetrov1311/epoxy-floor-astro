// One source for visible prices, FAQ wording, and Schema.org Offer data.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';

export const PRICING = load(readFileSync(path.resolve(process.cwd(), 'handoff/data/pricing.yaml'), 'utf8'));
export const PRICES_CONFIRMED = PRICING.status === 'confirmed';

const UNIT = { m2: 'кв.м', lm: 'л.м' };
const UNIT_CODE = { m2: 'MTK', lm: 'MTR' };

export const priceText = price => `${PRICING.prefix ? `${PRICING.prefix} ` : ''}${price.min}–${price.max} €${price.unit ? `/${UNIT[price.unit]}` : ''}`;
export const pricesFor = pageId => PRICING.items.filter(price => price.pages.includes(pageId));

export function vatText() {
  if (PRICING.vatIncluded === true) return 'с ДДС';
  if (PRICING.vatIncluded === false) return 'без ДДС';
  return null;
}

export function priceSentence(pageId) {
  const items = pricesFor(pageId);
  if (!items.length) return null;
  const vat = vatText() ? ` ${vatText()}` : '';
  const one = price => `${priceText(price)}${price.note ? ` (${price.note})` : ''}`;
  return items.length === 1
    ? `Примерна цена${vat}: ${one(items[0])}.`
    : `Примерни цени${vat}: ${items.map(price => `${price.name} — ${one(price)}`).join('; ')}.`;
}

export const priceSpec = price => ({
  '@type': 'UnitPriceSpecification', name: price.name, minPrice: price.min, maxPrice: price.max, priceCurrency: PRICING.currency,
  unitCode: UNIT_CODE[price.unit], unitText: UNIT[price.unit],
  ...(PRICING.vatIncluded != null && { valueAddedTaxIncluded: PRICING.vatIncluded }),
});

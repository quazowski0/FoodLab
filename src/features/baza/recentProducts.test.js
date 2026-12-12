import { describe, expect, it } from 'vitest';
import { MAX_RECENT, addRecent } from './recentProducts.js';

const product = (id) => ({ id, name: `Produkt ${id}` });

describe('addRecent', () => {
  it('dodaje najnowszy produkt na początek', () => {
    const list = addRecent([product('a')], product('b'));
    expect(list.map((p) => p.id)).toEqual(['b', 'a']);
  });

  it('nie powtarza produktu, tylko przenosi go na początek', () => {
    const list = addRecent([product('a'), product('b')], product('b'));
    expect(list.map((p) => p.id)).toEqual(['b', 'a']);
  });

  it('usuwa najstarszy produkt po przekroczeniu limitu', () => {
    let list = [];
    for (let i = 0; i <= MAX_RECENT; i += 1) list = addRecent(list, product(`p${i}`));
    expect(list).toHaveLength(MAX_RECENT);
    expect(list.some((p) => p.id === 'p0')).toBe(false);
  });
});

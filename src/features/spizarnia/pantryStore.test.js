import { describe, expect, it } from 'vitest';
import { daysUntil, expiryStatus, makeItem, pantryReducer } from './pantryStore.js';

// stała data "dziś", żeby testy dawały ten sam wynik każdego dnia
const now = new Date(2026, 11, 1); // 1 grudnia 2026 (miesiące w Date liczą się od 0)

describe('pantryReducer', () => {
  it('scala ten sam produkt z tą samą jednostką i datą', () => {
    let s = pantryReducer([], { type: 'add', item: { name: 'Mleko', quantity: 1, unit: 'l', expiry: '2026-12-10' } });
    s = pantryReducer(s, { type: 'add', item: { name: ' mleko ', quantity: 0.5, unit: 'l', expiry: '2026-12-10' } });
    expect(s).toHaveLength(1);
    expect(s[0].quantity).toBe(1.5);
  });

  it('nie scala, gdy data ważności jest inna', () => {
    let s = pantryReducer([], { type: 'add', item: { name: 'Mleko', quantity: 1, unit: 'l', expiry: '2026-12-10' } });
    s = pantryReducer(s, { type: 'add', item: { name: 'Mleko', quantity: 1, unit: 'l', expiry: '2026-12-20' } });
    expect(s).toHaveLength(2);
  });

  it('nie dodaje produktu bez nazwy', () => {
    expect(pantryReducer([], { type: 'add', item: { name: '   ', quantity: 1 } })).toEqual([]);
  });

  it('nie schodzi z ilością poniżej zera', () => {
    const s = pantryReducer([{ id: 'a', name: 'Jajka', quantity: 2, unit: 'szt', expiry: '' }], { type: 'changeQuantity', id: 'a', delta: -5 });
    expect(s[0].quantity).toBe(0);
  });

  it('usuwa produkt po id', () => {
    const s = pantryReducer([{ id: 'a', name: 'Jajka', quantity: 2, unit: 'szt', expiry: '' }], { type: 'remove', id: 'a' });
    expect(s).toEqual([]);
  });
});

describe('makeItem', () => {
  it('poprawia złe dane z localStorage', () => {
    const item = makeItem({ name: ' Ser ', quantity: 'abc', unit: 'tona', expiry: '31.12.2026' });
    expect(item.name).toBe('Ser');
    expect(item.quantity).toBe(1);
    expect(item.unit).toBe('szt');
    expect(item.expiry).toBe('');
  });
});

describe('daty ważności', () => {
  it('daysUntil liczy dni od dziś', () => {
    expect(daysUntil('2026-12-01', now)).toBe(0);
    expect(daysUntil('2026-12-04', now)).toBe(3);
    expect(daysUntil('2026-11-30', now)).toBe(-1);
    expect(daysUntil('', now)).toBeNull();
  });

  it('expiryStatus rozpoznaje po terminie, kończy się i ok', () => {
    expect(expiryStatus('2026-11-30', now)).toBe('expired');
    expect(expiryStatus('2026-12-03', now)).toBe('soon');
    expect(expiryStatus('2026-12-20', now)).toBe('ok');
    expect(expiryStatus('', now)).toBe('none');
  });
});

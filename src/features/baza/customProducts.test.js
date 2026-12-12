import { describe, expect, it } from 'vitest';
import { buildCustomProduct, validateCustomProduct } from './customProducts.js';

const form = (values) => ({ name: 'Hummus', brand: '', barcode: '', kcal: '200', protein: '8', fat: '10', carbs: '15', ...values });

describe('validateCustomProduct', () => {
  it('przyjmuje poprawny produkt i produkt bez wartości odżywczych', () => {
    expect(validateCustomProduct(form())).toEqual({});
    expect(validateCustomProduct(form({ kcal: '', protein: '', fat: '', carbs: '' }))).toEqual({});
  });

  it('pozwala na 900 kcal, ale nie więcej', () => {
    expect(validateCustomProduct(form({ kcal: '900' }))).toEqual({});
    expect(validateCustomProduct(form({ kcal: '900,1' }))).toHaveProperty('kcal');
  });

  it('pozwala na 100 g makroskładników razem, ale nie więcej', () => {
    expect(validateCustomProduct(form({ protein: '33,3', fat: '33,3', carbs: '33,4' }))).toEqual({});
    expect(validateCustomProduct(form({ protein: '40', fat: '30', carbs: '30,1' }))).toHaveProperty('macros');
  });

  it('wskazuje każde błędne pole osobno', () => {
    const errors = validateCustomProduct(form({ name: ' ', barcode: '123', kcal: 'abc', fat: '-1' }));
    expect(Object.keys(errors)).toEqual(['name', 'barcode', 'kcal', 'fat']);
  });
});

describe('buildCustomProduct', () => {
  it('zwraca błędy zamiast produktu albo gotowy produkt', () => {
    expect(buildCustomProduct(form({ kcal: '901' })).product).toBeUndefined();
    expect(buildCustomProduct(form({ protein: '8,5' })).product.nutrition).toEqual({ kcal: 200, protein: 8.5, fat: 10, carbs: 15 });
  });
});

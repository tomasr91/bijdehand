import { describe, expect, it } from 'vitest';
import { checkFields } from './claude';
import { fieldsFromTemplate, formatIngredient, parseIngredient, parseServings, scaleAmount, stepSeconds } from './recipe';

describe('recepten (D34)', () => {
  it('leest een ingrediëntregel uit', () => {
    expect(parseIngredient('200 g bloem')).toEqual({ amount: '200', unit: 'g', name: 'bloem' });
    expect(parseIngredient('1 1/2 el olijfolie')).toEqual({ amount: '1 1/2', unit: 'el', name: 'olijfolie' });
    expect(parseIngredient('2 - 3 tenen knoflook')).toEqual({ amount: '2-3', unit: 'tenen', name: 'knoflook' });
    expect(parseIngredient('1 ui')).toEqual({ amount: '1', unit: '', name: 'ui' });
    expect(parseIngredient('peper en zout')).toEqual({ amount: '', unit: '', name: 'peper en zout' });
    expect(parseIngredient('2 teentjes')).toEqual({ amount: '2', unit: '', name: 'teentjes' });
  });

  it('schrijft een ingrediënt terug als regel, zonder "stuks"', () => {
    expect(formatIngredient({ amount: '1', unit: 'stuks', name: 'ui' })).toBe('1 ui');
    expect(formatIngredient({ amount: '', unit: '', name: 'peper' })).toBe('peper');
    const line = formatIngredient({ amount: '250', unit: 'ml', name: 'kookroom' });
    expect(parseIngredient(line)).toEqual({ amount: '250', unit: 'ml', name: 'kookroom' });
  });

  it('rekent hoeveelheden om naar een ander aantal porties', () => {
    expect(scaleAmount('200', 2)).toBe('400');
    expect(scaleAmount('1', 1.5)).toBe('1 1/2');
    expect(scaleAmount('1/2', 0.5)).toBe('1/4');
    expect(scaleAmount('3', 0.5)).toBe('1 1/2');
    expect(scaleAmount('2-3', 2)).toBe('4-6');
    expect(scaleAmount('naar smaak', 2)).toBe('naar smaak');
    expect(scaleAmount('0,5', 1)).toBe('0,5');
    expect(parseServings('6-8 personen')).toBe(6);
    expect(parseServings('')).toBeNull();
  });

  it('vindt de kooktijd in een stap', () => {
    expect(stepSeconds('Bak 5-7 minuten tot krokant')).toBe(300);
    expect(stepSeconds('Laat 1 uur 15 min sudderen')).toBe(4500);
    expect(stepSeconds('Snijd de ui')).toBeNull();
  });

  it('zet een Receptenkist-recept om naar velden die de voorstelcontrole accepteert', () => {
    const { title, fields } = fieldsFromTemplate({
      title: 'Pasta met spinazie', icon: '🍝🍅', url: 'https://example.org/pasta', servings: '4', prepTime: '20 min',
      tags: ['Pasta', 'pasta', 'makkelijk'],
      ingredients: [{ amount: '400', unit: 'g', name: 'pasta' }, { amount: '1', unit: 'stuks', name: 'ui' }, { amount: '', unit: 'g', name: 'peper' }],
      steps: ['Kook de pasta 10 minuten.', ''], rating: 4.5, timesMade: 1, lastMadeAt: Date.UTC(2026, 8, 1), createdAt: 1,
    });
    expect(title).toBe('Pasta met spinazie');
    expect(fields).toEqual({
      icon: '🍝', url: 'https://example.org/pasta', servings: '4', prepTime: '20 min', traits: ['pasta', 'makkelijk'],
      ingredients: ['400 g pasta', '1 ui', 'peper'], steps: ['Kook de pasta 10 minuten.'], stars: 4.5, timesMade: 1, lastMade: '2026-09-01',
    });
    expect(checkFields('recipe', fields).problems).toEqual([]);
    expect(checkFields('recipe', { stars: 4.3 }).problems).toHaveLength(1);
  });
});

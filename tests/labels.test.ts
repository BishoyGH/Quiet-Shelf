import { expect, test } from 'bun:test';
import { chapLabel, countLabel, hoursLabel } from '../src/data/labels';

test('chapter counts follow Arabic number agreement', () => {
  expect([1, 2, 10, 11].map(chapLabel)).toEqual(['فصل واحد', 'فصلان', '10 فصول', '11 فصلًا']);
});

test('work counts are judged by the last two digits', () => {
  expect([0, 1, 2, 3, 11, 100, 103].map(countLabel)).toEqual([
    'لا أعمال',
    'عمل واحد',
    'عملان',
    '3 أعمال',
    '11 عملًا',
    '100 عمل',
    '103 أعمال',
  ]);
});

test('hours are rounded', () => {
  expect([59, 60, 120, 180, 660].map(hoursLabel)).toEqual([
    'أقل من ساعة',
    'نحو ساعة',
    'نحو ساعتين',
    'نحو 3 ساعات',
    'نحو 11 ساعة',
  ]);
});

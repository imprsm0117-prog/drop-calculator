'use strict';

const assert = require('node:assert/strict');
const { buildDropTable, buildCopyText } = require('../calc.js');

const fixedTwo = /^\d+\.\d{2}$/;
const cases = [
  ['167', '167.00', {
    1: ['165.33', '1.67'],
    2: ['163.66', '3.34'],
    8: ['153.64', '13.36'],
    50: ['83.50', '83.50'],
  }],
  ['328', '328.00', {
    1: ['324.72', '3.28'],
    2: ['321.44', '6.56'],
    50: ['164.00', '164.00'],
  }],
  ['12.5', '12.50', { 1: ['12.38', '0.13'] }],
  ['12.3', '12.30', {}],
  ['12.', '12.00', {}],
  ['12.35', '12.35', { 1: ['12.23', '0.12'] }],
  ['99.99', '99.99', { 1: ['98.99', '1.00'], 50: ['50.00', '50.00'] }],
];

for (const [input, expectedBase, spots] of cases) {
  const { base, rows } = buildDropTable(input);
  assert.equal(base, expectedBase);
  assert.equal(rows.length, 50);
  rows.forEach(({ percent, remaining, decreased }, index) => {
    assert.equal(percent, index + 1);
    assert.match(remaining, fixedTwo);
    assert.match(decreased, fixedTwo);
    if (spots[percent]) {
      assert.deepEqual([remaining, decreased], spots[percent], `${input} at ${percent}%`);
    }
  });
}

// For integer bases, each percentage point is exactly that base in cents.
for (const base of [167n, 328n]) {
  for (const { percent, remaining, decreased } of buildDropTable(String(base)).rows) {
    const expectedDecrease = base * BigInt(percent);
    const expectedRemaining = base * 100n - expectedDecrease;
    assert.equal(BigInt(remaining.replace('.', '')), expectedRemaining);
    assert.equal(BigInt(decreased.replace('.', '')), expectedDecrease);
  }
}

assert.deepEqual(buildDropTable(' 1,234.5 '), buildDropTable('1234.5'));
for (const input of ['0.005', '0.004', '12.345', '.005', ' 1,234.567 ']) {
  assert.throws(() => buildDropTable(input), {
    name: 'RangeError',
    message: '最多輸入兩位小數',
  });
}
assert.deepEqual(buildDropTable('9007199254740993', { start: 1, end: 1 }).rows[0], {
  percent: 1,
  remaining: '8917127262193583.07',
  decreased: '90071992547409.93',
});
for (const input of ['', ' ', '0', '0.00', '-2', '1e2', '1,23', 'abc']) {
  assert.throws(() => buildDropTable(input), RangeError);
}
assert.throws(() => buildDropTable('167', { step: 2 }), RangeError);
assert.throws(() => buildDropTable('167', { direction: 'up' }), RangeError);

const copyLines = buildCopyText(buildDropTable('167')).split('\n');
assert.equal(copyLines.length, 52);
assert.equal(copyLines[0], '基準數字\t167.00');
assert.equal(copyLines[1], '下跌幅度\t剩餘數值\t減少數值');
assert.equal(copyLines[2], '1%\t165.33\t1.67');
assert.equal(copyLines[51], '50%\t83.50\t83.50');

console.log('All calculator tests passed.');

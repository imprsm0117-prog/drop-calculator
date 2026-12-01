(function () {
  'use strict';

  const DEFAULT_OPTIONS = Object.freeze({ start: 1, end: 50, step: 1, direction: 'down' });

  function parseBase(base) {
    const input = typeof base === 'string' ? base.trim() : '';
    const match = /^(?:(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d*))?|\.(\d+))$/.exec(input);
    if (!match) {
      throw new RangeError('請輸入大於零的有效數字，例如 167 或 12.35。');
    }

    const fraction = match[2] ?? match[3] ?? '';
    if (fraction.length > 2) {
      throw new RangeError('最多輸入兩位小數');
    }

    const whole = (match[1] ?? '').replaceAll(',', '');
    const units = BigInt(whole + fraction);
    if (units === 0n) {
      throw new RangeError('請輸入大於零的有效數字，例如 167 或 12.35。');
    }
    return { units, scale: 10n ** BigInt(fraction.length) };
  }

  function formatRounded(numerator, divisor) {
    const cents = (numerator + divisor / 2n) / divisor;
    return `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
  }

  function buildDropTable(base, options = {}) {
    const { start, end, step, direction } = { ...DEFAULT_OPTIONS, ...options };
    if (direction !== 'down' || step !== 1 || !Number.isInteger(start) ||
        !Number.isInteger(end) || start < 1 || end > 100 || start > end) {
      throw new RangeError('目前僅支援 1% 至 100% 之間、每次遞增 1% 的下跌區間。');
    }

    const { units, scale } = parseBase(base);
    const rows = [];
    for (let percent = start; percent <= end; percent += step) {
      // Converting percentage amounts to cents cancels the division by 100.
      const decreased = formatRounded(units * BigInt(percent), scale);
      const remaining = formatRounded(units * BigInt(100 - percent), scale);
      rows.push({ percent, remaining, decreased });
    }
    return { base: formatRounded(units * 100n, scale), rows };
  }

  function buildCopyText(result) {
    const lines = [
      `基準數字\t${result.base}`,
      '下跌幅度\t剩餘數值\t減少數值',
    ];
    for (const { percent, remaining, decreased } of result.rows) {
      lines.push(`${percent}%\t${remaining}\t${decreased}`);
    }
    return lines.join('\n');
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { buildDropTable, buildCopyText };
  } else {
    window.DropCalc = { buildDropTable, buildCopyText };
  }
})();

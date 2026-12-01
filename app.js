'use strict';

const form = document.querySelector('#calc-form');
const input = document.querySelector('#base');
const errorMessage = document.querySelector('#error');
const baseValue = document.querySelector('#base-value');
const staleNotice = document.querySelector('#stale-notice');
const table = document.querySelector('#drop-table');
const tableBody = table.tBodies[0];
const copyButton = document.querySelector('#copy');
const toast = document.querySelector('#toast');
let tableText = '';
let computedInput;
let toastTimer;

function updateStaleState() {
  const stale = computedInput !== undefined && input.value !== computedInput;
  table.classList.toggle('stale', stale);
  const notice = stale ? '待重新計算' : '';
  if (staleNotice.textContent !== notice) staleNotice.textContent = notice;
  copyButton.disabled = computedInput === undefined || stale;
}

input.addEventListener('input', updateStaleState);

form.addEventListener('submit', (event) => {
  event.preventDefault();

  let result;
  try {
    result = window.DropCalc.buildDropTable(input.value);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    baseValue.textContent = '基準數字：—';
    table.hidden = true;
    tableBody.replaceChildren();
    tableText = '';
    computedInput = undefined;
    updateStaleState();
    return;
  }

  input.removeAttribute('aria-invalid');
  errorMessage.hidden = true;
  baseValue.textContent = `基準數字：${result.base}`;

  const rows = document.createDocumentFragment();
  for (const { percent, remaining, decreased } of result.rows) {
    const row = document.createElement('tr');
    if (percent % 5 === 0) row.classList.add('milestone');
    if (percent % 10 === 0) row.classList.add('major-milestone');
    const values = [`${percent}%`, remaining, decreased];
    for (const value of values) {
      const cell = row.insertCell();
      cell.textContent = value;
    }
    rows.append(row);
  }
  tableBody.replaceChildren(rows);
  tableText = window.DropCalc.buildCopyText(result);
  table.hidden = false;
  computedInput = input.value;
  updateStaleState();
});

function copyWithTextarea(text) {
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.className = 'clipboard-field';
  document.body.append(field);
  try {
    field.select();
    field.setSelectionRange(0, text.length);
    return document.execCommand('copy');
  } finally {
    field.remove();
    copyButton.focus({ preventScroll: true });
  }
}

copyButton.addEventListener('click', async () => {
  const text = tableText;
  if (!text) return;

  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    try {
      copied = copyWithTextarea(text);
    } catch {
      copied = false;
    }
  }

  clearTimeout(toastTimer);
  toast.textContent = copied ? '已複製！' : '無法複製，請再試一次。';
  toastTimer = setTimeout(() => { toast.textContent = ''; }, 1500);
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.warn('無法啟用離線功能。', error);
  });
}

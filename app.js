// ส่วนกลาง: การนำทาง Dashboard และผลการสแกน
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fmtDate = t => new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
const PAGES = ['dashboard', 'scanner', 'results', 'history', 'guide', 'about'];
const NONE = 'ไม่สามารถระบุได้จากภาพนี้ โปรดตรวจบนฉลากจริง';
const FIELDS = [['name', 'ชื่อยาที่ตรวจพบ (อาจเป็น)'], ['ingredients', 'ตัวยาสำคัญ (บรรทัดที่อาจเกี่ยวข้อง)'],
  ['strength', 'ความแรงของยา / ปริมาณที่พบ'], ['expiry', 'วันหมดอายุ']];
const App = { current: null };

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(el.timer);
  el.timer = setTimeout(() => el.classList.remove('show'), 3500);
}

function asText(r) {
  return [`ผลการอ่านฉลากยา (${fmtDate(r.id)})`,
    ...FIELDS.map(([key, label]) => `${label}: ${r[key] || NONE}`),
    '', 'ข้อความบนฉลาก:', r.text, '',
    'ข้อควรระวัง: ผลจาก OCR อาจผิดพลาด ไม่ใช่การยืนยันชนิดยา โปรดตรวจสอบกับเภสัชกร'].join('\n');
}

function renderResult() {
  const r = App.current;
  $('#result-empty').hidden = !!r;
  $('#result-box').hidden = !r;
  if (!r) return;
  $('#meta').textContent = `สแกนเมื่อ ${fmtDate(r.id)} | ความมั่นใจของ OCR ${r.confidence}%`;
  $('#low').hidden = r.confidence >= 60;
  $('#result-img').src = r.thumb;
  $('#fields').innerHTML = FIELDS.map(([key, label]) => `<dt>${label}</dt><dd>${esc(r[key] || NONE)}</dd>`).join('');
  $('#raw').textContent = r.text;
}

function renderDashboard() {
  const list = Store.all();
  $('#stat-count').textContent = list.length;
  $('#stat-last').textContent = list[0] ? fmtDate(list[0].id) : 'ยังไม่มี';
}

function route() {
  const hash = location.hash.slice(1);
  const page = PAGES.includes(hash) ? hash : 'dashboard';
  PAGES.forEach(p => { $('#' + p).hidden = p !== page; });
  document.querySelectorAll('nav a').forEach(a =>
    a.hash === '#' + page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  ({ dashboard: renderDashboard, results: renderResult, history: renderHistory })[page]?.();
  window.scrollTo(0, 0);
}

async function copyResult() {
  try {
    await navigator.clipboard.writeText(asText(App.current));
    toast('คัดลอกข้อความแล้ว');
  } catch { toast('คัดลอกไม่ได้ กรุณาเลือกข้อความแล้วคัดลอกเอง'); }
}

function downloadResult() {
  const url = URL.createObjectURL(new Blob(['\ufeff' + asText(App.current)], { type: 'text/plain;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `medicine-scan-${App.current.id}.txt` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.addEventListener('DOMContentLoaded', () => {
  initScanner();
  initHistory();
  $('#copy').addEventListener('click', copyResult);
  $('#download').addEventListener('click', downloadResult);
  window.addEventListener('hashchange', route);
  route();
});

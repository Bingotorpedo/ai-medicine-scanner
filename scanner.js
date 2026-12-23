// เลือกภาพ → OCR → แยกหมวดหมู่
let picture = null;   // { full, thumb }
let worker = null;
let loadId = 0;

function showError(message) {
  $('#error').textContent = message || '';
  $('#error').hidden = !message;
}

function resetScanner() {
  loadId++;
  picture = null;
  $('#camera').value = $('#upload').value = '';
  $('#preview').hidden = true;
  $('#preview').removeAttribute('src');
  $('#scan-empty').hidden = false;
  $('#scan').disabled = true;
  showError();
}

function resize(img, max) {
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', max > 500 ? 0.92 : 0.7);
}

function loadFile(file) {
  if (!file) return;
  resetScanner();
  if (!['image/jpeg', 'image/png'].includes(file.type)) return showError('รองรับเฉพาะไฟล์ JPG, JPEG และ PNG');
  const id = loadId;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    if (id !== loadId) return;
    picture = { full: resize(img, 2000), thumb: resize(img, 360) };
    $('#preview').src = picture.full;
    $('#preview').hidden = false;
    $('#scan-empty').hidden = true;
    $('#scan').disabled = false;
  };
  img.onerror = () => { URL.revokeObjectURL(url); showError('เปิดภาพไม่ได้ กรุณาเลือกไฟล์อื่น'); };
  img.src = url;
}

// ลบช่องว่างที่ OCR แทรกระหว่างอักษรไทย
const clean = s => s.replace(/([\u0E00-\u0E7F])[ \t]+(?=[\u0E00-\u0E7F])/g, '$1')
  .replace(/\u0E4D\u0E32/g, '\u0E33').trim();

// ใช้เฉพาะข้อความที่อ่านได้จริง ถ้าไม่พบให้เป็นค่าว่าง
function parse(data) {
  const lines = (data.lines || [])
    .map(l => ({ t: clean(l.text), h: l.bbox.y1 - l.bbox.y0, c: l.confidence }))
    .filter(l => l.t);
  const good = lines.filter(l => l.c >= 60);
  const goodText = good.map(l => l.t).join('\n');
  const unit = /\d+(?:[.,]\d+)?\s*(?:(?:mcg|µg|mg|ml|iu|g)\b|%|มิลลิกรัม|ไมโครกรัม|กรัม|มก\.|มล\.)(?:\s*\/\s*\d*(?:[.,]\d+)?\s*(?:ml\b|g\b|มล\.))?/gi;
  const hasUnit = new RegExp(unit.source, 'i');
  const skip = /exp|mfg|lot|หมดอายุ|สิ้นอายุ|วันผลิต/i;
  const title = good.filter(l => /[A-Za-zก-๙]{4,}/.test(l.t) && !skip.test(l.t)).sort((a, b) => b.h - a.h)[0];
  const expiry = goodText.match(/(?:\bEXP(?:IRY|IRES?)?\.?(?:\s*DATE)?|\bEXD\b|หมดอายุ|สิ้นอายุ)\s*[:.\-]*\s*((?:\d{1,2}\s*[\/.\- ]\s*)?(?:\d{1,2}|[A-Z]{3}|[ก-๙]\.[ก-๙]\.)\s*[\/.\- ]\s*\d{2,4})/i);
  return {
    text: lines.map(l => l.t).join('\n'),
    name: title?.t || '',
    ingredients: good.filter(l => hasUnit.test(l.t) || /ตัวยาสำคัญ|ประกอบด้วย|active ingredient|contains/i.test(l.t))
      .slice(0, 4).map(l => l.t).join('\n'),
    strength: [...new Set(goodText.match(unit) || [])].join(', '),
    expiry: expiry?.[1] || ''
  };
}

function onProgress(m) {
  const reading = m.status === 'recognizing text';
  const percent = Math.round((m.progress || 0) * 100);
  $('#status').textContent = `${reading ? 'กำลังอ่านข้อความ' : 'กำลังเตรียมระบบ OCR'} ${percent}%`;
  $('#bar').value = percent;
}

function setBusy(busy) {
  $('#progress').hidden = !busy;
  $('#scan').disabled = busy || !picture;
  $('#reset').disabled = busy;
  ['#camera', '#upload'].forEach(s => {
    $(s).disabled = busy;
    $(s).parentElement.classList.toggle('busy', busy);
  });
}

async function scan() {
  if (!picture) return;
  showError();
  setBusy(true);
  onProgress({});
  try {
    if (!window.Tesseract) throw new Error('library');
    worker = worker || await Tesseract.createWorker(['tha', 'eng'], 1, { logger: onProgress });
    const { data } = await worker.recognize(picture.full);
    const result = parse(data);
    if (!/[A-Za-z0-9ก-๙]{2,}/.test(result.text)) {
      showError('อ่านข้อความไม่ได้ กรุณาถ่ายใหม่ให้คมชัด สว่าง และใกล้ฉลากขึ้น');
      return;
    }
    App.current = { id: Date.now(), thumb: picture.thumb, confidence: Math.round(data.confidence), ...result };
    if (!Store.add(App.current)) toast('บันทึกประวัติไม่ได้ (พื้นที่เบราว์เซอร์เต็มหรือถูกปิดไว้)');
    location.hash = 'results';
  } catch (err) {
    console.error(err);
    await worker?.terminate().catch(() => {});
    worker = null;
    showError('สแกนไม่สำเร็จ ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต แล้วลองใหม่ (หากยังไม่ได้ ให้รีเฟรชหน้า)');
  } finally {
    setBusy(false);
  }
}

function initScanner() {
  ['#camera', '#upload'].forEach(s => $(s).addEventListener('change', e => loadFile(e.target.files[0])));
  $('#scan').addEventListener('click', scan);
  $('#reset').addEventListener('click', resetScanner);
}

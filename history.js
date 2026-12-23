// หน้าประวัติ: แสดง ค้นหา เปิดดู ลบ
function renderHistory() {
  const query = $('#search').value.trim().toLowerCase();
  const all = Store.all();
  const list = all.filter(r =>
    [r.text, r.name, r.ingredients, r.strength, r.expiry, fmtDate(r.id)].join(' ').toLowerCase().includes(query));
  $('#clear-all').disabled = !all.length;
  $('#history-list').innerHTML = list.length
    ? list.map(r => `<article class="card item">
        <img src="${esc(r.thumb)}" alt="ภาพที่สแกน">
        <div><b>${esc(r.name || r.text.split('\n')[0])}</b><br><small>${fmtDate(r.id)}</small></div>
        <button class="btn alt" data-view="${Number(r.id)}">ดูผล</button>
        <button class="btn danger" data-del="${Number(r.id)}">ลบ</button>
      </article>`).join('')
    : `<p class="card empty">${all.length ? 'ไม่พบรายการที่ค้นหา' : 'ยังไม่มีประวัติการสแกน'}</p>`;
}

function initHistory() {
  $('#search').addEventListener('input', renderHistory);
  $('#history-list').addEventListener('click', e => {
    const { view, del } = e.target.dataset;
    if (view) {
      App.current = Store.all().find(r => r.id === Number(view));
      location.hash = 'results';
    } else if (del && confirm('ลบรายการนี้ใช่ไหม')) {
      if (!Store.remove(Number(del))) return toast('ลบไม่สำเร็จ');
      if (App.current?.id === Number(del)) App.current = null;
      renderHistory();
    }
  });
  $('#clear-all').addEventListener('click', () => {
    if (!confirm('ล้างประวัติทั้งหมดใช่ไหม กู้คืนไม่ได้')) return;
    if (!Store.clear()) return toast('ล้างประวัติไม่สำเร็จ');
    App.current = null;
    renderHistory();
  });
}

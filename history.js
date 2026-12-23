(() => {
  const $ = id => document.getElementById(id);
  function escapeText(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
  function renderHistory() {
    const scans = MediStore.scans();
    $("scanHistory").innerHTML = scans.length ? scans.map(item => `
      <article class="medicine-card"><div><h3>ผลการอ่านข้อความ</h3><p>${escapeText(new Date(item.date).toLocaleString("th-TH"))}</p><p>${escapeText(item.text.slice(0, 260))}</p></div><div class="card-actions"><button class="button button-outline button-small" data-copy-scan="${item.id}">คัดลอก</button></div></article>`).join("") : '<p class="empty-state">ยังไม่มีประวัติการสแกน</p>';
    const logs = MediStore.doseLogs();
    $("doseHistory").innerHTML = logs.length ? logs.map(item => `
      <article class="medicine-card"><div><h3>${escapeText(item.medicineName)}</h3><p>${escapeText(item.date)} เวลา ${escapeText(item.time)}</p><p>ผู้ใช้ทำเครื่องหมายว่าใช้ยาตามตารางแล้ว</p></div></article>`).join("") : '<p class="empty-state">ยังไม่มีบันทึกการใช้ยา</p>';
    $("scanHistory").querySelectorAll("[data-copy-scan]").forEach(button => button.addEventListener("click", async () => {
      const item = scans.find(x => x.id === button.dataset.copyScan);
      if (!item) return;
      try { await navigator.clipboard.writeText(item.text); window.MediScan.toast("คัดลอกแล้ว"); } catch (_) { window.MediScan.toast("คัดลอกไม่สำเร็จ"); }
    }));
  }
  $("clearHistory").addEventListener("click", () => {
    if (confirm("ต้องการล้างประวัติการสแกนทั้งหมดหรือไม่?")) { MediStore.clearScans(); renderHistory(); window.MediScan.renderDashboard(); }
  });
  window.MediScanHistoryRender = renderHistory;
  window.MediScan.renderHistory = renderHistory;
})();
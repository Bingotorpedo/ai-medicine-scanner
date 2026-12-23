(() => {
  const $ = id => document.getElementById(id);
  const id = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  let toastTimer;
  function toast(message) {
    const el = $("toast"); el.textContent = message; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }
  function showPage(name) {
    const page = document.getElementById("page-" + name);
    if (!page) name = "dashboard";
    document.querySelectorAll(".page").forEach(el => el.classList.toggle("active", el.id === "page-" + name));
    document.querySelectorAll(".nav-link").forEach(el => el.classList.toggle("active", el.dataset.page === name));
    if (location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
    if (name === "medicines" || name === "schedule") renderMedicines();
    if (name === "history") renderHistory();
  }
  window.addEventListener("hashchange", () => showPage(location.hash.slice(1)));
  document.querySelectorAll("[data-page]").forEach(link => link.addEventListener("click", () => showPage(link.dataset.page)));
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener("click", () => {
    const target = link.getAttribute("href").slice(1);
    if (document.getElementById("page-" + target)) showPage(target);
  }));
  function renderDashboard() {
    $("statMedicines").textContent = MediStore.medicines().length;
    $("statSchedules").textContent = MediStore.schedules().length;
    $("statScans").textContent = MediStore.scans().length;
    const schedules = MediStore.schedules().sort((a,b) => a.time.localeCompare(b.time));
    $("todaySchedule").innerHTML = schedules.length ? schedules.map(s => {
      const med = MediStore.medicines().find(m => m.id === s.medicineId);
      return `<article class="medicine-card"><div><h3>${esc(med?.name || "ไม่พบรายการยา")}</h3><p>เวลา ${esc(s.time)} · ${esc(dayLabel(s.days))}</p></div><span class="tag">${esc(s.time)}</span></article>`;
    }).join("") : '<p class="empty-state">ยังไม่มีตารางยา</p>';
  }
  function dayLabel(days) { return days === "weekdays" ? "จันทร์–ศุกร์" : days === "weekends" ? "เสาร์–อาทิตย์" : "ทุกวัน"; }
  function renderMedicines() {
    const meds = MediStore.medicines();
    $("medicineList").innerHTML = meds.length ? meds.map(m => `<article class="medicine-card"><div><h3>${esc(m.name)}</h3><p>ตัวยาสำคัญ: ${esc(m.ingredient || "ไม่ได้ระบุ")} · ความแรง: ${esc(m.strength || "ไม่ได้ระบุ")}</p><p>หมวดหมู่: ${esc(m.category)}</p><p>${esc(m.instructions || "ไม่มีคำแนะนำเพิ่มเติม")}</p><span class="tag ${m.verified ? "" : "tag-unverified"}">${m.verified ? "ตรวจสอบแล้ว" : "ยังไม่ยืนยัน"}</span></div><div class="card-actions"><button class="button button-outline button-small" data-edit="${m.id}">แก้ไข</button><button class="button button-danger button-small" data-delete="${m.id}">ลบ</button></div></article>`).join("") : '<p class="empty-state">ยังไม่มีรายการยา กรุณาเพิ่มข้อมูลตามฉลากหรือใบสั่งยา</p>';
    $("scheduleMedicine").innerHTML = meds.length ? '<option value="">เลือกรายการยา</option>' + meds.map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join("") : '<option value="">กรุณาเพิ่มรายการยาก่อน</option>';
    $("medicineList").querySelectorAll("[data-delete]").forEach(btn => btn.addEventListener("click", () => {
      if (confirm("ลบรายการยานี้และตารางที่เกี่ยวข้องหรือไม่?")) { MediStore.deleteMedicine(btn.dataset.delete); renderMedicines(); renderDashboard(); renderSchedules(); }
    }));
    $("medicineList").querySelectorAll("[data-edit]").forEach(btn => btn.addEventListener("click", () => {
      const m = meds.find(x => x.id === btn.dataset.edit); if (!m) return;
      $("medicineId").value=m.id; $("medicineName").value=m.name; $("medicineIngredient").value=m.ingredient;
      $("medicineStrength").value=m.strength; $("medicineCategory").value=m.category; $("medicineInstructions").value=m.instructions;
      $("medicineVerified").checked=m.verified; $("medicineFormTitle").textContent="แก้ไขรายการยา"; $("medicineCancel").hidden=false;
      $("medicineForm").scrollIntoView({behavior:"smooth"});
    }));
  }
  $("medicineForm").addEventListener("submit", event => {
    event.preventDefault();
    const oldId = $("medicineId").value;
    const item = { id: oldId || id(), name: $("medicineName").value.trim(), ingredient: $("medicineIngredient").value.trim(),
      strength: $("medicineStrength").value.trim(), category: $("medicineCategory").value, instructions: $("medicineInstructions").value.trim(),
      verified: $("medicineVerified").checked, updatedAt: new Date().toISOString() };
    if (!item.name) return;
    if (oldId) MediStore.updateMedicine(item); else MediStore.addMedicine(item);
    $("medicineForm").reset(); $("medicineId").value=""; $("medicineFormTitle").textContent="เพิ่มรายการยา"; $("medicineCancel").hidden=true;
    renderMedicines(); renderDashboard(); toast("บันทึกรายการยาแล้ว");
  });
  $("medicineCancel").addEventListener("click", () => { $("medicineForm").reset(); $("medicineId").value=""; $("medicineFormTitle").textContent="เพิ่มรายการยา"; $("medicineCancel").hidden=true; });
  $("medicineForm").addEventListener("reset", () => setTimeout(() => { $("medicineId").value=""; }, 0));
  $("scheduleForm").addEventListener("submit", event => {
    event.preventDefault();
    const medicineId = $("scheduleMedicine").value;
    if (!medicineId) { toast("กรุณาเพิ่มและเลือกรายการยาก่อน"); return; }
    MediStore.addSchedule({ id:id(), medicineId, time:$("scheduleTime").value, note:$("scheduleNote").value.trim(), days:$("scheduleDays").value, createdAt:new Date().toISOString() });
    $("scheduleForm").reset(); renderSchedules(); renderDashboard(); toast("เพิ่มตารางยาแล้ว");
  });
  function renderSchedules() {
    const schedules = MediStore.schedules().sort((a,b) => a.time.localeCompare(b.time));
    $("scheduleList").innerHTML = schedules.length ? schedules.map(s => {
      const med = MediStore.medicines().find(m => m.id === s.medicineId);
      return `<article class="medicine-card"><div><h3>${esc(med?.name || "รายการยาที่ถูกลบ")}</h3><p><strong>${esc(s.time)}</strong> · ${esc(dayLabel(s.days))}</p><p>${esc(s.note || "ไม่มีหมายเหตุ")}</p><p>บันทึกได้หนึ่งครั้งต่อวันตามตารางนี้</p></div><div class="card-actions"><button class="button button-primary button-small" data-taken="${s.id}">บันทึกว่าใช้แล้ว</button><button class="button button-danger button-small" data-remove-schedule="${s.id}">ลบ</button></div></article>`;
    }).join("") : '<p class="empty-state">ยังไม่มีตารางยา</p>';
    $("scheduleList").querySelectorAll("[data-taken]").forEach(btn => btn.addEventListener("click", () => {
      const schedule = schedules.find(x => x.id === btn.dataset.taken);
      if (!schedule) return;
      const today = new Date().toLocaleDateString("en-CA");
      if (MediStore.hasDoseLog(schedule.id, today)) { toast("ตารางนี้ถูกบันทึกว่าใช้แล้ววันนี้ ไม่สามารถบันทึกซ้ำได้"); return; }
      if (!confirm("ยืนยันว่าคุณได้ใช้ยาตามคำสั่งจริงแล้วใช่หรือไม่?")) return;
      const med = MediStore.medicines().find(m => m.id === schedule.medicineId);
      MediStore.addDoseLog({ id:id(), scheduleId:schedule.id, medicineName:med?.name || "ไม่ทราบชื่อยา", date:today, time:new Date().toLocaleTimeString("th-TH",{hour:"2-digit",minute:"2-digit"}) });
      renderSchedules(); renderHistory(); toast("บันทึกแล้ว โปรดใช้ยาตามคำสั่งที่ได้รับเท่านั้น");
    }));
    $("scheduleList").querySelectorAll("[data-remove-schedule]").forEach(btn => btn.addEventListener("click", () => {
      if (confirm("ลบตารางนี้หรือไม่?")) { MediStore.deleteSchedule(btn.dataset.removeSchedule); renderSchedules(); renderDashboard(); }
    }));
  }
  $("enableNotifications").addEventListener("click", async () => {
    if (!("Notification" in window)) { toast("เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน"); return; }
    const permission = await Notification.requestPermission();
    toast(permission === "granted" ? "เปิดการแจ้งเตือนแล้ว ต้องเปิดเว็บไซต์ค้างไว้จึงจะตรวจเวลาได้" : "ยังไม่ได้รับอนุญาตให้แจ้งเตือน");
  });
  function checkReminders() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const now = new Date(), today = now.toLocaleDateString("en-CA"), time = now.toTimeString().slice(0,5);
    MediStore.schedules().forEach(s => {
      const day = now.getDay();
      if (s.days === "weekdays" && (day === 0 || day === 6)) return;
      if (s.days === "weekends" && day !== 0 && day !== 6) return;
      const key = `${today}_${s.id}_${time}`;
      if (s.time === time && !MediStore.wasNotified(key)) {
        const med = MediStore.medicines().find(m => m.id === s.medicineId);
        new Notification("MediScan: ถึงเวลาตามตารางยา", { body:`ตรวจสอบคำสั่งและฉลากของ ${med?.name || "รายการยา"} ก่อนดำเนินการ` });
        MediStore.markNotified(key);
      }
    });
  }
  $("fontToggle").addEventListener("click", () => {
    const enabled = document.body.classList.toggle("large-text");
    $("fontToggle").setAttribute("aria-pressed", String(enabled));
    $("fontToggle").textContent = enabled ? "ก− ขนาดปกติ" : "ก+ เพิ่มตัวอักษร";
  });
  $("readPage").addEventListener("click", () => {
    if (!("speechSynthesis" in window)) { toast("เบราว์เซอร์นี้ไม่รองรับการอ่านออกเสียง"); return; }
    speechSynthesis.cancel();
    const text = document.querySelector(".page.active")?.innerText || "MediScan ผู้ช่วยจัดการยา";
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "th-TH"; utterance.rate = .88; speechSynthesis.speak(utterance);
  });
  window.MediScan = { toast, renderDashboard, renderHistory: () => window.MediScanHistory?.(), };
  // History module exposes its renderer globally after this script loads.
  window.MediScan.renderHistory = () => window.MediScanHistoryRender?.();
  // Fallback is replaced below after DOM modules initialize.
  window.MediScan.renderDashboard = renderDashboard;
  window.MediScan.renderMedicines = renderMedicines;
  window.MediScan.renderSchedules = renderSchedules;
  window.MediScan.showPage = showPage;
  window.addEventListener("load", () => {
    renderDashboard(); renderMedicines(); renderSchedules(); showPage(location.hash.slice(1) || "dashboard");
    setInterval(checkReminders, 15000);
  });
})();
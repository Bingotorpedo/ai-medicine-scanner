/* MediScan local storage helpers */
(() => {
  const KEY = "mediscan_v2_data";
  const empty = { medicines: [], schedules: [], scans: [], doseLogs: [], notified: {} };
  function load() {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) || "null");
      return parsed && typeof parsed === "object" ? { ...empty, ...parsed } : structuredClone(empty);
    } catch (_) { return structuredClone(empty); }
  }
  let data = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
    catch (_) { window.MediScan?.toast("บันทึกไม่ได้ พื้นที่จัดเก็บของเบราว์เซอร์อาจเต็ม"); return false; }
  }
  window.MediStore = {
    all: () => data,
    medicines: () => [...data.medicines],
    schedules: () => [...data.schedules],
    scans: () => [...data.scans],
    doseLogs: () => [...data.doseLogs],
    addMedicine: item => { data.medicines.push(item); save(); },
    updateMedicine: item => { data.medicines = data.medicines.map(x => x.id === item.id ? item : x); save(); },
    deleteMedicine: id => { data.medicines = data.medicines.filter(x => x.id !== id); data.schedules = data.schedules.filter(x => x.medicineId !== id); save(); },
    addSchedule: item => { data.schedules.push(item); save(); },
    deleteSchedule: id => { data.schedules = data.schedules.filter(x => x.id !== id); save(); },
    addScan: item => { data.scans.unshift(item); data.scans = data.scans.slice(0, 50); save(); },
    clearScans: () => { data.scans = []; save(); },
    addDoseLog: item => { data.doseLogs.unshift(item); data.doseLogs = data.doseLogs.slice(0, 200); save(); },
    hasDoseLog: (scheduleId, date) => data.doseLogs.some(x => x.scheduleId === scheduleId && x.date === date),
    markNotified: key => { data.notified[key] = true; save(); },
    wasNotified: key => !!data.notified[key]
  };
})();
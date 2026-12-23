// จัดการประวัติใน LocalStorage
const Store = (() => {
  const KEY = 'medscan.history.v1';
  const MAX = 30; // จำกัดจำนวนเพื่อไม่ให้พื้นที่เต็ม
  const all = () => {
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(data) ? data : [];
    } catch { return []; }
  };
  const save = list => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
    catch { return false; }
  };
  return {
    all,
    add: record => save([record, ...all()].slice(0, MAX)),
    remove: id => save(all().filter(r => r.id !== id)),
    clear: () => save([])
  };
})();

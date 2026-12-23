/* OCR scanner: reads label text only; does not identify medicine or dose. */
(() => {
  let imageData = "";
  let stream = null;
  const $ = id => document.getElementById(id);
  const status = message => { $("ocrStatus").textContent = message; };
  function setImage(src) {
    imageData = src;
    $("imagePreview").src = src;
    $("imagePreview").hidden = false;
    $("imagePreviewWrap").querySelector(".empty-state")?.remove();
    $("runOcr").disabled = false;
    $("ocrResult").hidden = true;
    status("พร้อมอ่านข้อความ ตรวจสอบว่าภาพชัดและสว่างเพียงพอ");
  }
  async function stopCamera() {
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    $("cameraVideo").hidden = true;
    $("cameraActions").hidden = true;
    $("cameraStart").disabled = false;
  }
  $("imageInput").addEventListener("change", event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { status("กรุณาเลือกไฟล์ภาพเท่านั้น"); return; }
    if (file.size > 12 * 1024 * 1024) { status("ไฟล์ใหญ่เกิน 12 MB กรุณาเลือกรูปที่มีขนาดเล็กลง"); return; }
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result);
    reader.onerror = () => status("อ่านไฟล์ภาพไม่สำเร็จ");
    reader.readAsDataURL(file);
  });
  $("cameraStart").addEventListener("click", async () => {
    if (!navigator.mediaDevices?.getUserMedia) { status("เบราว์เซอร์นี้ไม่รองรับกล้อง หรือหน้าเว็บไม่ได้เปิดผ่าน HTTPS"); return; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      $("cameraVideo").srcObject = stream;
      $("cameraVideo").hidden = false;
      $("cameraActions").hidden = false;
      $("cameraStart").disabled = true;
      status("กล้องพร้อมใช้งาน จัดฉลากให้อยู่ในกรอบแล้วถ่ายภาพ");
    } catch (_) { status("เปิดกล้องไม่ได้ กรุณาอนุญาตการใช้กล้อง หรือเลือกรูปภาพแทน"); }
  });
  $("cameraStop").addEventListener("click", stopCamera);
  $("capturePhoto").addEventListener("click", () => {
    const video = $("cameraVideo");
    if (!video.videoWidth) { status("กล้องยังไม่พร้อม กรุณารอสักครู่"); return; }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    setImage(canvas.toDataURL("image/jpeg", .9));
    stopCamera();
  });
  $("clearImage").addEventListener("click", () => {
    imageData = ""; $("imageInput").value = ""; $("imagePreview").hidden = true;
    $("imagePreview").removeAttribute("src");
    $("imagePreviewWrap").innerHTML = '<div class="empty-state">ยังไม่ได้เลือกรูปภาพ</div>';
    $("runOcr").disabled = true; $("ocrResult").hidden = true; status("เลือกรูปภาพเพื่อเริ่มต้น");
  });
  $("runOcr").addEventListener("click", async () => {
    if (!imageData) return;
    if (!window.Tesseract) { status("โหลด OCR ไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่"); return; }
    $("runOcr").disabled = true; $("ocrProgressWrap").hidden = false; $("ocrProgress").style.width = "0%";
    status("กำลังเตรียมระบบอ่านข้อความ…");
    try {
      const result = await Tesseract.recognize(imageData, "tha+eng", {
        logger: message => {
          if (message.status === "recognizing text") {
            const percent = Math.round(message.progress * 100);
            $("ocrProgress").style.width = percent + "%";
            status("กำลังอ่านข้อความ " + percent + "%");
          }
        }
      });
      const text = (result.data.text || "").trim();
      $("ocrText").value = text;
      $("ocrResult").hidden = false;
      status(text ? "อ่านข้อความเสร็จแล้ว กรุณาตรวจทานกับฉลากจริง" : "ไม่พบข้อความ ลองถ่ายใหม่ให้ชัดขึ้น");
      $("ocrProgress").style.width = "100%";
    } catch (_) { status("เกิดข้อผิดพลาดในการอ่านภาพ กรุณาลองใหม่"); }
    finally { $("runOcr").disabled = false; }
  });
  $("copyOcr").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("ocrText").value); window.MediScan.toast("คัดลอกข้อความแล้ว"); }
    catch (_) { $("ocrText").select(); window.MediScan.toast("เลือกข้อความแล้ว กดคัดลอกบนอุปกรณ์"); }
  });
  $("saveOcr").addEventListener("click", () => {
    const text = $("ocrText").value.trim();
    if (!text) { window.MediScan.toast("ไม่มีข้อความให้บันทึก"); return; }
    MediStore.addScan({ id: crypto.randomUUID(), date: new Date().toISOString(), text, image: imageData });
    window.MediScan.renderHistory(); window.MediScan.renderDashboard(); window.MediScan.toast("บันทึกประวัติการสแกนแล้ว");
  });
})();
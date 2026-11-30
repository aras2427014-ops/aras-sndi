// ==========================================
// زمانزان (Zamanzan) - هاتیە دروست کرن ژلایێ ئاراس سندی ڤە
// ==========================================

// 1. Optional Default Service Key (ئەگەر تە بڤێت کلیلا خۆ ل ڤێرە دانی داکو ل دەڤ هەمیان بێی دانان کاربکەت)
const DEFAULT_SERVICE_KEY = "";

function getActiveKey() {
  return localStorage.getItem("zamanzan_service_key") || DEFAULT_SERVICE_KEY;
}

// 2. Particle Motion Graphics Background
(function initParticles() {
  const canvas = document.getElementById("particleCanvas");
  const ctx = canvas.getContext("2d");
  let particles = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  for (let i = 0; i < 45; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2 + 0.8,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45
    });
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(animate);
  }
  animate();
})();

// 3. Tabs Navigation
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

// 4. Service Key Modal Logic
const keyModal = document.getElementById("keyModal");
const apiKeyInput = document.getElementById("apiKeyInput");
const keyStatusDot = document.getElementById("keyStatusDot");

function updateKeyIndicator() {
  if (getActiveKey()) {
    keyStatusDot.classList.add("active");
  } else {
    keyStatusDot.classList.remove("active");
  }
}
updateKeyIndicator();

document.getElementById("openKeyModalBtn").addEventListener("click", () => {
  apiKeyInput.value = localStorage.getItem("zamanzan_service_key") || "";
  keyModal.classList.remove("hidden");
});

document.getElementById("closeKeyModalBtn").addEventListener("click", () => {
  keyModal.classList.add("hidden");
});

document.getElementById("saveKeyBtn").addEventListener("click", () => {
  const val = apiKeyInput.value.trim();
  if (val) {
    localStorage.setItem("zamanzan_service_key", val);
    updateKeyIndicator();
    keyModal.classList.add("hidden");
  }
});

document.getElementById("removeKeyBtn").addEventListener("click", () => {
  localStorage.removeItem("zamanzan_service_key");
  apiKeyInput.value = "";
  updateKeyIndicator();
  keyModal.classList.add("hidden");
});

// 5. Core Translation Engine Request
async function requestTranslation(promptText, imageBase64 = null, mimeType = null) {
  const key = getActiveKey();
  if (!key) {
    keyModal.classList.remove("hidden");
    throw new Error("تکایە ل بەراهیێ کلیلا سێرڤەری ل سەری دابنێ.");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;
  const parts = [{ text: promptText }];
  if (imageBase64 && mimeType) {
    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: imageBase64
      }
    });
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }]
    })
  });

  if (!response.ok) {
    throw new Error("کێشەیەک د پەیوەندیا سێرڤەری دا دروست بوو، کلیلا خۆ پشتڕاست بکە.");
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "چ ئەنجام نەهاتنە دیتن.";
}

// 6. Text Translation
const sourceText = document.getElementById("sourceText");
const outputText = document.getElementById("outputText");
const statusIndicator = document.getElementById("statusIndicator");

sourceText.addEventListener("input", () => {
  document.getElementById("charCount").textContent = `${sourceText.value.length} پیت`;
});

document.getElementById("clearTextBtn").addEventListener("click", () => {
  sourceText.value = "";
  outputText.innerHTML = '<span class="placeholder-hint">ئەنجامێ وەرگێڕانێ دێ ل ڤێرە دیار بیت...</span>';
  document.getElementById("charCount").textContent = "0 پیت";
});

document.getElementById("translateTextBtn").addEventListener("click", async () => {
  const text = sourceText.value.trim();
  if (!text) return;

  const srcLang = document.getElementById("sourceLang").value;
  const tone = document.getElementById("toneSelect").value;
  statusIndicator.textContent = "یێ دهێتە وەرگێڕان...";

  const prompt = `تۆ وەرگێڕەکێ شارەزا یێ زمانێ کوردی (زاراڤێ بادینی - پیتێن ئارامی) ی. 
ڤی دەقی ژ زمانێ (${srcLang}) وەرگێڕە سەر کوردی بادینی یێ ڕەسەن و پاراو ب شێوازێ (${tone}). 
تنێ دەقێ وەرگێڕای بنڤیسە بێی هیچ پێشەکی و ڕوونکرنەکێ:

${text}`;

  try {
    const result = await requestTranslation(prompt);
    outputText.textContent = result;
    statusIndicator.textContent = "ب سەرکەفتیانە هاتە وەرگێڕان ✓";
    saveHistory(text, result);
  } catch (err) {
    outputText.textContent = err.message;
    statusIndicator.textContent = "هەڵە ڕوویدا ✕";
  }
});

document.getElementById("copyOutputBtn").addEventListener("click", () => {
  navigator.clipboard.writeText(outputText.textContent);
  statusIndicator.textContent = "هاتە کۆپیکرن 📋";
});

document.getElementById("speakOutputBtn").addEventListener("click", () => {
  if ("speechSynthesis" in window) {
    const utter = new SpeechSynthesisUtterance(outputText.textContent);
    speechSynthesis.speak(utter);
  }
});

// 7. Voice Recognition & Translation
const recordBtn = document.getElementById("recordBtn");
const voiceStatus = document.getElementById("voiceStatus");
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.interimResults = false;

  recordBtn.addEventListener("click", () => {
    recordBtn.classList.add("recording");
    voiceStatus.textContent = "گوهداری دکەت... نوکە باخڤە";
    recognition.start();
  });

  recognition.onresult = async (event) => {
    const transcript = event.results[0][0].transcript;
    document.getElementById("recognizedSpeech").textContent = transcript;
    voiceStatus.textContent = "یێ دهێتە وەرگێڕان بۆ بادینی...";
    try {
      const res = await requestTranslation(`ڤێ ڕستێ وەرگێڕە سەر کوردی بادینی یێ ڕەسەن (تنێ وەرگێڕانێ بنڤیسە):
${transcript}`);
      document.getElementById("voiceTranslation").textContent = res;
      voiceStatus.textContent = "تمام بوو ✓";
      saveHistory(transcript, res);
    } catch (e) {
      document.getElementById("voiceTranslation").textContent = e.message;
    }
  };

  recognition.onend = () => {
    recordBtn.classList.remove("recording");
  };
} else {
  voiceStatus.textContent = "براوزەرێ تە پشتەڤانیا مایکرۆفۆنی ناکەت.";
}

// 8. Image OCR Translation
let selectedImageBase64 = null;
let selectedImageMime = null;

document.getElementById("imageInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  selectedImageMime = file.type;
  const reader = new FileReader();
  reader.onload = () => {
    document.getElementById("imagePreview").src = reader.result;
    document.getElementById("imagePreviewWrapper").classList.remove("hidden");
    selectedImageBase64 = reader.result.split(",")[1];
  };
  reader.readAsDataURL(file);
});

document.getElementById("translateImageBtn").addEventListener("click", async () => {
  if (!selectedImageBase64) return;
  const laser = document.getElementById("laserLine");
  const imgOut = document.getElementById("imageOutput");
  laser.classList.add("scanning");
  imgOut.textContent = "یێ نڤیسینا دناڤ وێنەی دا دخوینیت و وەردگێڕیت...";

  try {
    const res = await requestTranslation(
      "هەمی نڤیسینێن دناڤ ڤی وێنەی دا بخوینە و ئێکسەر وەرگێڕە سەر کوردی بادینی یێ ڕەسەن:",
      selectedImageBase64,
      selectedImageMime
    );
    imgOut.textContent = res;
    saveHistory("[وەرگێڕانا وێنەی]", res);
  } catch (err) {
    imgOut.textContent = err.message;
  } finally {
    laser.classList.remove("scanning");
  }
});

// 9. File Translation
let uploadedFileContent = "";
let translatedFileContent = "";

document.getElementById("docFileInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  document.getElementById("fileNameLabel").textContent = file.name;
  const reader = new FileReader();
  reader.onload = () => {
    uploadedFileContent = reader.result;
    document.getElementById("translateFileBtn").disabled = false;
  };
  reader.readAsText(file);
});

document.getElementById("translateFileBtn").addEventListener("click", async () => {
  if (!uploadedFileContent) return;
  const fileOut = document.getElementById("fileOutput");
  fileOut.textContent = "فایل یێ دهێتە وەرگێڕان...";
  try {
    const res = await requestTranslation(
      `ناڤەڕۆکێ ڤی فایلی ب تەمامی وەرگێڕە سەر کوردی بادینی و ڕێکخستنا فایلی بپارێزە:

${uploadedFileContent}`
    );
    translatedFileContent = res;
    fileOut.textContent = res;
    document.getElementById("downloadFileBtn").disabled = false;
  } catch (err) {
    fileOut.textContent = err.message;
  }
});

document.getElementById("downloadFileBtn").addEventListener("click", () => {
  const blob = new Blob([translatedFileContent], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "zamanzan-badini.txt";
  a.click();
});

// 10. Dictionary
document.getElementById("searchDictBtn").addEventListener("click", async () => {
  const q = document.getElementById("dictQuery").value.trim();
  if (!q) return;
  const dictOut = document.getElementById("dictOutput");
  dictOut.textContent = "لێگەڕیان د فەرهەنگێ دا...";
  try {
    const res = await requestTranslation(
      `ڕامانا پەیڤا "${q}" ب کوردی بادینی دیار بکە، دگەل هاوواتایێن وێ و دوو نموونەیان د ڕستێ دا.`
    );
    dictOut.textContent = res;
  } catch (err) {
    dictOut.textContent = err.message;
  }
});

// 11. Local History
function saveHistory(orig, trans) {
  const items = JSON.parse(localStorage.getItem("zamanzan_history") || "[]");
  items.unshift({ orig, trans, time: new Date().toLocaleTimeString() });
  localStorage.setItem("zamanzan_history", JSON.stringify(items.slice(0, 25)));
  renderHistory();
}

function renderHistory() {
  const list = document.getElementById("historyList");
  const items = JSON.parse(localStorage.getItem("zamanzan_history") || "[]");
  if (!items.length) {
    list.innerHTML = '<span class="placeholder-hint">هێشتا چ وەرگێڕان نەهاتینە تۆمارکرن.</span>';
    return;
  }
  list.innerHTML = items.map(i => `
    <div class="history-item">
      <div class="orig">${i.orig}</div>
      <div class="trans">${i.trans}</div>
    </div>
  `).join("");
}

document.getElementById("clearHistoryBtn").addEventListener("click", () => {
  localStorage.removeItem("zamanzan_history");
  renderHistory();
});

renderHistory();

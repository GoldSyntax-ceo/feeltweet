// Eklenti, yerel feeltweet sunucusuna bağlanır (anahtar orada, .env'de).
// Web app ile tek fark: fetch mutlak URL'ye gider ve sunucu kapalıysa özel mesaj gösterilir.
const API_BASE = "http://localhost:3000";

const tweetInput = document.getElementById("tweet");
const intentInput = document.getElementById("intent");
const tonesEl = document.getElementById("tones");
const userLangEl = document.getElementById("userLang");
const generateBtn = document.getElementById("generate");
const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");
const langBadge = document.getElementById("langBadge");
const originalTranslationEl = document.getElementById("originalTranslation");
const replyEl = document.getElementById("reply");
const replyTranslationEl = document.getElementById("replyTranslation");
const copyBtn = document.getElementById("copyReply");
const regenerateBtn = document.getElementById("regenerate");

let selectedTone = "samimi";

// Ton secimi
function selectTone(btn) {
  selectedTone = btn.dataset.tone;
  tonesEl.querySelectorAll(".tone").forEach((b) => {
    const on = b === btn;
    b.classList.toggle("active", on);
    b.setAttribute("aria-checked", on ? "true" : "false");
  });
}
tonesEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".tone");
  if (btn) selectTone(btn);
});
// Varsayilan tonu isaretle
selectTone(tonesEl.querySelector('[data-tone="samimi"]'));

// Buton aktif/pasif
function syncButton() {
  generateBtn.disabled = tweetInput.value.trim().length === 0;
}
tweetInput.addEventListener("input", syncButton);
syncButton();

function setStatus(html, isError = false) {
  if (!html) {
    statusEl.hidden = true;
    statusEl.innerHTML = "";
    return;
  }
  statusEl.hidden = false;
  statusEl.classList.toggle("error", isError);
  statusEl.innerHTML = html;
}

async function generate() {
  const tweet = tweetInput.value.trim();
  if (!tweet) return;

  generateBtn.disabled = true;
  resultEl.hidden = true;
  setStatus(
    '<span class="dots" aria-hidden="true"><span></span><span></span><span></span></span> Cevap üretiliyor…'
  );

  try {
    let res;
    try {
      res = await fetch(`${API_BASE}/api/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tweet,
          tone: selectedTone,
          intent: intentInput.value.trim(),
          userLang: userLangEl.value,
        }),
      });
    } catch {
      // Ağ hatası = yerel sunucu büyük ihtimalle kapalı
      throw new Error(
        "Yerel feeltweet sunucusu kapalı. Terminalde `npm start` çalıştır ya da Windows servisini başlat."
      );
    }

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Bilinmeyen bir hata oluştu.");
    }

    langBadge.textContent = data.detected_language || "Algılanan dil";
    originalTranslationEl.textContent = data.original_translation || "—";
    replyEl.textContent = data.reply || "—";
    replyTranslationEl.textContent = data.reply_translation || "—";

    setStatus(null);
    resultEl.hidden = false;
    resultEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (err) {
    setStatus("⚠️ " + err.message, true);
  } finally {
    syncButton();
  }
}

generateBtn.addEventListener("click", generate);
regenerateBtn.addEventListener("click", generate);

// Ctrl/Cmd + Enter ile uret
tweetInput.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    if (!generateBtn.disabled) generate();
  }
});

// Kopyala
const copyLabel = copyBtn.querySelector(".copy-label");
copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(replyEl.textContent);
    copyLabel.textContent = "Kopyalandı";
    copyBtn.classList.add("copied");
    setTimeout(() => {
      copyLabel.textContent = "Kopyala";
      copyBtn.classList.remove("copied");
    }, 1800);
  } catch {
    copyLabel.textContent = "Kopyalanamadı";
  }
});

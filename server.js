import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// .env'i her zaman bu dosyanin klasorunden yukle (servis olarak cwd farkli olabilir)
dotenv.config({ path: path.join(__dirname, ".env") });

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

if (!API_KEY) {
  console.error(
    "\n[HATA] GEMINI_API_KEY tanimli degil.\n" +
      "  1) .env.example dosyasini .env olarak kopyala\n" +
      "  2) Icine Gemini anahtarini yapistir (https://aistudio.google.com/apikey)\n" +
      "  3) `npm start` ile tekrar baslat\n"
  );
  process.exit(1);
}

// Ton tanimlari: modele her tonun ne demek oldugunu acikca anlatir.
const TONES = {
  esprili: "Esprili: hafif, eglenceli, zekice; bir gulumseme birakacak ama zorlama olmayan.",
  ciddi: "Ciddi: olgun, saygili, net; gereksiz suslemeden uzak.",
  samimi: "Samimi: sicak, dostane, gunluk konusma dili; sanki bir arkadasa yaziyormus gibi.",
  profesyonel: "Profesyonel: kibar, olculu, is dilinde; saygili ve guven veren.",
  igneleyici: "Igneleyici: ince alayli, kibar ama sivri; asagilamadan zekice bir tas.",
  destekleyici: "Destekleyici: empatik, cesaretlendirici, pozitif; karsidakini onaylayan.",
  kisa: "Kisa & net: tek cumlelik, oz, dolaysiz; fazladan kelime yok.",
};

const app = express();
app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Gemini'nin donecegi yapilandirilmis JSON semasi
const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    detected_language: {
      type: "string",
      description: "Tweet'in dilinin Ingilizce adi ve BCP-47 kodu, orn. 'Spanish (es)'",
    },
    original_translation: {
      type: "string",
      description: "Orijinal tweet'in kullanici diline cevirisi",
    },
    reply: {
      type: "string",
      description: "Tweet ile AYNI dilde yazilmis cevap (en fazla ~280 karakter)",
    },
    reply_translation: {
      type: "string",
      description: "Uretilen cevabin kullanici diline cevirisi",
    },
  },
  required: ["detected_language", "original_translation", "reply", "reply_translation"],
};

function buildPrompt(tweet, toneDesc, userLang, intent) {
  const intentBlock = intent
    ? `\nKullanicinin iletmek istedigi ana fikir (kullanici "${userLang}" dilinde yazdi; bunu cevaba dogal sekilde isle, kelimesi kelimesine cevirme):
"""
${intent}
"""\n`
    : "";

  return `Sen cok dilli, baglam-duyarli bir sosyal medya cevap asistanisin.

Gorevin:
1. Asagidaki tweet'in dilini otomatik algila.
2. Tweet ile TAM OLARAK AYNI dilde, istenen tonda, baglama uygun, dogal ve insansi bir cevap yaz. ${
    intent
      ? "Cevap, kullanicinin iletmek istedigi ana fikri yansitsin."
      : ""
  } Cevap bir tweet uzunlugunu (~280 karakter) asmasin. Hashtag/emoji ekleme zorunlulugu yok; sadece dogal duruyorsa kullan.
3. Orijinal tweet'i "${userLang}" diline cevir.
4. Yazdigin cevabi "${userLang}" diline cevir.

Istenen ton:
${toneDesc}
${intentBlock}
Tweet:
"""
${tweet}
"""

Yalnizca verilen JSON semasina uygun cikti ver.`;
}

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
  const body = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.9,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    const err = new Error(`Gemini API hatasi (${res.status})`);
    err.status = res.status;
    err.detail = errText;
    throw err;
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini bos yanit dondu.");
  }
  return JSON.parse(text);
}

app.post("/api/reply", async (req, res) => {
  try {
    const { tweet, tone, userLang, intent } = req.body || {};

    if (!tweet || !tweet.trim()) {
      return res.status(400).json({ error: "Tweet metni bos olamaz." });
    }
    const toneKey = (tone || "samimi").toLowerCase();
    const toneDesc = TONES[toneKey] || TONES.samimi;
    const targetLang = (userLang || "Turkish").trim();
    const intentText = (intent || "").trim().slice(0, 1000);

    const prompt = buildPrompt(tweet.trim(), toneDesc, targetLang, intentText);

    // Bozuk JSON'a karsi tek sefer yeniden dene
    let result;
    try {
      result = await callGemini(prompt);
    } catch (e) {
      if (e instanceof SyntaxError) {
        result = await callGemini(prompt);
      } else {
        throw e;
      }
    }

    return res.json(result);
  } catch (err) {
    console.error("[/api/reply]", err.status || "", err.message, err.detail || "");
    const status = err.status === 429 ? 429 : 500;
    const message =
      err.status === 429
        ? "Gemini kotasi/limiti asildi. Biraz sonra tekrar dene."
        : "Cevap uretilemedi. Sunucu loglarini kontrol et.";
    return res.status(status).json({ error: message });
  }
});

app.listen(PORT, () => {
  console.log(`\n  feeltweet calisiyor:  http://localhost:${PORT}`);
  console.log(`  Model: ${MODEL}\n`);
});

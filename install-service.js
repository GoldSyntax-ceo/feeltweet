// feeltweet'i bir Windows servisi olarak kurar.
// YONETICI (Administrator) yetkisiyle calistir:  npm run service:install
import { Service } from "node-windows";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const svc = new Service({
  name: "feeltweet",
  description: "feeltweet - tweet'e tonlu/baglamli cevap ureten yerel web uygulamasi",
  script: path.join(__dirname, "server.js"),
  // Bilgisayar yeniden baslarken servis ayakta kalsin
  wait: 2,
  grow: 0.5,
  maxRestarts: 3,
});

svc.on("install", () => {
  console.log("\n[OK] 'feeltweet' servisi kuruldu. Baslatiliyor...");
  svc.start();
});

svc.on("alreadyinstalled", () => {
  console.log("\n[BILGI] 'feeltweet' servisi zaten kurulu.");
});

svc.on("start", () => {
  const port = process.env.PORT || 3000;
  console.log(`[OK] Servis calisiyor.  http://localhost:${port}`);
  console.log("Servisi Windows 'Hizmetler' (services.msc) ekraninda gorebilirsin.\n");
});

svc.on("error", (err) => {
  console.error("[HATA]", err);
});

console.log("'feeltweet' servisi kuruluyor (Yonetici yetkisi gerekir)...");
svc.install();

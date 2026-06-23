// feeltweet Windows servisini kaldirir.
// YONETICI (Administrator) yetkisiyle calistir:  npm run service:uninstall
import { Service } from "node-windows";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const svc = new Service({
  name: "feeltweet",
  script: path.join(__dirname, "server.js"),
});

svc.on("uninstall", () => {
  console.log("\n[OK] 'feeltweet' servisi kaldirildi.\n");
});

svc.on("error", (err) => {
  console.error("[HATA]", err);
});

console.log("'feeltweet' servisi kaldiriliyor (Yonetici yetkisi gerekir)...");
svc.uninstall();

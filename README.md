# feeltweet

A local web app that generates a **context-aware reply** to a tweet — in the **tone you choose** and in the **tweet's own language**.

When you come across a tweet in a language you don't speak on Twitter/X, plain translation tools usually miss the context and tone, making it hard to write a proper reply. **feeltweet** automatically detects the tweet's language, generates a natural reply in **that same language** in your chosen tone, and translates both the original tweet and the generated reply into your language — so you understand exactly what you're reading and what you're about to send.

Powered by Google Gemini. Fully local: **your API key stays in the `.env` file and is never exposed to the browser.**

---

## Features

- 📝 Paste the tweet, pick a tone, generate a reply
- 🌐 Auto-detects the tweet's language and writes the reply in **that same language**
- 🔁 Translates both the original tweet and the reply into your language
- 🎭 Built-in tones: Witty, Serious, Friendly, Professional, Sarcastic, Supportive, Short & sharp
- 🗣️ "What do you want to say?" field — write your point in your own language and it gets woven naturally into the reply
- 🧩 Chrome / Edge extension (toolbar popup) for one-click access
- ⚙️ Optional: run as a Windows service for automatic background startup

## How it works

```
Browser (public/ or extension popup)
      │  POST /api/reply  { tweet, tone, intent, userLang }
      ▼
  server.js  ──►  Google Gemini API
 (key from .env)     (structured JSON reply)
```

The key is kept only on the local Node.js server; the client (browser) never sees it.

## Tech stack

- **Server:** Node.js + Express (minimal proxy)
- **Frontend:** Vanilla HTML / CSS / JavaScript (no build step)
- **LLM:** Google Gemini (`gemini-2.5-flash`, configurable)

---

## Setup (on your own machine)

Requirement: **Node.js 18+**

### 1) Clone the repository

```bash
git clone <repo-url>
cd feeltweet
```

### 2) Install dependencies

```bash
npm install
```

### 3) Set your own Gemini API key

Get a free key from [Google AI Studio](https://aistudio.google.com/apikey).

Copy `.env.example` to `.env`:

```bash
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
copy .env.example .env
```

Then open `.env` and paste your own key:

```env
GEMINI_API_KEY=paste_your_own_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=3000
```

> 🔒 **The `.env` file is excluded via `.gitignore`, so your key is never pushed to the repo.** Never share your key with anyone.

### 4) Start

```bash
npm start
```

Open in your browser: **http://localhost:3000**

---

## Usage

1. Paste the tweet you want to reply to into the text box.
2. Pick a tone.
3. (Optional) Write your point in your own language in the "What do you want to say?" field.
4. (Optional) Change the translation language.
5. Hit **Generate reply** (or `Ctrl/Cmd + Enter`).
6. Copy the reply, or regenerate if needed.

---

## Chrome / Edge extension (toolbar popup)

You can open the same interface with one click from a toolbar icon. The extension connects to the **local server** (`http://localhost:3000`); the key still stays in `.env`.

> Prerequisite: the local server must be running (`npm start` or the installed Windows service). When the server is down, the popup shows a "server is offline" message.

1. Open `chrome://extensions` (on Edge: `edge://extensions`).
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** → select the **`extension/`** folder in this repo.
4. The **feeltweet** icon appears in the toolbar → click it → the popup opens.

---

## (Optional) Windows service — automatic startup

If you want feeltweet to run in the background automatically every time your computer starts, you can install it as a Windows service. This requires **Administrator** privileges.

```powershell
# From the project folder, in an Administrator PowerShell:
npm run service:install     # install and start
npm run service:uninstall   # remove
```

Once installed, the service starts automatically on every boot. You can find the **feeltweet** service in the Windows `services.msc` panel.

> Note: if you change `.env` or `server.js`, restart the service (or uninstall and reinstall) for the new settings to take effect.

---

## Configuration (`.env`)

| Key | Description | Default |
|-----|-------------|---------|
| `GEMINI_API_KEY` | Google Gemini API key (**required**) | — |
| `GEMINI_MODEL` | Model to use | `gemini-2.5-flash` |
| `PORT` | Server port | `3000` |

## Project structure

```
feeltweet/
├─ server.js            # Express server + Gemini proxy (reads the key here)
├─ public/              # Web interface (index.html, app.js, styles.css)
├─ extension/           # Chrome/Edge extension (MV3 popup)
├─ install-service.js   # Install Windows service (node-windows)
├─ uninstall-service.js # Uninstall Windows service
├─ .env.example         # Environment variable template (no key)
└─ package.json
```

---

## Security & privacy

- This app is designed for **local use**. Your API key lives only on your machine in the `.env` file and is never sent to the client.
- The `.env` file is in `.gitignore`, so **your key won't be accidentally pushed to GitHub.**
- If you want to deploy it publicly, you'll additionally need to hide the key, add access control (rate limiting / auth), and configure CORS.

## License

MIT (feel free to change it).

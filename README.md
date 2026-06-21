# BigQuery Release Notes Explorer & Tweet Composer

A modern, responsive web application built with Python Flask and plain vanilla HTML, JavaScript, and CSS. It fetches the Google BigQuery Release Notes Atom feed, presents them in a premium obsidian-themed UI, allows searching and filtering, and features a mock Tweet Composer to easily format and share updates on X (Twitter).

---

## 🌟 Features

- **Automated RSS Fetching**: Periodically pulls the latest XML/Atom release notes feed from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.
- **Smart Backend Caching**: Caches parsed results in memory for 10 minutes to maintain fast load times and avoid rate limits.
- **Rich Dashboard UI**:
  - Ambient glowing background grids.
  - Interactive categorization tabs (Features, Announcements, Issues, Changes).
  - Fuzzy keyword search filters updates in real-time.
  - Instant refresh button with smooth spinner micro-animations.
- **Custom Tweet Composer Modal**:
  - Mimics the official Twitter/X Web Composer.
  - Generates auto-drafted updates containing headlines and links.
  - Character counter with a circular progress indicator (transitions from Blue to Amber/Red on limit).
  - Quick-tag injectors (`#BigQuery`, `#GCP`, etc.).
  - Real-time mockup card rendering how it will look on X.
  - Opens X's official Tweet Intent endpoint in a popup window to share.

---

## 📁 File Structure

- [app.py](file:///C:/Users/mpoul/OneDrive/Documents/agy-cli-projects/bq-releases-notes/app.py): Flask application server. Handles routing, fetching XML feed, parsing HTML elements, splitting updates, caching, and serving JSON endpoints.
- [templates/index.html](file:///C:/Users/mpoul/OneDrive/Documents/agy-cli-projects/bq-releases-notes/templates/index.html): Semantic HTML5 template, loaded with Google fonts (Outfit, Plus Jakarta Sans, JetBrains Mono) and layout structure.
- [static/css/style.css](file:///C:/Users/mpoul/OneDrive/Documents/agy-cli-projects/bq-releases-notes/static/css/style.css): Custom CSS stylesheet containing layout styling, design tokens, ambient background glows, variables, timeline layouts, and Twitter layout mockup rules.
- [static/js/main.js](file:///C:/Users/mpoul/OneDrive/Documents/agy-cli-projects/bq-releases-notes/static/js/main.js): Frontend JS controller. Coordinates state, handles AJAX fetching, search, filter buttons, modal transitions, and Twitter sharing callbacks.

---

## 🚀 How to Run

1. Make sure you are in the project folder:
   ```powershell
   cd "C:\Users\mpoul\OneDrive\Documents\agy-cli-projects\bq-releases-notes"
   ```
2. Run the Flask application:
   ```powershell
   C:\Users\mpoul\AppData\Local\Python\bin\python.exe app.py
   ```
3. Open your browser and navigate to:
   [http://127.0.0.1:5000](http://127.0.0.1:5000)

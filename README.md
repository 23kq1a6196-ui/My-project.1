# Talk-to-Market Ecosystem
**An Internet-Independent Mobile Suite for Grocery Management and Offline QR Checkout**

## Folder Structure (Open in Visual Studio Code)
```
talk-to-market-ecosystem/
├── index.html          # Main responsive UI (Customer, Shopkeeper Verify, MunshiG Inventory)
├── manifest.json       # PWA Web App Manifest for installable mobile experience
├── sw.js               # Service Worker (Cache-First offline asset caching)
├── css/
│   └── styles.css      # Clean mobile-first stylesheet (zero external frameworks)
└── js/
    ├── db.js           # Offline LocalStorage DB + Rule-Based Auto-Categorizer
    ├── voiceParser.js  # Web Speech API (en-IN) + Natural Language Command Parser
    ├── qrEngine.js     # Offline FNV-1a Dual-Hash Signature & QR Canvas Matrix Renderer
    └── app.js          # Main UI Controller, Barcode Scanner & Anti-Replay Verification
```

## How to Run in Visual Studio Code (VS Code)
1. Unzip `talk-to-market-ecosystem-vscode.zip` and open the `talk-to-market-ecosystem` folder in **VS Code** (`File -> Open Folder`).
2. **Recommended (enables PWA Service Worker + Camera):**
   - Install the **Live Server** extension by Ritwick Dey in VS Code, right-click `index.html`, and click **Open with Live Server**.
   - Or open the VS Code terminal (`Ctrl + ~`) and run:
     ```bash
     python -m http.server 8080
     ```
     Then open `http://localhost:8080` in Chrome.
3. **Quickest (no server needed):** Double-click `index.html` directly in Chrome.

## Live Demo Flow for B.Tech Project Review
1. **Show Internet Independence:** Open Chrome DevTools -> **Network** tab -> toggle **Offline** (or disconnect Wi-Fi) and refresh — the app still loads via `sw.js` and local storage.
2. **Voice & Auto-Categorization (`js/voiceParser.js` + `js/db.js`):** Click the microphone or type `"add 2 basmati rice and 1 organic honey"` to show NLP parsing and automatic category assignment.
3. **Offline QR Checkout (`js/qrEngine.js`):** Click **Generate Offline Checkout QR** to create a signed bill payload (`T2M-...` signature) rendered directly on an HTML5 `<canvas>`.
4. **Tamper Detection & Anti-Replay (`js/app.js`):** Switch to **Shopkeeper QR Verify**, test **Test Tampered QR** (rejected due to hash mismatch), then click **Load Latest Customer QR** -> **Approve Bill & Deduct Local Stock** (re-verifying the same QR blocks replay).

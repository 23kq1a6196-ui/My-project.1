# Talk-to-Market Ecosystem

**An Internet-Independent Suite for Grocery Management and QR Verification**

## 1. Project Overview

The **Talk-to-Market Ecosystem** is an internet-independent grocery management application designed to simplify grocery entry, inventory management, and QR-based checkout verification.

The application provides customer, shopkeeper, and inventory-management workflows. It is designed to support key operations offline using browser-based storage and cached application files.

### Key Features

- **Voice-based grocery entry:** Add grocery items using natural-language voice commands.
- **Automatic item categorization:** Categorize grocery items using the application's rule-based categorizer.
- **Offline support:** Use cached application assets and locally stored data when an internet connection is unavailable, after the application has been loaded.
- **QR-based checkout:** Generate a QR code containing a signed bill payload for checkout.
- **Shopkeeper verification:** Verify QR bill data and reject altered or repeated QR submissions.
- **Local stock update:** Approve a valid bill and deduct the corresponding stock locally.

## Project Information

**Project Guide:** Y. Aruna

## 2. Team Details and Contributions

| S. No. | Name | Roll Number |
|---|---|---|
| 1 | Puni Ganga Bhavani | 23KQ1A6196 |
| 2 | Shaik Fouziya | 23KQ1A6186 |
| 3 | Shaik Shaheed | 23KQ1A61C5 |
| 4 | Murugudu Mahesh Babu | 24KQ5A6108 |
| 5 | Bondalakunta Avinash | 23KQ1A61C9 |

*Individual contribution details can be added after the team confirms each member's responsibilities.*

## 3. Technologies Used

| Technology / Component | Purpose |
|---|---|
| HTML | Application page structure |
| CSS | Responsive user interface styling |
| JavaScript | Application logic and user interactions |
| Web Speech API | Voice input and speech recognition |
| LocalStorage | Local browser data storage |
| Service Worker | Offline caching of application assets |
| QR Canvas Renderer | Display QR codes in the application |
| Visual Studio Code | Project development |
| GitHub | Source-code hosting and version control |

## 4. Installation and Setup

### Requirements

- Visual Studio Code
- A modern web browser
- Live Server extension (recommended), or Python installed to run a local server
- Microphone access for voice input
- Camera access if using QR scanning through the browser

### Installation

**Step 1: Download or clone the repository**

```bash
git clone https://github.com/23kq1a6196-ui/My-project.1.git
```

**Step 2: Open the project**

Open the downloaded project folder in Visual Studio Code.

**Step 3: Start the application**

Recommended: Open `index.html` using the VS Code **Live Server** extension.

Alternatively, open a terminal in the project folder and run:

```bash
python -m http.server 8080
```

Then open this address in your browser:

```text
http://localhost:8080
```

**Step 4: Test the application**

Try adding grocery items, generating a customer QR bill, and verifying the QR code in the shopkeeper section.

> Note: Offline support works after the application assets have been cached by the service worker. Browser permissions and support may affect voice input and camera-based scanning.

## 5. Sample Output and Demo Flow

The following steps demonstrate the main application workflow:

1. Open the application and allow the required browser permissions.
2. Enter a grocery command, for example: `add 2 basmati rice and 1 organic honey`.
3. Check the recognized items and their automatic categories.
4. Generate the customer's QR bill.
5. Open the shopkeeper verification section and scan or load the latest customer QR.
6. Verify the bill. A modified QR payload should be rejected.
7. Approve a valid bill to deduct the corresponding local stock.
8. Try submitting the same QR again to test duplicate/replay prevention.

Add screenshots of the running application here when available.

## 6. Repository Layout

```text
talk-to-market-ecosystem/
├── index.html          # Main application interface
├── manifest.json       # Progressive Web App manifest
├── sw.js               # Service worker for offline asset caching
├── css/
│   └── styles.css      # Application styling
└── js/
    ├── db.js           # Local data storage and item categorization
    ├── voiceParser.js  # Voice input and natural-language command parser
    ├── qrEngine.js     # QR payload signing and QR canvas rendering
    └── app.js          # Main UI controller and verification workflow
```

## 7. Future Enhancements

- Add secure user authentication and role-based access.
- Use stronger cryptographic signatures for QR bill verification.
- Synchronize inventory across devices when internet connectivity is available.
- Add reports for daily sales and stock levels.
- Improve product search and barcode support.
- Add backup and restore options for locally stored data.
- Improve accessibility and support for additional Indian languages.

## 8. Limitations

- LocalStorage data is stored in the browser and may not automatically synchronize across devices.
- Offline operation depends on the application being loaded and its assets being cached.
- Voice recognition depends on browser support, microphone permission, and device capabilities.
- The current FNV-1a dual-hash mechanism is a lightweight integrity check, not a production-grade cryptographic signature. It should not be treated as secure authentication for real financial transactions.
- Camera-based QR scanning depends on browser support and camera permission.

---

## Project Repository

[Talk-to-Market Ecosystem on GitHub](https://github.com/23kq1a6196-ui/My-project.1)

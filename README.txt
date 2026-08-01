╔══════════════════════════════════════════════════════════════════╗
║            FLIPKART SNIPER DASHBOARD — SETUP GUIDE              ║
║                     Windows Edition                              ║
╚══════════════════════════════════════════════════════════════════╝

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 1 — Install Python 3.11+
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Download: https://www.python.org/downloads/
  ✓ IMPORTANT: Check "Add Python to PATH" during install
  ✓ After install, open Command Prompt and verify:
      python --version

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 2 — Install dependencies
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Open Command Prompt in this folder (where README.txt is), then run:

    pip install -r requirements.txt
    playwright install chromium

  This installs all Python packages and the Chromium browser.
  (Only needed once)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 3 — Run the dashboard
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  In Command Prompt, navigate to the dashboard folder:

    cd dashboard
    python server.py

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 4 — Open the dashboard
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Open your browser and go to:
    http://localhost:8000

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 5 — Configure settings
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Click the ⚙️ settings icon in the top-right corner.

  For MeowSMS:
    → Enter your MeowSMS API key
    → Service code: fk (for Flipkart) — change if needed
    → Country: 22 (India)

  For Firebase:
    → Enter your Firebase Realtime DB URL
      (e.g. https://your-project-default-rtdb.firebaseio.com)
    → Choose scan mode: Normal / Deep / Deepest

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 6 — Start automation
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  1. Select provider: MeowSMS or Firebase
  2. Set number of tabs (1–5)
  3. Set speed (Slow / Normal / Fast)
  4. Click ▶ START
  5. Chromium tabs will open automatically

  DO NOT close any browser tab — they stay open on purpose.
  Click START again for the next batch of numbers.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
OTP RETRY LOGIC
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  • Waits 30 seconds for OTP after requesting
  • If no OTP: clicks "Resend OTP" on Flipkart (attempt 1)
  • If still no OTP after 30s: resends again (attempt 2)
  • After 2 retries with no OTP: a FAILURE DIALOG appears showing:
      Phone number
      Firebase URL
      Device ID
  You can then close/dismiss that entry manually.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
USED ACCOUNTS (data/used.txt)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  After each successful login, the device ID (Firebase) or phone
  number (MeowSMS) is saved to data/used.txt.
  
  On startup, already-used entries are skipped automatically.
  This ensures each account is only logged in once.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FOLDER STRUCTURE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  flipkart-sniper/
  ├── README.txt          ← You are here
  ├── requirements.txt    ← Python dependencies
  ├── .env.example        ← Optional: set keys via environment
  ├── dashboard/
  │   ├── server.py       ← Main backend server
  │   ├── config.json     ← Auto-created on first run
  │   └── static/
  │       ├── index.html  ← Dashboard UI
  │       ├── style.css   ← Styling
  │       └── app.js      ← Frontend logic
  └── data/
      ├── used.txt        ← Successful logins (auto-created)
      └── failed.csv      ← Failed OTP attempts (auto-created)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SYSTEM REQUIREMENTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  CPU: Intel i3 6th gen or better
  RAM: 4GB+ (1-2 tabs recommended for best performance)
  OS:  Windows 10/11
  Net: Stable internet connection

  💡 TIP FOR LOW RAM:
     Set Tabs = 1 or 2
     Set Speed = Slow
     This reduces memory pressure significantly.

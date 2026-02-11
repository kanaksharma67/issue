import pandas as pd
import json

input_file = r"public/AGRA GRID MAP CORDINATE 200X200.xlsx"
output_file = r"public/AGRA_GRID_MAP_200x200.json"

# Load Excel file
xlsx = pd.ExcelFile(input_file)

all_sheets = {}

for sheet in xlsx.sheet_names:
    df = pd.read_excel(xlsx, sheet_name=sheet)
    all_sheets[sheet] = df.to_dict(orient="records")

# Save as JSON
with open(output_file, "w", encoding="utf-8") as f:
    json.dump(all_sheets, f, indent=4, ensure_ascii=False)

print("Conversion successful!")
#  npm run dev:electron
#   npm install
#   npm run dist
# Fixed the error
# Updated front/electron/main.js so dev mode points to the real backend script at ../backend/run_server.py (sibling of front). It now runs with cwd set to ../backend, so the file is found and the backend starts.
# How to run in dev (desktop window, auto-backend)
# 1) Backend venv ready.
# 2) In C:\Users\HP\test-intranet\front:
# Optionally set Python path:
# set BACKEND_PYTHON=..\backend\venv\Scripts\python.exe
# Start dev:
# npm run dev:electron
# This starts Vite, launches Electron, and Electron starts the backend via Python (dev loads http://localhost:5173).
# How to build a single-click .exe (offline)
# 1) Build backend exe (only when backend changes):
# In backend (venv active):
#      pip install pyinstaller     pyinstaller --onefile --add-data "database.db;." run_server.py
# Copy exe for packaging:
#      if (-not (Test-Path ..\front\backend)) { New-Item -ItemType Directory -Path ..\front\backend | Out-Null }     Copy-Item .\dist\run_server.exe ..\front\backend\run_server.exe -Force
# 2) Set frontend API base URL (create file manually, since .env is ignored):
# front/.env with: VITE_API_BASE_URL=http://127.0.0.1:8000
# 3) Build desktop installer:
# In front: npm install (if not already)
# npm run dist
# The installer/exe will be in front/release/.
# 4) Run by double-click:
# Double-click the generated installer/exe in front/release/. The installed app will auto-start the bundled backend (run_server.exe) and open the Electron window. No terminal needed. It runs fully offline using database.db.
# If you just want to run the packaged app (after npm run dist):
# Go to front/release/, double-click the installer/exe, then launch the installed app from the shortcut. Backend + frontend start automatically.

# Running DocFlow Locally

## Prerequisites

- **Python 3.11+**
- **Node.js 18+** and **npm**
- **Tesseract OCR** (for the OCR Scanner feature on Windows):
  ```powershell
  winget install UB-Mannheim.TesseractOCR
  ```
  > If `tesseract` is not recognized after installing, restart your terminal or add `C:\Program Files\Tesseract-OCR` to your system `PATH`.

---

## 1. Run the Backend (`back-end/`)

```powershell
cd back-end
.\venv\Scripts\python.exe app.py
```

If you need to install or update Python dependencies first:

```powershell
cd back-end
.\venv\Scripts\pip.exe install -r requirements.txt
.\venv\Scripts\python.exe app.py
```

The Flask API server will start on `http://127.0.0.1:5000`.

---

## 2. Run the Frontend (`front-end/`)

Open a second terminal:

```powershell
cd front-end
npm install
npm run dev
```

The Vite dev server will start (typically on `http://localhost:5173`). When running on `localhost` or `127.0.0.1`, the frontend automatically connects to `http://127.0.0.1:5000`.

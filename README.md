# InfraSense AI — AIoT Road Infrastructure Intelligence

**Sense. Map. Analyze. Prioritize.**

Live App: **[https://infrasenseai.online](https://infrasenseai.online)** · Interactive Demo: **[https://infrasenseai.online/demo](https://infrasenseai.online/demo)** · Platform Overview: **[https://infrasenseai.online/overview](https://infrasenseai.online/overview)**

InfraSense AI is an end-to-end AIoT road condition monitoring platform that combines **YOLOv8 computer vision**, **ESP32 + SW-420 vibration & GPS edge sensors**, **ThingSpeak cloud telemetry**, and a **multi-role GIS & maintenance dashboard** to detect potholes, estimate repair costs, and prioritize road repairs.

---

## Live Deployment Architecture

| Surface | URL / Path | Stack | Hosting |
| :--- | :--- | :--- | :--- |
| **Full AIoT Dashboard** | `https://infrasenseai.online` | React 19, Vite, Tailwind, Leaflet, Recharts, jsPDF | Vercel (`/public/app` + `/api/*`) |
| **Interactive Demo Deck** | `https://infrasenseai.online/demo` | Responsive 5-slide presentation + live simulator | Vercel |
| **Platform Overview** | `https://infrasenseai.online/overview` | Next.js 16 (App Router), TypeScript, Tailwind CSS v4 | Vercel |
| **Live Telemetry & API** | `https://infrasenseai.online/api/*` | Next.js API Routes + ThingSpeak Channel `3299005` | Vercel |
| **Dedicated Socket/SQLite Server** | `./backend` | Node.js, Express, Socket.IO, `better-sqlite3` | Railway / Render / Docker |
| **Edge Vision Inference** | `./ai-service` | Python FastAPI, Ultralytics YOLOv8 (`yolov8n.pt`) | Local / Docker / GPU Host |
| **IoT Sensor Firmware** | `./iot/esp32_vibration.ino` | ESP32, SW-420 vibration sensor, Wi-Fi, ThingSpeak | Edge Hardware |

---

## Repository Structure

```text
infrasenseai/
├── app/                  # Next.js App Router pages (/demo, /overview, /solution, /api/*)
├── components/           # Reusable Next.js UI & interactive demo presentation components
├── content/              # Factual platform and company content
├── lib/                  # Live telemetry store, ThingSpeak sync, and utilities
├── public/app/           # Built React + Vite operational dashboard served at /
├── frontend/             # React + Vite + Tailwind + Leaflet dashboard source
├── backend/              # Express + SQLite + Socket.IO + NextGen fusion pipeline
├── ai-service/           # Python FastAPI YOLOv8 pothole detection service
├── iot/                  # ESP32 Arduino sketch for vibration & GPS telemetry
├── docker-compose.yml    # Full multi-container local setup (frontend, backend, ai-service)
└── render.yaml           # Optional Render blueprint for persistent Express/SQLite backend
```

---

## Key Capabilities

- **Full Multi-Role Dashboard (`/`)**:
  - **Official Admin & SuperAdmin**: Jurisdiction-aware filtering (State & District), severity-coded GIS maps & heatmaps, repair lifecycle management (`detected` → `confirmed` → `in_repair` → `repaired`), daily/monthly/yearly PDF report export, and real-time alert feeds.
  - **Citizen Safety Portal**: Auto-located district hazard view and GPS proximity alerts.
  - **One-Click Evaluation Access**: Instant Admin Demo and Citizen Demo buttons on `/` (or SuperAdmin credentials `admin` / `admin123`).
- **Responsive Interactive Demo (`/demo`)**: Slide-deck & scroll modes with keyboard/touch navigation, interactive system pipeline inspector, and live YOLOv8 / ESP32 detection simulator connected to `/api/analytics`.
- **Automated Repair Estimation**: Estimates cavity area, volume (`0.05 m` depth model), and repair cost (`₹4,000 / m³`) from bounding box dimensions.
- **Hardware + Cloud Sync**: Polls ThingSpeak Channel `3299005` for live ESP32 vibration telemetry (`field1`–`field6`).

---

## Quick Start (Local Development)

### 1. Run the Next.js Site + Integrated App + API
```bash
npm install
npm run dev
```
Open `http://localhost:3000`, `http://localhost:3000/demo`, or `http://localhost:3000/overview`.

### 2. Run the Standalone Express + SQLite Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev   # http://localhost:5001
```

### 3. Run the React Dashboard Dev Server (Optional Hot-Reload)
```bash
cd frontend
npm install
npm run dev   # http://localhost:5173/
```

### 4. Run the YOLOv8 AI Inference Service (Optional)
```bash
cd ai-service
pip install -r requirements.txt
python3 main.py   # http://localhost:8000
```

### 5. Docker Compose
```bash
docker-compose up -d
```

---

## API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health & ThingSpeak sync status |
| `GET` | `/api/potholes` | List detections (supports `status`, `severity`, `state`, `district`) |
| `POST` | `/api/pothole` | Submit AI camera or manual pothole detection |
| `PATCH` | `/api/admin/pothole/:id` | Update repair status, severity, or maintenance notes |
| `GET` | `/api/sensors` | Recent ESP32 vibration readings |
| `POST` | `/api/sensor` | Ingest ESP32 vibration telemetry packet |
| `GET` | `/api/analytics` | Road Health Index, severity counts, risk hotspots & trends |
| `GET` | `/api/reports?period=daily\|monthly\|yearly` | Aggregated maintenance & cost report |
| `GET` | `/api/thingspeak/latest` | Live feeds from ThingSpeak Channel `3299005` |

---

## Author & Attribution

- **Founder & Lead Engineer:** Saqib Ahmad Bhat
- **Institution:** Government College of Engineering, Tirunelveli · Mentor: Prof. G. Sona
- **Domain:** [https://infrasenseai.online](https://infrasenseai.online)

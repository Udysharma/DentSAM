<div align="center">

<img src="./screenshots/logo.png" alt="DentSAM Logo" width="120" />

# DentSAM

### AI-Powered Dental X-Ray & OPG Analysis Platform

*Detect dental anomalies instantly using state-of-the-art YOLO11 deep learning*

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-4.9-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=flat-square&logo=node.js)](https://nodejs.org)
[![Python](https://img.shields.io/badge/Python-FastAPI-3776AB?style=flat-square&logo=python)](https://python.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb)](https://mongodb.com)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Storage-3448C5?style=flat-square&logo=cloudinary)](https://cloudinary.com)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker)](https://docker.com)

</div>

---

## 📸 Screenshots

### Dashboard / Home
![Dashboard Screenshot](./screenshots/dashboard.png)

---

### X-Ray Upload & AI Analysis
![X-Ray Analysis](./screenshots/xray-analysis.png)

---

### AI Detection with Bounding Boxes
![AI Detection](./screenshots/ai-detection.png)

---

### Fullscreen Viewer
![Fullscreen Viewer](./screenshots/fullscreen-viewer.png)

---

### Patient Management
![Patient Management](./screenshots/patient-management.png)

---

### Generated PDF Report
![PDF Report](./screenshots/pdf-report.png)

---

## 📌 Overview

**DentSAM** is a full-stack healthcare web application that empowers dental professionals to analyze panoramic dental X-rays and OPG (Orthopantomogram) radiographs using artificial intelligence.

In seconds, the system detects conditions like dental caries, infections, impacted teeth, and more — overlaying precise AI bounding boxes on the image, generating a professional PDF diagnostic report, and automatically saving everything to the cloud under the patient's record.

> ⚕️ **Disclaimer:** DentSAM is an educational and research tool. It is not a substitute for professional dental diagnosis.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🩻 **OPG Upload** | Drag-and-drop or browse to upload any dental X-ray or OPG |
| 🤖 **YOLO11 Detection** | Real-time AI inference detects 6 dental conditions |
| 📄 **Auto PDF Reports** | Generates and saves professional diagnostic PDFs to Cloudinary |
| 🔍 **Fullscreen Viewer** | Dedicated fullscreen mode with pan & zoom |
| 🖱️ **Interactive Canvas** | Pan, zoom, and click individual detections for details |
| 👤 **Patient Auto-Fill** | Enter a Clinic ID to auto-load patient demographics |
| ☁️ **Cloud Storage** | X-rays and PDF reports stored securely in Cloudinary |
| 🔐 **Secure Auth** | JWT-based login + OTP email verification |
| 🌐 **Google OAuth** | Sign in with Google via Passport.js |
| 📧 **Email Notifications** | Branded dark-theme OTP delivery via Brevo Transactional REST API |
| 💬 **AI Chatbot** | Integrated Groq-powered chatbot for quick queries |
| 📊 **X-Ray History** | View full history of past X-rays per patient |

---

## 🦷 Detectable Conditions

| Condition | Severity | Recommended Action |
|---|---|---|
| **BDC-BDR** (Badly Decayed) | Extreme | Extraction likely indicated |
| **Caries** | Moderate | Restorative treatment (filling) |
| **Fractured Teeth** | High | Crown, splint, or extraction |
| **Healthy Teeth** | None | Maintain routine hygiene |
| **Impacted Teeth** | Moderate | Monitor; evaluate for surgery |
| **Infection** | Severe | RCT or antibiotics |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                          DentSAM Platform                           │
├─────────────────┬───────────────────────┬───────────────────────────┤
│   Frontend      │      Backend          │      AI Service           │
│  React 18 + TS  │  Node.js 20 + Express │   Python + FastAPI        │
│  Vite + Nginx   │  MongoDB + Mongoose   │                           │
│  jsPDF          │  JWT + Brevo REST API │   YOLO11 (best5.pt)       │
│  framer-motion  │  Multer + Cloudinary  │   MobileSAM               │
│  react-zoom-    │  Passport (OAuth)     │   ROI CNN Model           │
│  pan-pinch      │  Groq SDK             │   OpenCV + scikit-image   │
│  Port: 4000     │  Port: 4001           │   Port: 4002              │
└────────┬────────┴───────────┬───────────┴───────────────────────────┘
         │                   │
         └──────────────► Cloudinary (Images + PDFs)
                            │
                            └──────────────► MongoDB Atlas (Patient Records)
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js v20+
- Python 3.10+
- Docker & Docker Compose (recommended)
- MongoDB Atlas account
- Cloudinary account

### 1. Clone the Repository

```bash
git clone https://github.com/Udysharma/DentSAM.git
cd DentSAM
```

### 2. Set Up Environment Variables

```bash
cp dentsam-backend/.env.example dentsam-backend/.env
```

Fill in your credentials:

| Variable | Description |
|---|---|
| `MONGOURI` | Your MongoDB Atlas connection string |
| `ACCESS_TOKEN_SECRET` | Long random secret (use `openssl rand -hex 32`) |
| `REFRESH_TOKEN_SECRET` | A different long random secret |
| `BREVO_API_KEY` | Brevo Transactional Email API Key (`xkeysib-...`) |
| `BREVO_TEMPLATE_ID` | Brevo Email Template ID (default: `3`) |
| `CLOUDINARY_CLOUD_NAME` | Your Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Your Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Your Cloudinary API secret |
| `CLIENT_ID` | Google OAuth client ID |
| `CLIENT_SECRET` | Google OAuth client secret |
| `GOOGLE_CALLBACK_URL` | Google OAuth callback URL |
| `GROQ_API_KEY` | Groq API key for AI chatbot |
| `AI_MODEL_URL` | URL of the running Python AI service |

---

## 🐳 Running with Docker Compose (Recommended)

The easiest way to run all 3 services at once:

```bash
# Build and start all services
docker compose up --build -d

# View logs
docker compose logs -f

# Stop all services
docker compose down
```

| Service | URL |
|---|---|
| 🖥️ Frontend | http://localhost:4000 |
| ⚙️ Backend API | http://localhost:4001 |
| 🤖 AI Service | http://localhost:4002 |

---

## 🛠️ Running Manually (Without Docker)

### Install Dependencies

```bash
# Backend
cd dentsam-backend && npm install

# Frontend
cd ../dentsam-frontend && npm install

# AI Service
cd ../dentsam-ai && pip install -r requirements.txt
```

### Start Each Service

```bash
# Backend (port 4001)
cd dentsam-backend && npm run dev

# Frontend (port 4000)
cd dentsam-frontend && npm start

# AI Service (port 4002)
cd dentsam-ai && python object_detector.py
```

Then open **http://localhost:4000** in your browser.

---

## 📁 Project Structure

```
DentSAM/
├── dentsam-frontend/           # React 18 + TypeScript UI (Vite)
│   ├── src/
│   │   ├── Components/         # All page components
│   │   ├── context/            # React Context providers
│   │   ├── config/             # API config & constants
│   │   └── lib/                # Axios instance
│   ├── Dockerfile
│   └── nginx.conf              # Nginx config for production
│
├── dentsam-backend/            # Node.js 20 + Express + TypeScript
│   ├── src/
│   │   ├── controllers/        # Route handlers
│   │   ├── models/             # Mongoose schemas
│   │   ├── routes/             # API route definitions
│   │   ├── helpers/            # Utilities (OTP, upload, tokens)
│   │   ├── middlewares/        # Auth & validation
│   │   └── config/             # Passport & Cloudinary config
│   └── Dockerfile
│
├── dentsam-ai/                 # Python AI inference service
│   ├── object_detector.py      # FastAPI + YOLO11 detection endpoint
│   ├── best5.pt                # YOLO11 model weights
│   ├── mobile_sam.pt           # MobileSAM model weights
│   ├── roi_cnn_model.pth       # ROI CNN model weights
│   ├── requirements.txt
│   └── Dockerfile
│
├── k8s/                        # Kubernetes manifests
│   ├── 00-namespace.yaml
│   ├── 01-ai.yaml
│   ├── 02-backend-secret.yaml
│   ├── 03-backend.yaml
│   └── 04-frontend.yaml
│
└── docker-compose.yml          # Orchestrates all 3 services
```

---

## ☁️ Deployment

### Option 1 — Docker Compose on a VPS

```bash
git clone https://github.com/Udysharma/DentSAM.git
cd DentSAM
# Fill in dentsam-backend/.env
docker compose up --build -d
```

### Option 2 — Cloud Platforms (Free Tier)

| Service | Platform | Notes |
|---|---|---|
| **Frontend** | [Vercel](https://vercel.com) / [Netlify](https://netlify.com) | Set `VITE_API_BASE_URL` build arg |
| **Backend** | [Render](https://render.com) / [Railway](https://railway.app) | Set all env vars in dashboard |
| **AI Service** | [Render](https://render.com) (Docker) | Needs ~1GB+ RAM for YOLO models |
| **Database** | [MongoDB Atlas](https://cloud.mongodb.com) | Free M0 tier available |
| **Storage** | [Cloudinary](https://cloudinary.com) | Free tier available |

### Option 3 — Kubernetes

```bash
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/02-backend-secret.yaml   # Fill secrets first
kubectl apply -f k8s/01-ai.yaml
kubectl apply -f k8s/03-backend.yaml
kubectl apply -f k8s/04-frontend.yaml
```

---

## 🤝 Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](./LICENSE) file for details.

---

<div align="center">

Made with ❤️ by **Udy Sharma**

</div>

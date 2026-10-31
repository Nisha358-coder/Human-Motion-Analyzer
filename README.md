# Human Motion Analyzer
### Academic Portfolio Project: Visual Computing, Human Pose Estimation & Biomechanical Kinematics

[![Python 3.11+](https://img.shields.io/badge/Python-3.11%20%7C%203.13-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-1.0.0-009688.svg)](https://fastapi.tiangolo.com/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Tasks%201.1-007FFF.svg)](https://developers.google.com/mediapipe)
[![React 18](https://img.shields.io/badge/React-18.3-61DAFB.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6.svg)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC.svg)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 1. Executive Summary & Core Objective

**Human Motion Analyzer** is an end-to-end desktop web application designed to demonstrate the real-world convergence of **computer vision**, **deep-learning pose landmark estimation**, and **vector kinematics**.

Users upload video footage of an individual performing physical movements (e.g., bodyweight squats, bicep curls, gait, rehabilitation exercises). The system genuinely decodes the video frame-by-frame, performs inference using Google MediaPipe's 33-point BlazePose neural topology, calculates planar joint-angle time series using vector algebra, detects keyframe extrema (e.g., maximum flexion events), and provides an interactive visual dashboard for researchers, students, and practitioners.

> [!IMPORTANT]
> **Scientific Integrity & Academic Scope:**
> This system estimates **2D planar projected kinematics** from standard monocular camera recordings. It is designed for academic demonstration and computer-vision engineering portfolios. It does **not** claim clinical diagnostic accuracy, validated medical rehabilitation certification, or full 3D spatial triangulation.

---

## 2. System Architecture

The application adopts a decoupled, modern client-server architecture:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + Vite + TS)                    │
│                                                                        │
│  [Overview Dashboard]  [Motion Analysis]  [Results Dashboard]          │
│  [Results History]     [Methodology]      [System Status]              │
│  ────────────────────────────────────────────────────────────          │
│  • Recharts Angle Time-Series    • Synchronized Frame Scrubber         │
│  • Bilateral Symmetry Charts     • Keyframe Highlights Carousel        │
│  • Video & HUD Playback          • CSV / JSON Exporters                │
└───────────────────────────────────▲────────────────────────────────────┘
                                    │ HTTP / REST / Multipart
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        BACKEND (FastAPI + Python)                      │
│                                                                        │
│  ┌───────────────────────┐   ┌──────────────────────────────────────┐  │
│  │   FastAPI Endpoints   │   │        Computer Vision Engine        │  │
│  │  • /api/health        │   │  • OpenCV VideoCapture & VideoWriter │  │
│  │  • /api/analyze       │──▶│  • MediaPipe Tasks PoseLandmarker    │  │
│  │  • /api/analysis/{id} │   │  • Vector Geometry Angle Engine      │  │
│  │  • /api/history       │   │  • Keyframe & HUD Renderer           │  │
│  └───────────────────────┘   └──────────────────────────────────────┘  │
│                                                   │                    │
│                                                   ▼                    │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                        Persistence Layer                         │  │
│  │  • SQLite3 (motion_analysis.db - structured metrics & history)    │  │
│  │  • Local File Storage (data/uploads, data/outputs, data/thumbs)  │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Mathematical Formulation

### 3.1. Joint-Angle Computation via Vector Dot Product

Consider an anatomical joint vertex $B = (x_B, y_B)$ connected to a proximal landmark $A = (x_A, y_A)$ and a distal landmark $C = (x_C, y_C)$.

1. **Construct directional vectors:**
   $$\mathbf{u} = \vec{BA} = (x_A - x_B, \; y_A - y_B)$$
   $$\mathbf{v} = \vec{BC} = (x_C - x_B, \; y_C - y_B)$$

2. **Compute Euclidean dot product and L2 norms:**
   $$\mathbf{u} \cdot \mathbf{v} = u_x v_x + u_y v_y$$
   $$\|\mathbf{u}\| = \sqrt{u_x^2 + u_y^2}, \quad \|\mathbf{v}\| = \sqrt{v_x^2 + v_y^2}$$

3. **Clamp cosine value to guard against floating-point instability:**
   In computational float arithmetic, rounding can cause $\frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\| \|\mathbf{v}\|}$ to evaluate to $1.00000000002$ or $-1.00000000002$, which causes $\arccos$ to return `NaN`. We strictly clamp:
   $$\cos(\theta) = \max\left(-1.0, \; \min\left(1.0, \; \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\| \|\mathbf{v}\|}\right)\right)$$

4. **Convert radians to degrees:**
   $$\theta^\circ = \arccos(\cos(\theta)) \times \frac{180}{\pi}$$

### 3.2. Primary Biomechanical Triplets

| Joint | Proximal ($A$) | Vertex ($B$) | Distal ($C$) | Anatomical Motion |
|---|---|---|---|---|
| **Left Elbow** | Left Shoulder (11) | Left Elbow (13) | Left Wrist (15) | Flexion / Extension |
| **Right Elbow** | Right Shoulder (12) | Right Elbow (14) | Right Wrist (16) | Flexion / Extension |
| **Left Knee** | Left Hip (23) | Left Knee (25) | Left Ankle (27) | Flexion / Extension |
| **Right Knee** | Right Hip (24) | Right Knee (26) | Right Ankle (28) | Flexion / Extension |
| **Left Shoulder**| Left Hip (23) | Left Shoulder (11) | Left Elbow (13) | Abduction / Elevation |
| **Right Shoulder**| Right Hip (24) | Right Shoulder (12)| Right Elbow (14) | Abduction / Elevation |
| **Left Hip** | Left Shoulder (11) | Left Hip (23) | Left Knee (25) | Hip Flexion / Extension |
| **Right Hip** | Right Shoulder (12)| Right Hip (24) | Right Knee (26) | Hip Flexion / Extension |

### 3.3. Bilateral Symmetry Index

Bilateral symmetry assesses kinematic equivalence between left and right paired limbs:
$$\text{Symmetry}(\%) = \max\left(0.0, \; 100 \times \left(1.0 - \frac{|\mu_{\text{left}} - \mu_{\text{right}}|}{\max(\mu_{\text{left}}, \mu_{\text{right}}, 1.0)}\right)\right)$$
A score of $100\%$ indicates symmetric kinematics; lower values highlight unilateral compensation or asymmetry.

---

## 4. Directory & File Structure

```
human-motion-analyzer/
├── backend/
│   ├── __init__.py
│   ├── main.py                  # FastAPI application, CORS, static routes, lifespan
│   ├── config.py                # File paths, thresholds, upload constraints
│   ├── database.py              # SQLite3 schema, migrations, CRUD helpers
│   ├── models/                  # Local cache directory for MediaPipe .task models
│   ├── schemas/
│   │   ├── __init__.py
│   │   └── motion.py            # Pydantic request/response models
│   ├── services/
│   │   ├── __init__.py
│   │   ├── geometry.py          # Vector angle math, summary stats, symmetry
│   │   ├── pose_detector.py     # MediaPipe Tasks PoseLandmarker service
│   │   └── video_processor.py   # OpenCV video decoding, skeleton overlay, keyframes
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── health.py            # Diagnostic check endpoint (/api/health)
│   │   ├── analysis.py          # /api/analyze, /api/analysis/{id}, CSV/JSON export
│   │   └── history.py           # /api/history list & delete
│   └── tests/
│       ├── __init__.py
│       ├── test_geometry.py     # Rigorous math tests (90°, 180°, 45°, 0°, degenerate)
│       ├── test_api_health.py   # Health endpoint & diagnostic integration
│       ├── test_validation.py   # 400 & 404 error validation tests
│       └── test_video_pipeline.py # End-to-end synthetic video generation & test
├── frontend/
│   ├── package.json             # React, Vite, Tailwind, Recharts, Lucide dependencies
│   ├── tsconfig.json            # TypeScript configuration
│   ├── vite.config.ts           # Vite bundler config with backend reverse proxy
│   ├── tailwind.config.js       # Dark research-grade UI theme palette
│   ├── index.html               # Main HTML entry
│   └── src/
│       ├── index.css            # Tailwind directives and sleek scrollbars
│       ├── main.tsx             # React DOM root render
│       ├── App.tsx              # Root shell with persistent navigation & polling
│       ├── types/
│       │   └── index.ts         # TypeScript interfaces for kinematics & API
│       ├── services/
│       │   └── api.ts           # Typed fetch client for backend endpoints
│       ├── components/
│       │   └── layout/
│       │       ├── Sidebar.tsx  # Brand, workspace links, lab indicator
│       │       └── Header.tsx   # Breadcrumb, live backend ping, new analysis trigger
│       └── pages/
│           ├── OverviewPage.tsx         # Dashboard hero, aggregate stats, dropzone
│           ├── MotionAnalysisPage.tsx   # Video uploader, sampling controls, progress
│           ├── ResultsDashboardPage.tsx # Synced video, Recharts line & bar, ROM grid
│           ├── HistoryPage.tsx          # SQLite history cards with delete & inspect
│           ├── AboutPage.tsx            # Academic methodology, math formulas, limits
│           └── SystemStatusPage.tsx     # Real-time runtime diagnostics & ping
├── data/                        # Persistent local directory
│   ├── uploads/                 # Uploaded video storage
│   ├── outputs/                 # Annotated skeleton videos & keyframe images
│   ├── thumbnails/              # Session preview thumbnails
│   └── motion_analysis.db       # SQLite relational database
├── requirements.txt             # Python backend dependencies
├── .gitignore                   # Ignore node_modules, .venv, temp media
├── .env.example                 # Config template
├── start_backend.bat            # One-click Windows backend launcher
├── start_frontend.bat           # One-click Windows frontend launcher
├── start_all.bat                # Unified one-click Windows launcher (both servers)
└── README.md                    # Project documentation
```

---

## 5. Getting Started on Windows

### Prerequisites
- **Python 3.11+** installed (Python 3.13 is fully supported and verified).
- **Node.js v18+** with `npm` installed.

### Option A: The One-Click Way (Recommended)
Simply double-click:
```bat
start_all.bat
```
This batch script will:
1. Detect or initialize your `.venv`.
2. Start the FastAPI backend on `http://127.0.0.1:8000`.
3. Start the Vite React development server on `http://localhost:5173`.
4. Automatically open your default web browser to the dashboard.

### Option B: Step-by-Step Manual Setup

#### 1. Backend Setup
Open a terminal in the project root:
```powershell
# Create Python virtual environment
python -m venv .venv

# Activate virtual environment
.\.venv\Scripts\activate

# Install backend dependencies
pip install -r requirements.txt

# Run backend server
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
Backend API will be running at:
- **API Base:** `http://127.0.0.1:8000`
- **Interactive Swagger Docs:** `http://127.0.0.1:8000/docs`
- **Health Diagnostic Endpoint:** `http://127.0.0.1:8000/api/health`

#### 2. Frontend Setup
Open a second terminal:
```powershell
# Navigate to frontend
cd frontend

# Install dependencies (only needed once)
npm install

# Start Vite dev server
npm run dev
```
Frontend UI will be running at `http://localhost:5173`.

---

## 6. How to Run Tests & Verification

### Run Backend Pytest Suite
```powershell
.\.venv\Scripts\activate
pytest backend/tests -v
```
**Test Results:**
- `test_geometry.py`: Verifies $90^\circ$, $180^\circ$, $45^\circ$, $0^\circ$ angles, zero-length vector degeneracy, non-finite handling, and confidence threshold rejection.
- `test_api_health.py`: Verifies `/` and `/api/health` system diagnostics.
- `test_validation.py`: Verifies rejected empty files, unsupported extensions (`.txt`), and proper HTTP 400/404 status codes.
- `test_video_pipeline.py`: Generates a real synthetic MP4 video with OpenCV, processes it through the pipeline, verifies 0 detected frames on blank frames (no fabricated numbers), exports CSV & JSON, and cleans up database records.
- **Pass rate: 17/17 passed (100%).**

### Run Frontend Production Build
```powershell
cd frontend
npm run build
```
Compiles TypeScript with `tsc -b` and builds optimized production bundles with Vite into `frontend/dist/`.

---

## 7. How to Demonstrate the Application

1. **Open the Dashboard (`http://localhost:5173`):**
   - Point out the **Research Overview** banner, the live backend status pill with round-trip latency, and the aggregate metrics.
2. **Start a Motion Analysis:**
   - Click **"Start Motion Analysis"** or drop a video into the dropzone.
   - Select a sample movement video (e.g., squat or bicep curl).
   - Adjust the **Frame Stride** (1 for every frame, 2 for 2x speed) and **Confidence Threshold** (e.g. 0.5).
   - Click **"Run Biomechanical Analysis"**.
   - Observe the step-by-step progress indicator: video uploading $\rightarrow$ decoding $\rightarrow$ MediaPipe inference $\rightarrow$ vector geometry $\rightarrow$ skeleton generation.
3. **Explore the Results Dashboard:**
   - **Annotated Skeleton Playback:** Watch the video with the real-time skeletal overlay and on-screen angle HUD.
   - **Kinematic Time-Series Chart:** Hover over the Recharts angle-over-time graph; notice how the synchronized HUD updates frame-by-frame.
   - **Bilateral Limb Comparison:** View the bar chart comparing Left vs. Right limb mean angles.
   - **Range of Motion Grid:** Review minimum flexion, maximum extension, mean angle, and standard deviation for each joint.
   - **Keyframe Highlights:** Review the automatic snapshots of peak knee and elbow flexion.
   - **Exporting Data:** Click **"Export CSV"** to download the raw kinematic table for external analysis in Python or Excel.
4. **Inspect Results History:**
   - Navigate to **"Results History"** to show local SQLite persistence. Click any session to reopen its dashboard, or delete a session and observe real-time database and file cleanup.
5. **Review System Diagnostics:**
   - Open **"System Status"** to demonstrate real runtime introspection: OpenCV version, MediaPipe version, Python interpreter, CPU XNNPACK delegate, and SQLite connection.

---

## 8. B.Tech CSE Concepts & Interview Preparation

### Q1: Why use MediaPipe Tasks PoseLandmarker instead of traditional OpenCV contour detection?
> **Answer:** Traditional classical computer-vision approaches (like color thresholding or background subtraction) fail under varying lighting, background clutter, clothing textures, and self-occlusions. MediaPipe uses a two-stage deep-learning convolutional neural network: a detector (BlazePose detector) locates the person bounding box, followed by a regression network that outputs coordinates and visibility scores for 33 distinct anatomical landmarks directly from normalized image features.

### Q2: Why did we calculate angles in 2D rather than 3D?
> **Answer:** Standard monocular webcams or mobile phone cameras record 2D perspective projections of the 3D world ($[X, Y, Z] \rightarrow [u, v]$ via camera intrinsic matrix $\mathbf{K}$). While MediaPipe provides estimated $Z$ depths, monocular depth estimation lacks absolute scale and suffers from perspective ambiguity. Computing angles in the 2D camera plane (especially when the user is positioned perpendicular to the camera axis, in the sagittal or coronal plane) provides direct, verifiable geometric measurements without uncalibrated depth distortions.

### Q3: What is vector dot product clamping and why is it mandatory?
> **Answer:** In linear algebra, $\cos(\theta) = \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\| \|\mathbf{v}\|}$. Mathematically, $|\cos(\theta)| \le 1$. However, in computer 64-bit IEEE 754 floating-point arithmetic, rounding errors when calculating square roots or quotients can produce values like $1.0000000000000002$. Passing this to `math.acos()` or `numpy.arccos()` raises a domain error or returns `NaN`. Clamping to $[-1.0, 1.0]$ ensures stability under all conditions.

### Q4: How does the system handle frames where landmarks are occluded?
> **Answer:** The system strictly rejects landmarks whose visibility or presence score is below the configured threshold (default $0.5$). If any of the three points in a triplet is missing or low-confidence, the joint angle is recorded as `None` (or null). The summary statistics calculate means only over valid, observed frames, guaranteeing that no fabricated data is presented.

### Q5: How is video performance maintained for long recordings?
> **Answer:** Video decoding avoids loading all frames into RAM simultaneously. Frames are read sequentially through an OpenCV generator stream, sampled according to an adaptive stride (e.g., processing every 2nd frame if total frames $> 1500$), and written directly to disk via an optimized `VideoWriter` codec.

---

## 9. License

This project is released under the **MIT License**. Created as an academic portfolio capstone in visual computing and human motion analysis.


# NGO HELPER

**Multi-NGO Disaster Coordination Intelligence Platform**

> AI-powered disaster response coordination with real-time maps, crisis memory, and volunteer management.

---

## 🏗️ Architecture

```
ngo-helper/
├── frontend/          # React 18 + Vite + TailwindCSS + shadcn/ui
├── backend/           # FastAPI (Python 3.11)
└── docs/             # This file
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, TailwindCSS, React Router, Recharts |
| **UI Components** | Custom design system (glassmorphism dark theme) |
| **Maps** | Google Maps JavaScript API |
| **Backend** | FastAPI, Python 3.11, Uvicorn |
| **Database** | Firebase Firestore |
| **Auth** | Firebase Authentication (Email + Google SSO) |
| **Storage** | Firebase Storage |
| **AI** | Google Gemini 2.0 Flash, text-embedding-004 |
| **Semantic Search** | Gemini Embeddings + Cosine Similarity |

---

## 📋 Pages

| Page | Route | Description |
|------|-------|-------------|
| Login | `/login` | Firebase Auth with Google SSO |
| Dashboard | `/dashboard` | Live map, alert feed, zone overview |
| Zone Details | `/zones` | Resource levels, zone management |
| Volunteers | `/volunteers` | Grid/table views, skill filtering |
| Reports | `/reports` | Drag-and-drop upload, AI analysis |
| Crisis Memory | `/crisis-memory` | Semantic search over past crises |
| Analytics | `/analytics` | Recharts — trends, resources, NGO comparison |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- Python 3.11+
- Firebase project
- Google Gemini API key
- Google Maps API key

---

### 1. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Copy env file and fill in your credentials
cp .env.example .env

# Start development server
npm run dev
# → http://localhost:3000
```

**Frontend `.env` variables:**
```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_GOOGLE_MAPS_API_KEY=...
VITE_API_BASE_URL=http://localhost:8000
```

---

### 2. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy env file
cp .env.example .env

# Add your Firebase service account JSON
# Download from Firebase Console → Project Settings → Service Accounts → Generate new private key
# Save as: backend/firebase-service-account.json

# Start the API server
uvicorn main:app --reload --port 8000
# → http://localhost:8000
# → API docs: http://localhost:8000/docs
```

**Backend `.env` variables:**
```env
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
GEMINI_API_KEY=your-gemini-api-key
ENVIRONMENT=development
ALLOWED_ORIGINS=http://localhost:3000
```

---

### 3. Firebase Setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Authentication** → Sign-in methods → Email/Password + Google
3. Create **Firestore** database (start in test mode for development)
4. Enable **Storage** 
5. Download the Web SDK config and add to `frontend/.env`
6. Download the Admin SDK service account JSON → `backend/firebase-service-account.json`

**Firestore Collections:**
```
zones/           - Active disaster zones
volunteers/      - Volunteer registry
reports/         - Field reports metadata
alerts/          - Live alert feed
users/           - User profiles
crisis_memories/ - Embedded crisis knowledge base
```

---

### 4. Google APIs Setup

1. **Google Maps**: Enable `Maps JavaScript API` and `Places API` in Google Cloud Console
2. **Gemini**: Get API key from [aistudio.google.com](https://aistudio.google.com/app/apikey)

---

## 🤖 AI Features

### Gemini Chat Assistant
- Real-time conversational AI for crisis coordination
- Context-aware responses (zone-specific)
- Models: `gemini-2.0-flash`

### Crisis Memory (Semantic Search)
- Store past crisis learnings with Gemini embeddings (`text-embedding-004`)
- Cosine similarity search for relevant past experiences
- Automatic embedding generation on store

### Report Analysis
- Upload field reports → AI extracts structured data
- Identifies urgency, resource needs, and generates recommendations
- Supports PDF, Excel, CSV, DOC formats

---

## 🏗️ Backend API

All endpoints require Firebase Bearer token authentication.

```
GET  /api/zones                    - List all zones
POST /api/zones                    - Create zone
PUT  /api/zones/{id}               - Update zone
DELETE /api/zones/{id}             - Delete zone

GET  /api/volunteers               - List volunteers
POST /api/volunteers/{id}/assign   - Assign to zone

POST /api/reports/{id}/analyse     - Trigger AI analysis

POST /api/ai/chat                  - Chat with Gemini
POST /api/ai/memory/search         - Semantic memory search
POST /api/ai/memory/store          - Store memory
GET  /api/ai/recommendations/{id}  - Zone recommendations

GET  /api/analytics/overview       - Dashboard KPIs
GET  /api/analytics/volunteers     - Volunteer trends
GET  /api/analytics/zones          - Resource by zone
```

Full interactive docs: **http://localhost:8000/docs**

---

## 📁 Project Structure

```
frontend/src/
├── pages/
│   ├── LoginPage.jsx
│   ├── DashboardPage.jsx
│   ├── ZoneDetailsPage.jsx
│   ├── VolunteerManagementPage.jsx
│   ├── ReportsUploadPage.jsx
│   ├── CrisisMemoryPage.jsx
│   └── AnalyticsPage.jsx
├── components/
│   ├── layout/          # AppLayout, ProtectedRoute
│   ├── ui/              # StatCard, DataTable, etc.
│   ├── map/             # DisasterMap (Google Maps)
│   └── ai/              # AIChatWidget
├── services/
│   ├── firebase.js      # Firebase init
│   ├── firestore.js     # Firestore CRUD helpers
│   └── api.js           # Axios client (→ FastAPI)
├── context/
│   └── AuthContext.jsx  # Auth state management
└── lib/
    ├── config.js        # Environment config
    └── utils.js         # Utility functions

backend/
├── main.py              # FastAPI app
├── routes/
│   ├── auth.py          # /api/auth
│   ├── zones.py         # /api/zones
│   ├── volunteers.py    # /api/volunteers
│   ├── reports.py       # /api/reports
│   ├── ai.py            # /api/ai
│   └── analytics.py     # /api/analytics
├── services/
│   ├── gemini.py        # Gemini API wrapper
│   ├── firebase_service.py  # Firestore CRUD
│   └── crisis_memory.py # Semantic search
├── models/              # Pydantic data models
└── utils/               # Config, auth helpers
```

---

## 🎨 Design System

- **Colors**: Navy (#0F172A), Amber (#F59E0B), Crisis Red, Relief Teal
- **Theme**: Dark mode glassmorphism
- **Font**: Inter (Google Fonts)
- **Components**: Custom TailwindCSS utility classes

---

## 🔒 Security Notes

- **Never commit** `firebase-service-account.json` or `.env` files
- Firestore Security Rules should be configured for production
- Enable Firebase App Check for production
- Use environment-specific Firebase projects

---

## 📄 License

MIT © 2026 NGO HELPER Platform

# 🚀 NGO Helper Production Deployment Guide

This guide provides a comprehensive path to deploying the NGO Helper platform to production using **Google Cloud Platform (GCP)** and **Firebase**.

---

## 🛠️ Phase 1: Firebase Configuration (5 Steps)

### 1. Create a Firebase Project
1. Navigate to the [Firebase Console](https://console.firebase.google.com/).
2. Click **"Add project"** and name it `ngo-helper-prod`.
3. Enable Google Analytics (optional but recommended for usage tracking).

### 2. Enable Firestore Database
1. Go to **Build > Firestore Database**.
2. Click **Create database**. Start in **production mode** (we will restrict rules).
3. Choose a location closest to your target users (e.g., `asia-south1` for India).
4. Navigate to the **Rules** tab and deploy the `firestore.rules` provided in this repository to ensure strict authentication controls.

### 3. Enable Authentication
1. Go to **Build > Authentication**.
2. Click **Get Started**, navigate to the **Sign-in method** tab.
3. Enable **Email/Password** and **Google** sign-in providers.

### 4. Setup Service Account for Backend
1. In Firebase Console, go to **Project Settings** (gear icon) > **Service Accounts**.
2. Ensure "Node.js" or "Python" is selected. Click **Generate new private key**.
3. A JSON file will download. Place it in your project's `backend/` folder and specifically rename it to exactly `firebase-service-account.json`. 
4. **CRITICAL:** Ensure `firebase-service-account.json` is listed in your `.gitignore` to prevent leaking credentials!

### 5. Register Frontend Web App
1. Go to **Project Settings** > **General**.
2. Under "Your apps", click the **Web (</>)** icon.
3. Register the app as "NGO Helper Client".
4. Copy the resulting `firebaseConfig` block. You will need these items for your frontend `.env`.

---

## 🔑 Phase 2: Internal Services Setup

### Google Maps API (Frontend Route Mapping)
1. Navigate to the [Google Cloud Console](https://console.cloud.google.com/).
2. Select your `ngo-helper-prod` project.
3. Search for "Google Maps JavaScript API" and enable it.
4. Go to **APIs & Services > Credentials** and create an API Key. Restrict this key to HTTP referrers pointing to your production domain.

### Gemini API (Backend Multi-Agent System)
1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Click **Create API Key**. Wait for the dialog to appear.
3. Select the same `ngo-helper-prod` Google Cloud Project.
4. Copy your new Gemini API key. Keep this highly secure.

---

## 📦 Phase 3: Environment Management 

### Backend Environment Configuration
Navigate to the `backend/` directory, create `.env`, and populate it:

```env
# /backend/.env
# Authentication & Services
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
ENVIRONMENT=production

# Security 
ALLOWED_ORIGINS=https://your-frontend-domain.web.app
SECRET_KEY=your_secure_randomly_generated_string_here

# AI Features
GEMINI_API_KEY=AIzaSy...your_gemini_key_here
```

### Frontend Environment Configuration
Navigate to the `frontend/` directory, create `.env`, and populate it with your `firebaseConfig` objects from Phase 1 Step 5:

```env
# /frontend/.env
VITE_API_BASE_URL=https://your-backend-cloud-run-url.a.run.app

# Firebase Client configuration
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=ngo-helper-prod.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=ngo-helper-prod
VITE_FIREBASE_STORAGE_BUCKET=ngo-helper-prod.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdefghijk

# Third Party
VITE_GOOGLE_MAPS_API_KEY=AIzaSy...your_maps_key_here
```

---

## 💾 Phase 4: Database Seeding & Mock Scenarios

To populate your database with seed data for demonstrations or testing, utilize our embedded seed script. 

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Run the dedicated database seeder
python scripts/seed_firestore.py
```
*Note: This script relies heavily on your generated `firebase-service-account.json` to push to the cloud network directly.*

---

## 💻 Phase 5: Local Development Walkthrough

Before launching directly into production, smoke-test your environments locally.

**1. Launch the Backend:**
```bash
cd backend
source venv/bin/activate
uvicorn main:app --reload --port 8000
```
Verify the server exposes API diagnostic docs via URL [`http://localhost:8000/docs`](http://localhost:8000/docs). Navigate to the custom health check `/api/health` and verify all services mark themselves "connected".

**2. Launch the Frontend:**
```bash
cd frontend
npm install
npm run dev -- --port 5173
```
In your browser, visit [`http://localhost:5173`](http://localhost:5173) and verify that map data is rendering without silent client console logging errors.

---

## ☁️ Phase 6: Cloud Production Deployment

We use standard Cloud Run for the stateless containerized backend and Firebase Hosting for the globally backed CDN edge frontend. 

### 1. Deploy the Backend via Google Cloud Run
Assuming you have `gcloud` installed and initialized (`gcloud init`):

```bash
cd backend

# Note: Update --set-env-vars to include GEMINI_API_KEY and others securely
gcloud run deploy ngo-helper-backend \
  --source . \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --min-instances 0 \
  --max-instances 10 \
  --set-env-vars="GEMINI_API_KEY=your_gemini_key,ENVIRONMENT=production,ALLOWED_ORIGINS=*"
```
Make sure you copy the final deployed domain URL that is printed in your terminal! You will configure the frontend to hit this URL securely.

### 2. Deploy the Frontend via Firebase Hosting
Assuming the standard `firebase-tools` global CLI is installed globally:

```bash
cd frontend

# Authenticate session
firebase login

# Initialize project scope if necessary 
firebase init hosting
# (Target the `dist` directory, setup as single page app)

# Build Production Asset Binaries
npm run build

# Dispatch to cloud edges
firebase deploy --only hosting
```

---

## 🛡️ Production Security & Monitoring Guidelines

- **Rate Limiting:** Protect your `/api/ai/` AI-endpoints to mitigate unexpected API scraping attacks preventing Gemini API cost surges.
- **Monitoring Tools:** Review incoming activity traces by reviewing logs embedded intrinsically within the Google Cloud Run Service Monitoring dashboard securely.
- **Database Rules Review:** Make absolutely sure that write-access to the `users`, `reports`, and `zones` collection objects explicitly asserts correct Auth scoping matching `request.auth != null`.

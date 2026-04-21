# NGO Helper

NGO Helper is a disaster coordination platform for modern relief efforts. 

## What this solves
During critical disasters, multiple NGOs often operate independently, leading to localized overlapping efforts and supply duplication. At the same time, smaller remote areas or heavily affected "blind spots" go completely unserved. 
NGO Helper acts as an AI-orchestrated overlay that brings real-time spatial awareness, multi-NGO dispatch deduplication, and volunteer resource optimization to the forefront. It guarantees every affected zone gets rapid, balanced attention and that volunteer burnout is mitigated.

## Architecture

```
[ Frontend: React / Vite ]
       |
       |  (REST + Real-time Sync)
       v
[ Backend: FastAPI (Python 3.10+) ] <--- Agent SDK (ADK/Gemini 2.5 Flash)
       |                            ---> Generative AI Parsing & Verification
       |
[ Global Data Store: Firebase ]
    - Firestore (JSON documents)
    - Auth (Identity Management)
```

## Features

- ✓ **Working:** Real-time Crisis Dashboard
- ✓ **Working:** AI-Orchestrated Disaster Reports Parsing
- ✓ **Working:** Multi-NGO Spatial Deduplication (Alerts on overlapping operations)
- ✓ **Working:** Volunteer Tracking & Burnout Intelligence 
- ✓ **Working:** Google Maps Integration with Unserved Area Heatmaps
- 🚧 **In Progress:** Push Notification Alerts
- 🚧 **In Progress:** Multi-language Audio Incident Reporting (Voice-to-Text via Gemini)

## Google Technology Stack

- **Large Language Models**: Gemini 2.5 Flash (for real-time urgency scoring and entity extraction)
- **Agent Orchestration**: Google Agent Development Kit (ADK) powers the background intelligence pipeline
- **Backend & Database**: Firebase (Firestore, Auth, Hosting)
- **Cloud & Deployment**: Google Cloud Platform, Cloud Run
- **Mapping**: Google Maps JavaScript Platform

## Demo

[Watch 3-Minute Demo Video Here](#)

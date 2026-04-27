import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

import firebase_admin
from firebase_admin import credentials, firestore
from utils.config import get_settings
import datetime

def seed():
    settings = get_settings()
    service_account_path = settings.firebase_service_account_path
    
    if not os.path.exists(service_account_path):
        print(f"Error: Service account file not found at {service_account_path}")
        return

    cred = credentials.Certificate(service_account_path)
    firebase_admin.initialize_app(cred)
    db = firestore.client()

    print("Seeding Firestore...")

    # Seed Zones
    zones = [
        {"name": "Wayanad North", "district": "Wayanad", "severity": "critical", "lat": 11.6, "lng": 76.08, "volunteer_count": 42, "resources": 32, "population": 12000, "affected_families": 2800, "water": 25, "food": 40, "medical": 20, "shelter": 60, "ngo": "Red Cross India"},
        {"name": "Kozhikode Coast", "district": "Kozhikode", "severity": "high", "lat": 11.25, "lng": 75.77, "volunteer_count": 28, "resources": 55, "population": 8500, "affected_families": 1200, "water": 65, "food": 50, "medical": 45, "shelter": 70, "ngo": "Kerala Rescue"},
        {"name": "Malappuram Central", "district": "Malappuram", "severity": "medium", "lat": 11.07, "lng": 76.07, "volunteer_count": 15, "resources": 70, "population": 5200, "affected_families": 680, "water": 75, "food": 70, "medical": 65, "shelter": 80, "ngo": "Aid India"},
        {"name": "Thrissur Relief Camp", "district": "Thrissur", "severity": "stable", "lat": 10.52, "lng": 76.21, "volunteer_count": 60, "resources": 88, "population": 3800, "affected_families": 520, "water": 90, "food": 85, "medical": 90, "shelter": 95, "ngo": "UNDP Kerala"},
        {"name": "Idukki Highland", "district": "Idukki", "severity": "low", "lat": 9.9, "lng": 77.1, "volunteer_count": 11, "resources": 62, "population": 2100, "affected_families": 290, "water": 70, "food": 65, "medical": 60, "shelter": 72, "ngo": "Caritas Kerala"},
    ]

    for zone in zones:
        zone['created_at'] = firestore.SERVER_TIMESTAMP
        zone['updated_at'] = firestore.SERVER_TIMESTAMP
        db.collection("zones").add(zone)
    print(f"Added {len(zones)} zones.")

    # Seed Volunteers
    volunteers = [
        {"name": "Dr. Priya Nair", "role": "Medical Officer", "skills": ["Medical", "Counseling"], "status": "deployed", "phone": "+91 98765 43210", "experience": 8, "rating": 4.9, "ngo": "Red Cross India"},
        {"name": "Arjun Menon", "role": "Logistics Coordinator", "skills": ["Logistics", "Communication"], "status": "active", "phone": "+91 87654 32109", "experience": 5, "rating": 4.7, "ngo": "Kerala Rescue"},
        {"name": "Fatima Begum", "role": "Search & Rescue Lead", "skills": ["Search & Rescue", "Engineering"], "status": "deployed", "phone": "+91 76543 21098", "experience": 6, "rating": 4.8, "ngo": "Red Cross India"},
        {"name": "Ravi Kumar", "role": "Communication Specialist", "skills": ["Communication"], "status": "standby", "phone": "+91 65432 10987", "experience": 3, "rating": 4.4, "ngo": "Aid India"},
    ]

    for volunteer in volunteers:
        volunteer['created_at'] = firestore.SERVER_TIMESTAMP
        volunteer['updated_at'] = firestore.SERVER_TIMESTAMP
        db.collection("volunteers").add(volunteer)
    print(f"Added {len(volunteers)} volunteers.")

    # Seed Crisis Memories (Mock data as real memories)
    memories = [
        {
            "title": "Kerala Floods 2018 — Medical Resource Allocation",
            "content": "During the 2018 Kerala floods, medical triage at Thrissur used a 3-team system. Shortage of IV fluids was critical on Day 5. Resolution: airlift from Pune warehouse.",
            "tags": ["medical", "logistics", "kerala", "flood"],
            "zone": "Thrissur",
            "date": "2018-08-17",
            "disaster": "Kerala Floods 2018",
        },
        {
            "title": "Odisha Cyclone 2019 — Volunteer Coordination Protocol",
            "content": "Deployed 1,200 volunteers across 40 zones in 48 hours using zone captain model. Daily briefing at 6 AM + 6 PM worked effectively.",
            "tags": ["volunteers", "coordination", "cyclone"],
            "zone": "All Zones",
            "date": "2019-10-04",
            "disaster": "Cyclone Fani 2019",
        },
    ]

    for mem in memories:
        mem['created_at'] = firestore.SERVER_TIMESTAMP
        db.collection("crisis_memories").add(mem)
    print(f"Added {len(memories)} crisis memories.")

    print("Seeding complete!")

if __name__ == "__main__":
    seed()

from datetime import datetime, timedelta

def get_seed_zones():
    zones = [
        {
            "id": "z1", "name": "Velachery Main", "district": "Chennai", "severity": "critical", 
            "lat": 12.9772, "lng": 80.2231, "volunteer_count": 42, "resources": 32, 
            "population": 12000, "affected_families": 2800, "water": 25, "food": 40, 
            "medical": 20, "shelter": 60, "ngo": "Chennai Cares",
            "description": "Severe inundation over 5 feet. High-rise ground floors submerged. Boats requested."
        },
        {
            "id": "z2", "name": "Pallikaranai Marshes", "district": "Chennai", "severity": "high", 
            "lat": 12.9354, "lng": 80.2131, "volunteer_count": 28, "resources": 55, 
            "population": 8500, "affected_families": 1200, "water": 65, "food": 50, 
            "medical": 45, "shelter": 70, "ngo": "Tamil Nadu Rescue",
            "description": "Lake overflow into residential layouts. Temporary shelters setup at nearby schools."
        },
        {
            "id": "z3", "name": "Saidapet Riverbank", "district": "Chennai", "severity": "critical", 
            "lat": 13.0215, "lng": 80.2230, "volunteer_count": 15, "resources": 20, 
            "population": 5200, "affected_families": 1680, "water": 15, "food": 30, 
            "medical": 55, "shelter": 40, "ngo": "Red Cross India",
            "description": "Adyar river breached banks. Immediate evacuation of slum settlements ongoing."
        },
        {
            "id": "z4", "name": "Tambaram West", "district": "Chengalpattu", "severity": "medium", 
            "lat": 12.9249, "lng": 80.1000, "volunteer_count": 60, "resources": 88, 
            "population": 3800, "affected_families": 520, "water": 90, "food": 85, 
            "medical": 90, "shelter": 95, "ngo": "UNDP Relief",
            "description": "Water logging clearing up. Most areas accessible by tractors. Camp operational."
        },
        {
            "id": "z5", "name": "Mudichur", "district": "Chengalpattu", "severity": "high", 
            "lat": 12.9056, "lng": 80.0601, "volunteer_count": 11, "resources": 42, 
            "population": 2100, "affected_families": 890, "water": 40, "food": 35, 
            "medical": 20, "shelter": 52, "ngo": "Aid India",
            "description": "Power lines down. Needs immediate generator support and drinking water packets."
        },
        {
            "id": "z6", "name": "Sholinganallur IT Park", "district": "Chennai", "severity": "low", 
            "lat": 12.9009, "lng": 80.2279, "volunteer_count": 5, "resources": 95, 
            "population": 5000, "affected_families": 50, "water": 90, "food": 95, 
            "medical": 95, "shelter": 90, "ngo": "Corporate CSR Team",
            "description": "Isolated logging near main gates. IT companies managing internally."
        },
        {
            "id": "z7", "name": "Ambattur Ind Estate", "district": "Thiruvallur", "severity": "medium", 
            "lat": 13.0906, "lng": 80.1611, "volunteer_count": 22, "resources": 65, 
            "population": 7000, "affected_families": 450, "water": 80, "food": 70, 
            "medical": 60, "shelter": 75, "ngo": "Rotary Relief",
            "description": "Industrial zone flooded. Machinery damaged. Residential pockets stable."
        },
        {
            "id": "z8", "name": "Kotturpuram", "district": "Chennai", "severity": "high", 
            "lat": 13.0232, "lng": 80.2435, "volunteer_count": 35, "resources": 50, 
            "population": 4600, "affected_families": 1100, "water": 45, "food": 55, 
            "medical": 60, "shelter": 80, "ngo": "Govt Disaster Mgmt",
            "description": "Adyar river surge flooded the housing board areas. Rescue ops with NDRF underway."
        }
    ]
    ngo_ids = ["RedCross_Chennai", "GiveIndia_South", "LocalNGO_TN"]
    for i, z in enumerate(zones):
        z["ngo_id"] = ngo_ids[i % 3]
    return zones

def get_seed_volunteers():
    zones = get_seed_zones()
    volunteers = [
        {"id": "v1", "name": "Dr. Karthik Raj", "role": "Medical Officer", "skills": ["Medical", "Counseling"], "zone_name": zones[0]["name"], "zone_id": zones[0]["id"], "status": "deployed", "phone": "+91 98765 43210", "experience": 8, "rating": 4.9, "ngo": zones[0]["ngo"]},
        {"id": "v2", "name": "Sowmya Venkat", "role": "Logistics Coordinator", "skills": ["Logistics", "Communication"], "zone_name": zones[1]["name"], "zone_id": zones[1]["id"], "status": "active", "phone": "+91 87654 32109", "experience": 5, "rating": 4.7, "ngo": zones[1]["ngo"]},
        {"id": "v3", "name": "Mohamed Tariq", "role": "Search & Rescue Lead", "skills": ["Search & Rescue", "Engineering"], "zone_name": zones[2]["name"], "zone_id": zones[2]["id"], "status": "deployed", "phone": "+91 76543 21098", "experience": 6, "rating": 4.8, "ngo": zones[2]["ngo"]},
        {"id": "v4", "name": "Ravi Kumar", "role": "Communication Specialist", "skills": ["Communication"], "zone_name": None, "zone_id": None, "status": "standby", "phone": "+91 65432 10987", "experience": 3, "rating": 4.4, "ngo": "Aid India"},
        {"id": "v5", "name": "Ananya Krishnan", "role": "Field Nurse", "skills": ["Medical"], "zone_name": zones[0]["name"], "zone_id": zones[0]["id"], "status": "deployed", "phone": "+91 54321 09876", "experience": 4, "rating": 4.6, "ngo": zones[0]["ngo"]},
        {"id": "v6", "name": "Suresh Babu", "role": "Tractor Driver", "skills": ["Logistics"], "zone_name": zones[3]["name"], "zone_id": zones[3]["id"], "status": "active", "phone": "+91 43210 98765", "experience": 12, "rating": 4.9, "ngo": zones[3]["ngo"]},
        {"id": "v7", "name": "Meera Thomas", "role": "Kitchen Manager", "skills": ["Cooking", "Logistics"], "zone_name": zones[4]["name"], "zone_id": zones[4]["id"], "status": "deployed", "phone": "+91 32109 87654", "experience": 4, "rating": 4.5, "ngo": zones[4]["ngo"]},
        {"id": "v8", "name": "Karim Shah", "role": "Boat Operator", "skills": ["Search & Rescue"], "zone_name": zones[2]["name"], "zone_id": zones[2]["id"], "status": "deployed", "phone": "+91 21098 76543", "experience": 9, "rating": 4.3, "ngo": zones[2]["ngo"]},
        {"id": "v9", "name": "Priya Selvam", "role": "Grief Counselor", "skills": ["Counseling"], "zone_name": zones[7]["name"], "zone_id": zones[7]["id"], "status": "active", "phone": "+91 99887 77665", "experience": 7, "rating": 4.8, "ngo": zones[7]["ngo"]},
        {"id": "v10", "name": "Arun Prakash", "role": "Civil Engineer", "skills": ["Engineering"], "zone_name": zones[6]["name"], "zone_id": zones[6]["id"], "status": "deployed", "phone": "+91 88776 66554", "experience": 10, "rating": 4.7, "ngo": zones[6]["ngo"]},
        {"id": "v11", "name": "Swetha Ram", "role": "Pharmacist", "skills": ["Medical", "Logistics"], "zone_name": zones[4]["name"], "zone_id": zones[4]["id"], "status": "active", "phone": "+91 77665 55443", "experience": 5, "rating": 4.6, "ngo": zones[4]["ngo"]},
        {"id": "v12", "name": "Vijay Sethupathi", "role": "General Volunteer", "skills": ["Cooking", "Communication"], "zone_name": None, "zone_id": None, "status": "standby", "phone": "+91 66554 44332", "experience": 1, "rating": 4.2, "ngo": "Chennai Cares"},
        {"id": "v13", "name": "Anita Das", "role": "Logistics Lead", "skills": ["Logistics", "Engineering"], "zone_name": zones[1]["name"], "zone_id": zones[1]["id"], "status": "deployed", "phone": "+91 55443 33221", "experience": 6, "rating": 4.8, "ngo": zones[1]["ngo"]},
        {"id": "v14", "name": "Pravin Kumar", "role": "Electrician", "skills": ["Engineering"], "zone_name": zones[4]["name"], "zone_id": zones[4]["id"], "status": "deployed", "phone": "+91 44332 22110", "experience": 8, "rating": 4.5, "ngo": zones[4]["ngo"]},
        {"id": "v15", "name": "Muthu Kumaran", "role": "Rescue Swimmer", "skills": ["Search & Rescue", "Medical"], "zone_name": zones[0]["name"], "zone_id": zones[0]["id"], "status": "active", "phone": "+91 33221 11009", "experience": 3, "rating": 4.9, "ngo": zones[0]["ngo"]}
    ]
    ngo_ids = ["RedCross_Chennai", "GiveIndia_South", "LocalNGO_TN"]
    for i, v in enumerate(volunteers):
        v["ngo_id"] = ngo_ids[i % 3]
    return volunteers

def get_seed_reports():
    zones = get_seed_zones()
    now = datetime.utcnow()
    return [
        {
            "id": "r1", "name": "Velachery Assessment.pdf", "uploaded_by": "dr.karthik@chennaicares.in", 
            "zone": zones[0]["name"], "size": "2.4 MB", "created_at": (now - timedelta(hours=3)).isoformat(), 
            "status": "analysed", "ai_summary": "1st block completely flooded. 15 pregnant women need immediate evacuation. Nil power for 48 hours.",
            "url": "https://example.com/mock-pdf-1.pdf", "type": "document"
        },
        {
            "id": "r2", "name": "மாத்திரைகள் தேவை.txt", "uploaded_by": "ananya.nurse@chennaicares.in", 
            "zone": zones[0]["name"], "size": "0.1 MB", "created_at": (now - timedelta(hours=4)).isoformat(), 
            "status": "analysed", "ai_summary": "Urgent requirement for insulin and pediatric paracetamol in Velachery Main.",
            "extracted_text": "வேளச்சேரி மெயின் ரோட்டில் உள்ள முகாமுக்கு உடனடியாக இன்சுலின் மற்றும் குழந்தைகளுக்கு காய்ச்சல் மருந்து (பாராசிட்டமால்) தேவை.",
            "url": "https://example.com/mock-txt.txt", "type": "document"
        },
        {
            "id": "r3", "name": "Saidapet_Evacuation.xlsx", "uploaded_by": "tariq.rescue@redcross.in", 
            "zone": zones[2]["name"], "size": "0.8 MB", "created_at": (now - timedelta(hours=6)).isoformat(), 
            "status": "processed", "ai_summary": "Evacuation log: 450 individuals moved to Anna Univ camp. 3 boats deployed in Adyar river.",
            "url": "https://example.com/mock-xl.xlsx", "type": "document"
        },
        {
            "id": "r4", "name": "Food_Distribution_Day2.csv", "uploaded_by": "suresh.tracker@undp.in", 
            "zone": zones[3]["name"], "size": "0.3 MB", "created_at": (now - timedelta(hours=12)).isoformat(), 
            "status": "processing", "ai_summary": None,
            "url": "https://example.com/mock-csv.csv", "type": "document"
        },
        {
            "id": "r5", "name": "Mudichur_Power_Grid.jpg", "uploaded_by": "pravin.elec@aidindia.in", 
            "zone": zones[4]["name"], "size": "4.5 MB", "created_at": (now - timedelta(hours=2)).isoformat(), 
            "status": "uploaded", "ai_summary": None,
            "url": "https://example.com/mock-img.jpg", "type": "document"
        },
        {
            "id": "r6", "name": "VoiceReport_109312.webm", "uploaded_by": "karim.boat@redcross.in", 
            "zone": zones[2]["name"], "size": "1.2 MB", "created_at": (now - timedelta(hours=1)).isoformat(), 
            "status": "analysed", "ai_summary": "Boat engine failed near Saidapet bridge. Requesting backup tow boat immediately.",
            "url": "https://example.com/mock-voice.webm", "type": "voice", 
            "need": "Backup tow boat", "ai_urgency": "critical"
        },
        {
            "id": "r7", "name": "Pallikaranai_Camp_Requirements_Tamil.pdf", "uploaded_by": "sowmya.v@tnrescue.in", 
            "zone": zones[1]["name"], "size": "1.8 MB", "created_at": (now - timedelta(hours=5)).isoformat(), 
            "status": "analysed", "ai_summary": "Required 500 blankets and mosquito nets for the school shelter in Pallikaranai.",
            "extracted_text": "பள்ளிக்கரணை அரசு பள்ளியில் தங்கியுள்ள மக்களுக்கு 500 போர்வை மற்றும் கொசுவலை உடனடியாக தேவைப்படுகிறது. குழந்தைகள் மற்றும் முதியோர்கள் குளிரால் பாதிக்கப்பட்டுள்ளனர்.",
            "url": "https://example.com/mock-pdf-2.pdf", "type": "document"
        },
        {
            "id": "r8", "name": "Ambattur_Ind_Damage.zip", "uploaded_by": "arun.eng@rotary.in", 
            "zone": zones[6]["name"], "size": "48 MB", "created_at": (now - timedelta(hours=24)).isoformat(), 
            "status": "uploaded", "ai_summary": None,
            "url": "https://example.com/mock-zip.zip", "type": "document"
        },
        {
            "id": "r9", "name": "Volunteer_Roster_Kotturpuram.docx", "uploaded_by": "priya.selvam@govtdm.in", 
            "zone": zones[7]["name"], "size": "2.1 MB", "created_at": (now - timedelta(hours=18)).isoformat(), 
            "status": "analysed", "ai_summary": "Shift schedule for 35 volunteers in Kotturpuram. Highlighted 3 critical burn-out risks.",
            "url": "https://example.com/mock-doc.docx", "type": "document"
        },
        {
            "id": "r10", "name": "Medical_Camp_Day1.csv", "uploaded_by": "meera.t@aidindia.in", 
            "zone": zones[4]["name"], "size": "0.5 MB", "created_at": (now - timedelta(minutes=45)).isoformat(), 
            "status": "processing", "ai_summary": None,
            "url": "https://example.com/mock-csv-2.csv", "type": "document"
        }
    ]

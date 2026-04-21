import os
import sys
import logging
from datetime import datetime

# Add the root backend path to sys.path so 'backend.data' resolves
backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from data.seed_data import get_seed_zones, get_seed_volunteers, get_seed_reports
from services.firebase_service import get_db

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def seed_database():
    try:
        db = get_db()
    except Exception as e:
        logger.error(f"Failed to connect to Firestore. Check if the emulator is running or credentials are valid. Error: {e}")
        return

    # Seed Zones
    zones = get_seed_zones()
    zones_seeded = 0
    for zone in zones:
        zone_id = zone.pop('id')
        zone['created_at'] = datetime.utcnow()
        db.collection('zones').document(zone_id).set(zone)
        zones_seeded += 1
    logger.info(f"Seeded {zones_seeded} documents to zones collection.")

    # Seed Volunteers
    volunteers = get_seed_volunteers()
    vols_seeded = 0
    for vol in volunteers:
        vol_id = vol.pop('id')
        vol['created_at'] = datetime.utcnow()
        db.collection('volunteers').document(vol_id).set(vol)
        vols_seeded += 1
    logger.info(f"Seeded {vols_seeded} documents to volunteers collection.")

    # Seed Reports
    reports = get_seed_reports()
    docs_seeded = 0
    for report in reports:
        report_id = report.pop('id')
        db.collection('reports').document(report_id).set(report)
        docs_seeded += 1
    logger.info(f"Seeded {docs_seeded} documents to reports collection.")

    logger.info("Database seeding successfully completed.")

if __name__ == "__main__":
    seed_database()

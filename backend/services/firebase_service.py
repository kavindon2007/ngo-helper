from __future__ import annotations
import firebase_admin
from firebase_admin import credentials, firestore, auth as firebase_auth, storage
from utils.config import get_settings
import os

_initialized = False
_db = None
_auth = None


def _init_firebase():
    global _initialized, _db, _auth
    if _initialized:
        return

    settings = get_settings()
    service_account_path = settings.firebase_service_account_path

    try:
        if os.path.exists(service_account_path):
            cred = credentials.Certificate(service_account_path)
            firebase_admin.initialize_app(cred, {
                'storageBucket': os.environ.get('FIREBASE_STORAGE_BUCKET', 'your-project.appspot.com')
            })
        else:
            # Use default credentials (for Cloud Run / GCP deployment)
            firebase_admin.initialize_app()
        _db = firestore.client()
        _auth = firebase_auth
        _initialized = True
    except Exception as e:
        import logging
        from fastapi import HTTPException
        logger = logging.getLogger(__name__)
        logger.error(f"Firebase initialization failed: {e}")
        raise HTTPException(
            status_code=500,
            detail="Firebase not configured. Set FIREBASE_SERVICE_ACCOUNT_PATH in .env"
        )


def get_db():
    _init_firebase()
    return _db


def get_auth():
    _init_firebase()
    return _auth


class FirestoreService:
    """Generic Firestore CRUD service."""

    def __init__(self, collection_name: str):
        self.collection_name = collection_name

    def _collection(self):
        db = get_db()
        if db is None:
            raise RuntimeError("Firestore not initialized")
        return db.collection(self.collection_name)

    def create(self, data: dict) -> str:
        from google.cloud.firestore_v1 import SERVER_TIMESTAMP
        data['created_at'] = SERVER_TIMESTAMP
        data['updated_at'] = SERVER_TIMESTAMP
        ref = self._collection().document()
        ref.set(data)
        return ref.id

    def get(self, doc_id: str) -> dict | None:
        snap = self._collection().document(doc_id).get()
        if snap.exists:
            return {'id': snap.id, **snap.to_dict()}
        return None

    def get_all(self, filters: list = None, order_by: str = None, desc: bool = True) -> list:
        query = self._collection()
        if filters:
            from google.cloud.firestore_v1.base_query import FieldFilter
            for field, op, value in filters:
                query = query.where(filter=FieldFilter(field, op, value))
        if order_by:
            from google.cloud.firestore_v1 import Query
            direction = Query.DESCENDING if desc else Query.ASCENDING
            query = query.order_by(order_by, direction=direction)
        return [{'id': d.id, **d.to_dict()} for d in query.stream()]

    def update(self, doc_id: str, data: dict):
        from google.cloud.firestore_v1 import SERVER_TIMESTAMP
        data['updated_at'] = SERVER_TIMESTAMP
        self._collection().document(doc_id).update(data)

    def delete(self, doc_id: str):
        self._collection().document(doc_id).delete()

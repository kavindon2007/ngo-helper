"""
Crisis Memory service — semantic search over past crisis experiences.
Uses Gemini text-embedding-004 + cosine similarity (or Firestore vector search).
"""
from services.gemini import get_embeddings
from services.firebase_service import FirestoreService
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
import logging

logger = logging.getLogger(__name__)

memory_service = FirestoreService("crisis_memories")

MOCK_MEMORIES = [
    {
        "id": "mock_1",
        "title": "Kerala Floods 2018 — Medical Resource Allocation",
        "content": "During the 2018 Kerala floods, medical triage at Thrissur used a 3-team system. Shortage of IV fluids was critical on Day 5. Resolution: airlift from Pune warehouse.",
        "tags": ["medical", "logistics", "kerala", "flood"],
        "zone": "Thrissur",
        "date": "2018-08-17",
        "disaster": "Kerala Floods 2018",
        "embedding": None,
    },
    {
        "id": "mock_2",
        "title": "Odisha Cyclone 2019 — Volunteer Coordination Protocol",
        "content": "Deployed 1,200 volunteers across 40 zones in 48 hours using zone captain model. Daily briefing at 6 AM + 6 PM worked effectively.",
        "tags": ["volunteers", "coordination", "cyclone"],
        "zone": "All Zones",
        "date": "2019-10-04",
        "disaster": "Cyclone Fani 2019",
        "embedding": None,
    },
    {
        "id": "mock_3",
        "title": "Chennai Floods 2015 — Supply Chain Lessons",
        "content": "Pre-positioned stockpiles at 3 nodal points reduced delivery delays by 60%. Duplicate medical kits across all shelters saved lives.",
        "tags": ["supply", "logistics", "flood"],
        "zone": "Chennai",
        "date": "2015-11-30",
        "disaster": "Chennai Floods 2015",
        "embedding": None,
    },
    {
        "id": "mock_4",
        "title": "Assam Floods 2022 — Shelter Management",
        "content": "Emergency shelter capacity at 110%. Solved with modular tent expansion. Mental health crisis in children post-7 days. Counselors deployed from day 3.",
        "tags": ["shelter", "mental health", "children"],
        "zone": "Assam",
        "date": "2022-07-12",
        "disaster": "Assam Floods 2022",
        "embedding": None,
    },
]


async def search_memories(query: str, top_k: int = 5) -> list[dict]:
    """
    Search crisis memory using semantic similarity.
    1. Embed the query with Gemini
    2. Fetch stored memories (with embeddings) from Firestore
    3. Compute cosine similarity and return top-k results
    """
    try:
        # Get query embedding
        query_embeddings = await get_embeddings([query])
        query_vec = np.array(query_embeddings[0]).reshape(1, -1)

        # Fetch from Firestore
        try:
            memories = memory_service.get_all(order_by="created_at")
        except Exception:
            memories = []

        if not memories:
            memories = MOCK_MEMORIES

        # Score memories with embeddings
        results = []
        for mem in memories:
            embedding = mem.get("embedding")
            if embedding:
                mem_vec = np.array(embedding).reshape(1, -1)
                score = float(cosine_similarity(query_vec, mem_vec)[0][0])
            else:
                # Keyword fallback
                text = (mem.get("content", "") + " " + mem.get("title", "")).lower()
                score = sum(0.15 for word in query.lower().split() if word in text and len(word) > 3)
                score = min(score, 0.99)

            results.append({**mem, "relevance_score": round(score, 4)})

        results.sort(key=lambda x: x["relevance_score"], reverse=True)
        return results[:top_k]

    except Exception as e:
        logger.error(f"Memory search error: {e}")
        return MOCK_MEMORIES[:3]


async def store_memory(data: dict) -> str:
    """Store a new crisis memory with its embedding."""
    text_to_embed = f"{data.get('title', '')} {data.get('content', '')}"
    try:
        embeddings = await get_embeddings([text_to_embed])
        data["embedding"] = embeddings[0]
    except Exception as e:
        logger.warning(f"Could not generate embedding: {e}")
        data["embedding"] = None

    try:
        return memory_service.create(data)
    except Exception as e:
        logger.error(f"Failed to store memory: {e}")
        return "mock_stored_id"

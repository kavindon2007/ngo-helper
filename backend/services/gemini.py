"""
Gemini AI service for NGO HELPER.
Wraps google-generativeai SDK for:
  - Chat completions (Gemini 2.5 Flash)
  - Text embeddings (text-embedding-004)
  - Report analysis
  - Crisis recommendations
"""
import google.generativeai as genai
from utils.config import get_settings
from tenacity import retry, stop_after_attempt, wait_exponential
import logging
import httpx
import json

logger = logging.getLogger(__name__)

_client_initialized = False


def _init_gemini():
    global _client_initialized
    if _client_initialized:
        return
    settings = get_settings()
    if settings.gemini_api_key:
        genai.configure(api_key=settings.gemini_api_key)
        _client_initialized = True
    else:
        raise RuntimeError("GEMINI_API_KEY not set in environment")


SYSTEM_PROMPT = """You are an AI Disaster Coordination Assistant for the NGO HELPER platform.
You assist humanitarian coordinators during active disaster response operations.

Your responsibilities:
- Analyze zone-level data (resources, volunteers, severity)
- Suggest actionable recommendations for resource allocation
- Answer questions about disaster response protocols
- Help prioritize tasks based on severity
- Provide insights from crisis memory (past experience)

Always be concise, factual, and action-oriented. Format recommendations clearly.
When data is unavailable, say so explicitly."""


@retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=1, max=10))
async def chat_with_gemini(message: str, context: dict = None, retrieved_memories: list = None) -> str:
    """Send a message to Gemini and get a response."""
    _init_gemini()

    try:
        model = genai.GenerativeModel(
            model_name="gemini-2.5-flash",
            system_instruction=SYSTEM_PROMPT,
        )

        prompt = ""
        if retrieved_memories:
            memories_str = "\n".join([f"- {m.get('title')}: {m.get('content')}" for m in retrieved_memories])
            prompt = f"Relevant historical crisis data:\n{memories_str}\n\nUser question: {message}"
        else:
            prompt = message

        if context:
            zone_info = ""
            if context.get('zoneName'):
                zone_info = f"\n\n[Current Context: Working in zone '{context['zoneName']}']"
            prompt += zone_info

        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        logger.error(f"Gemini chat error: {e}")
        return f"AI service temporarily unavailable. Error: {str(e)}"


async def get_embeddings(texts: list[str]) -> list[list[float]]:
    """Generate embeddings for semantic search."""
    _init_gemini()

    try:
        embeddings = []
        for text in texts:
            result = genai.embed_content(
                model="models/text-embedding-004",
                content=text,
                task_type="retrieval_document",
            )
            embeddings.append(result['embedding'])
        return embeddings
    except Exception as e:
        logger.error(f"Embedding error: {e}")
        raise


async def analyze_report(report_text: str) -> dict:
    """Extract structured insights from a field report."""
    _init_gemini()

    try:
        model = genai.GenerativeModel(
            "gemini-2.5-flash",
            generation_config=genai.GenerationConfig(
                temperature=1,
                thinking_config=genai.ThinkingConfig(thinking_budget=5000)
            )
        )
        prompt = f"""Analyze this disaster field report and extract structured information.

REPORT:
{report_text[:4000]}

Respond with a JSON object containing:
{{
  "summary": "2-3 sentence summary",
  "urgency": "critical|high|medium|low",
  "key_needs": ["list", "of", "needs"],
  "affected_estimate": <number or null>,
  "recommendations": ["actionable", "items"]
}}
Only return valid JSON."""

        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text)
    except Exception as e:
        logger.error(f"Report analysis error: {e}")
        return {"summary": f"Analysis failed: {str(e)}", "urgency": "medium", "key_needs": [], "recommendations": []}


async def analyze_audio_report(audio_url: str) -> dict:
    """Download audio blob from URL and extract structured JSON via Gemini 2.5 Flash."""
    _init_gemini()

    try:
        # Download audio stream
        async with httpx.AsyncClient() as client:
            resp = await client.get(audio_url)
            resp.raise_for_status()
            audio_bytes = resp.content

        model = genai.GenerativeModel("gemini-2.5-flash")
        prompt = '''Analyze this disaster field audio report. It may be in English, Hindi, or Tamil.
Translate/Transcribe the audio and extract a structured JSON containing:
{
  "need": "Short summary of what is needed",
  "urgency": "critical|high|medium|low",
  "location": "Location mentioned, or 'Unknown'",
  "language_detected": "English|Hindi|Tamil|Other",
  "population": <number or null>
}
Only return valid JSON.'''

        contents = [
            {"mime_type": "audio/webm", "data": audio_bytes},
            prompt
        ]
        
        response = model.generate_content(contents)
        text = response.text.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text)
    except Exception as e:
        logger.error(f"Audio analysis error: {e}")
        return {
            "need": f"Audio processing failed: {str(e)}",
            "urgency": "medium",
            "location": "Unknown",
            "language_detected": "Unknown",
            "population": None
        }


async def get_zone_recommendations(zone_data: dict) -> list[str]:
    """Generate actionable recommendations for a specific zone."""
    _init_gemini()

    try:
        model = genai.GenerativeModel("gemini-2.5-flash", system_instruction=SYSTEM_PROMPT)
        prompt = f"""Based on this zone's current status, provide 3-5 specific, actionable recommendations.

Zone: {zone_data.get('name', 'Unknown')}
Severity: {zone_data.get('severity', 'unknown')}
Volunteers: {zone_data.get('volunteer_count', 0)}
Water Level: {zone_data.get('water', '?')}%
Food Level: {zone_data.get('food', '?')}%
Medical Level: {zone_data.get('medical', '?')}%
Population: {zone_data.get('population', 'unknown')}

Return a JSON array of strings — each string is one recommendation."""

        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        result = json.loads(text)
        return result if isinstance(result, list) else [str(result)]
    except Exception as e:
        logger.error(f"Zone recommendations error: {e}")
        return [f"Could not generate recommendations: {str(e)}"]


async def analyze_causal_report(report_data: dict) -> dict:
    """Perform causal inference given a disaster report context."""
    _init_gemini()

    try:
        model = genai.GenerativeModel("gemini-2.5-flash")
        prompt = f"""You are an advanced Causal Inference Engine for disaster coordination.
Evaluate the following disaster report data and output structured causal analytics identifying counterfactual scenarios (y0 and y1) and producing a risk-weighted recommendation.

REPORT DATA:
{str(report_data)[:4000]}

Respond strictly with a JSON object containing EXACTLY these keys:
{{
  "conflict_factor": <float 0.0 to 1.0 indicating competing resource needs>,
  "confidence": <float 0.0 to 1.0 confidence in projections>,
  "y0_projection": "Short string detailing expected outcome IF NO ACTION is taken",
  "y1_projection": "Short string detailing expected outcome IF ACTION IS TAKEN",
  "priority_score": <float 0.0 to 1.0 indicating urgency, where 1.0 is extreme urgency>,
  "decision_risk": "string (e.g. 'low', 'moderate', 'high', 'critical')",
  "recommendation": "Short action item",
  "reasoning_trace": "String detailing how you arrived at this priority score and recommendation"
}}
Only return valid JSON."""

        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text)
    except Exception as e:
        logger.error(f"Causal analysis error: {e}")
        return {
            "conflict_factor": 0.0,
            "confidence": 0.0,
            "y0_projection": "Unknown",
            "y1_projection": "Unknown",
            "priority_score": 0.0,
            "decision_risk": "unknown",
            "recommendation": f"Analysis failed: {str(e)}",
            "reasoning_trace": "Error parsing JSON or calling Gemini."
        }


async def analyze_dispatch_deduplication(active_dispatches: list) -> dict:
    """Evaluate if dispatches to zones are redundant compared to other NGO activities within 500m radius."""
    _init_gemini()

    try:
        model = genai.GenerativeModel("gemini-2.5-flash")
        
        prompt = f"""You are a disaster relief operations coordinator deduplicating efforts between NGOs.
Given a list of active volunteer dispatches to various disaster zones (including coordinates and zone IDs), identify which dispatches are going to overlapping zones within a 500m radius.

ACTIVE DISPATCHES:
{str(active_dispatches)[:5000]}

Return strictly a JSON object with this format:
{{
   "duplicates": ["ID of dispatch 1", "ID of dispatch 2", ...],
   "recommendations": ["Recommendation on how to reroute or combine efforts", ...]
}}
Only return valid JSON."""

        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text)
    except Exception as e:
        logger.error(f"Deduplication analysis error: {e}")
        return {
            "duplicates": [],
            "recommendations": ["Failed to analyze deployments due to system error."]
        }


async def generate_after_action_report(zone_id: str, crisis_type: str, start_time: str, end_time: str, volunteers_deployed: int, resources_used: dict) -> str:
    """Generate an After Action Report from a closed crisis zone context."""
    _init_gemini()

    try:
        model = genai.GenerativeModel("gemini-2.5-flash")
        prompt = f"""You are an After Action Report (AAR) expert for a disaster relief NGO.
Given the following operational data from a successfully managed disaster zone that has now been closed, generate a professional, full text After Action Report.

CRISIS DATA:
Zone ID: {zone_id}
Crisis Type: {crisis_type}
Start Time: {start_time}
End Time: {end_time}
Volunteers Deployed: {volunteers_deployed}
Resources Used: {str(resources_used)}

The report MUST include exactly these sections:
- Summary
- What Worked
- What Failed
- Recommendations

Please output a comprehensive markdown text report."""

        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        logger.error(f"AAR generation error: {e}")
        return f"Error generation after action report: {str(e)}"

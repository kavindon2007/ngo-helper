import json
import logging
from google import genai
from google.genai import types
from utils.config import get_settings

logger = logging.getLogger(__name__)

SUPPORTED_LANGUAGES = (
    "Tamil", "Telugu", "Hindi", "Bengali", "Marathi",
    "Gujarati", "Kannada", "Malayalam", "Odia", "Punjabi", "Urdu", "English"
)

async def process_voice_report(audio_bytes: bytes, language_hint: str):
    """
    Process an audio report using Gemini 2.5 Flash.
    Transcribes, translates, and extracts structured data.

    Supported languages: Tamil, Telugu, Hindi, Bengali, Marathi,
    Gujarati, Kannada, Malayalam, Odia, Punjabi, Urdu, English
    """
    try:
        settings = get_settings()
        client = genai.Client(api_key=settings.gemini_api_key)
        prompt = (
            f"Please transcribe the audio, translate to English if needed, and extract the required fields. "
            f"The speaker may be speaking in: {language_hint}. "
            f"Supported languages include: {', '.join(SUPPORTED_LANGUAGES)}."
        )
        
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                types.Part.from_bytes(data=audio_bytes, mime_type="audio/webm"),
                prompt
            ],
            config=types.GenerateContentConfig(
                system_instruction='''You are processing a field report from an NGO disaster relief worker.
Extract the following information:
1) location mentioned
2) type of need (categorize as: food / water / medical / shelter)
3) approximate number of people affected
4) urgency level (from 1 to 10)

Respond ONLY in JSON format, with the exact keys:
{
  "transcription": "Original language transcript",
  "translation": "English translation (or empty if already English)",
  "structured_data": {
    "location": "location string",
    "need_type": "category",
    "people_count": "number or text",
    "urgency": "number 1-10"
  }
}''',
                response_mime_type="application/json",
                temperature=0.2,
            )
        )
        
        try:
            data = json.loads(response.text)
            return data
        except json.JSONDecodeError:
            logger.error(f"Failed to parse JSON from Gemini response: {response.text}")
            return {
                "transcription": response.text,
                "translation": "",
                "structured_data": {
                    "location": "Unknown",
                    "need_type": "Unknown",
                    "people_count": "Unknown",
                    "urgency": "Unknown",
                }
            }
            
    except Exception as e:
        logger.error(f"Error processing voice report: {e}")
        raise

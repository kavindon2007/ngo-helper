from google_adk import Agent
from pydantic import BaseModel, Field
from enum import Enum

class NeedType(str, Enum):
    food = "food"
    medical = "medical"
    shelter = "shelter"
    water = "water"
    rescue = "rescue"

class ReportOutput(BaseModel):
    location: str
    urgency_score: int = Field(ge=1, le=10, description="Urgency score from 1 to 10")
    need_type: NeedType
    people_affected: int = Field(description="Estimated number of people affected")
    language_detected: str = Field(description="The detected language of the raw report")

report_parser_agent = Agent(
    name="report_parser",
    model="gemini-2.5-flash",
    instructions="""You are an expert field report parser for an NGO.
Your sole job is to receive raw field report text in any language (including Tamil, Hindi, English) and extract:
- location
- urgency_score (1-10 integer)
- need_type (food/medical/shelter/water/rescue)
- people_affected (integer estimate)
- language_detected
Output exactly according to the schema provided.""",
    output_schema=ReportOutput
)

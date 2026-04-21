from google_adk import Agent
from pydantic import BaseModel
from typing import List

class RankedZone(BaseModel):
    location: str
    priority_score: float
    reasoning: str

class PriorityScorerOutput(BaseModel):
    ranked_zones: List[RankedZone]

priority_scorer_agent = Agent(
    name="priority_scorer",
    model="gemini-2.5-flash",
    instructions="""You are an NGO priority scoring agent.
You will receive a list of parsed reports for multiple zones.
Output a ranked priority list by considering these criteria weights:
- people_affected weight: 40%
- urgency_score weight: 35%
- time_waiting_hours weight: 25%

For each zone, calculate a general priority score, provide a reasoning string explaining the ranking, and return the zones sorted by highest priority first.""",
    output_schema=PriorityScorerOutput
)

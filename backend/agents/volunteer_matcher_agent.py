from google_adk import Agent
from pydantic import BaseModel
from typing import List

class VolunteerAssignment(BaseModel):
    volunteer_id: str
    reason: str

class MatcherOutput(BaseModel):
    assignments: List[VolunteerAssignment]

volunteer_matcher_agent = Agent(
    name="volunteer_matcher",
    model="gemini-2.5-flash",
    instructions="""You are an NGO volunteer matching agent.
You will receive a priority zone's requirement details and a list of available volunteers.
Your objective is to output the optimal assignment of volunteers to the zone.
Matches should be considered based on:
- skill match with the zone need_type
- distance from volunteer home location to the zone
- current workload (tasks completed this week - lower is better)
- language match with the zone's primary population (language_detected)

Return the optimal assignments with a reasoning string for each match explaining why the volunteer was chosen.""",
    output_schema=MatcherOutput
)

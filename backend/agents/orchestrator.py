import json
from typing import List, Dict, Any
from .report_parser_agent import report_parser_agent
from .priority_scorer_agent import priority_scorer_agent
from .volunteer_matcher_agent import volunteer_matcher_agent
from services.burnout_service import calculate_burnout_risk

async def run_orchestration_pipeline(raw_reports: List[str], available_volunteers: List[Dict[str, Any]]):
    thinking_trace = []
    
    # Step 1: Send raw reports to report_parser_agent
    thinking_trace.append("Step 1: Parsing raw reports via report_parser_agent")
    parsed_reports = []
    for report in raw_reports:
        # We assume standard ADK agent signature `agent.run(prompt)` that returns a result containing `data` conforming to the schema
        try:
            result = await report_parser_agent.run(report)
            parsed_data = result.data.model_dump()
            # Adding mock time_waiting_hours for scoring
            parsed_data["time_waiting_hours"] = 2
            parsed_reports.append(parsed_data)
            thinking_trace.append(f"Parsed report: {parsed_data['location']}")
        except Exception as e:
            thinking_trace.append(f"Error parsing report: {str(e)}")

    if not parsed_reports:
        return {"error": "No reports parsed successfully.", "thinking_trace": thinking_trace}

    # Step 2: Send parsed reports to priority_scorer_agent
    thinking_trace.append("Step 2: Scoring and ranking zones via priority_scorer_agent")
    reports_payload = json.dumps(parsed_reports)
    try:
        scoring_result = await priority_scorer_agent.run(f"Rank these zones: {reports_payload}")
        ranked_zones = [zone.model_dump() for zone in scoring_result.data.ranked_zones]
        thinking_trace.append(f"Ranked {len(ranked_zones)} zones.")
    except Exception as e:
        thinking_trace.append(f"Error ranking zones: {str(e)}")
        ranked_zones = []

    # Step 3: For top 3 priority zones, call volunteer_matcher_agent
    thinking_trace.append("Step 3: Matching volunteers to top 3 priority zones")
    top_3_zones = ranked_zones[:3]
    assignments_by_zone = {}
    
    # Filter out highly burned out volunteers before matching
    thinking_trace.append("Filtering out high burnout risk volunteers")
    healthy_volunteers = []
    for vol in available_volunteers:
        try:
            risk_data = calculate_burnout_risk(vol.get('id', ''))
            if risk_data.get('risk') != 'HIGH':
                healthy_volunteers.append(vol)
        except Exception:
            healthy_volunteers.append(vol) # Fallback to including them if error
            
    thinking_trace.append(f"Excluded {len(available_volunteers) - len(healthy_volunteers)} high risk volunteers. {len(healthy_volunteers)} available.")
    volunteers_payload = json.dumps(healthy_volunteers)
    
    for zone in top_3_zones:
        prompt = f"Zone Details: {json.dumps(zone)}\nAvailable Volunteers: {volunteers_payload}"
        try:
            match_result = await volunteer_matcher_agent.run(prompt)
            assignments_by_zone[zone["location"]] = [a.model_dump() for a in match_result.data.assignments]
            thinking_trace.append(f"Matched volunteers for {zone['location']}")
        except Exception as e:
            thinking_trace.append(f"Error matching volunteers for {zone['location']}: {str(e)}")

    # Step 4: Return complete action plan to coordinator dashboard
    thinking_trace.append("Step 4: Orchestration complete. Returning action plan.")
    action_plan = {
        "ranked_zones": ranked_zones,
        "assignments": assignments_by_zone,
        "thinking_trace": thinking_trace
    }
    
    return action_plan

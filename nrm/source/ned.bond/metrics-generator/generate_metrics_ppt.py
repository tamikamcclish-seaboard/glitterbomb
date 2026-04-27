"""
AID Quarterly Metrics PowerPoint Generator
Seaboard Foods
"""

from pptx import Presentation
from datetime import datetime
import os
import sys
import warnings

from config import load_config
from data_loader import (
    load_weekly_hours, load_incident_counts, load_after_hours,
    load_service_request_counts, load_team_incident_counts,
    aggregate_team_hours, load_services, combine_weekly_counts
)
from slides import (
    build_title_slide, build_summary_slide, build_team_slide,
    build_services_slide
)

warnings.filterwarnings("ignore")

# Default config file path
DEFAULT_CONFIG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "config.yaml")


def main(config_path=None):
    # Load config
    config_path = config_path or DEFAULT_CONFIG
    print(f"Loading config from: {config_path}")
    cfg = load_config(config_path)

    quarter = cfg["quarter"]
    paths = cfg["paths"]
    teams = cfg["teams"]

    quarter_label = quarter["label"]
    report_period = quarter["report_period"]
    source_dir = paths["source_dir"]
    first_week_boundary = datetime.strptime(quarter["first_week_boundary"], "%Y-%m-%d")
    quarter_end = datetime.strptime(quarter["end_date"], "%Y-%m-%d")
    quarter_year = datetime.strptime(quarter["start_date"], "%Y-%m-%d").year

    # Resolve paths relative to script directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    template_path = os.path.join(script_dir, paths["template"]) if not os.path.isabs(paths["template"]) else paths["template"]
    output_path = os.path.join(script_dir, paths["output"]) if not os.path.isabs(paths["output"]) else paths["output"]
    fallback_path = os.path.join(script_dir, paths["output_fallback"]) if not os.path.isabs(paths["output_fallback"]) else paths["output_fallback"]

    # Load data
    print("Loading source data...")
    week_labels, week_totals, resource_totals, focus_tasks = load_weekly_hours(source_dir)
    incident_counts, incident_rows = load_incident_counts(source_dir, week_labels, first_week_boundary, quarter_end)
    ah_counts, ah_rows = load_after_hours(source_dir, week_labels, quarter_year, first_week_boundary)
    sr_counts = load_service_request_counts(source_dir, week_labels, first_week_boundary, quarter_end)
    me_counts = load_service_request_counts(source_dir, week_labels, first_week_boundary, quarter_end, include_markers={"[ME]"})
    services, rate_headers = load_services(source_dir)

    print(f"  Weeks: {len(week_labels)}")
    print(f"  Total hours: {sum(week_totals):,.0f}")
    print(f"  Incident hours: {sum(focus_tasks['Incidents']):,.1f}")
    print(f"  Minor enhancement hours: {sum(focus_tasks['Minor Enhancements']):,.1f}")
    print(f"  Service request hours: {sum(focus_tasks['Service Requests']):,.1f}")
    print(f"  Total incidents: {sum(incident_counts)}")
    print(f"  Minor enhancements ({quarter_label}): {sum(me_counts)}")
    print(f"  Service requests ({quarter_label}): {sum(sr_counts)}")
    print(f"  After-hours escalations ({quarter_label}): {sum(ah_counts)}")
    print(f"  Resources: {list(resource_totals.keys())}")
    print(f"  Vendors/services: {len(services)}")

    print("\nBuilding presentation...")
    prs = Presentation(template_path)

    # Remove template placeholder slide
    if len(prs.slides) > 0:
        rId = prs.slides._sldIdLst[0].rId
        prs.part.drop_rel(rId)
        del prs.slides._sldIdLst[0]

    # Title slide
    build_title_slide(prs, quarter_label=quarter_label, report_period=report_period)

    # AID-wide summary slide (F10, SC4)
    build_summary_slide(prs, week_labels, focus_tasks, incident_counts, ah_counts, sr_counts, me_counts, quarter_label=quarter_label)

    # Per-team slides — config-driven iteration (replaces hardcoded if/elif chain)
    for team in teams:
        team_key = team["key"]
        team_label = team["label"]
        ppm_members = set(team["ppm_members"])
        inc_teams = set(team["incident_teams"])
        owner_filter = team.get("owner_filter")
        extra_kpi = team.get("extra_kpi")

        print(f"  Building {team_label} slide...")
        team_hours = aggregate_team_hours(source_dir, resource_totals, focus_tasks, ppm_members)
        team_incidents = load_team_incident_counts(
            source_dir, week_labels, inc_teams, first_week_boundary, quarter_end,
            owner_filter=owner_filter
        )

        # Load team SRs — iterate sr_teams and combine
        sr_series = [
            load_service_request_counts(
                source_dir, week_labels, first_week_boundary, quarter_end,
                team_filter=st, owner_filter=owner_filter
            )
            for st in team["sr_teams"]
        ]
        team_srs = combine_weekly_counts(*sr_series) if sr_series else [0] * len(week_labels)

        # Load team MEs
        me_series = [
            load_service_request_counts(
                source_dir, week_labels, first_week_boundary, quarter_end,
                team_filter=st, owner_filter=owner_filter,
                include_markers={"[ME]"}
            )
            for st in team["sr_teams"]
        ]
        team_mes = combine_weekly_counts(*me_series) if me_series else [0] * len(week_labels)

        # Extra KPI — driven by config
        team_ah = ah_counts if extra_kpi == "after_hours" else None
        team_tpi = None
        if extra_kpi == "tpi":
            tpi_series = [
                load_service_request_counts(
                    source_dir, week_labels, first_week_boundary, quarter_end,
                    team_filter=st, owner_filter=owner_filter,
                    include_markers={"[TPI]"}
                )
                for st in team["sr_teams"]
            ]
            team_tpi = combine_weekly_counts(*tpi_series) if tpi_series else [0] * len(week_labels)

        build_team_slide(
            prs, team_key, team_label, week_labels, team_hours,
            team_incidents, team_srs, team_mes, team_ah,
            tpi_counts=team_tpi, quarter_label=quarter_label
        )

    # Services slide
    build_services_slide(prs, services, rate_headers, quarter_label=quarter_label)

    # Save
    try:
        prs.save(output_path)
        saved_path = output_path
    except PermissionError:
        prs.save(fallback_path)
        saved_path = fallback_path
        print(f"\nPrimary output file is locked; saved copy to: {fallback_path}")

    print(f"\nSaved: {saved_path}")


if __name__ == "__main__":
    config_arg = sys.argv[1] if len(sys.argv) > 1 else None
    main(config_arg)

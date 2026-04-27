import argparse
from datetime import date, timedelta
import html
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import openpyxl


DEFAULT_WORKBOOK = r"H:\CMDB COTS-SaaS Review\CMDB 2-3-2026.xlsm"
DEFAULT_SHEET = "Application Catalog"


def get_default_due_date() -> str:
    due_date = date.today() + timedelta(days=14)
    return f"{due_date.month}/{due_date.day}/{due_date.year}"


def build_subject(due_date: str, subject_override: str) -> str:
    if subject_override:
        return subject_override
    return f"Foods IT Application Review - Action Required by {due_date}"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Create an Outlook draft for CMDB application review."
    )
    parser.add_argument(
        "business_contact",
        nargs="?",
        help="Business Contact value to match",
    )
    parser.add_argument(
        "--workbook",
        default=DEFAULT_WORKBOOK,
        help=f"Path to the CMDB workbook (default: {DEFAULT_WORKBOOK})",
    )
    parser.add_argument(
        "--to",
        default="",
        help="Optional email address to populate in the To field",
    )
    parser.add_argument(
        "--subject",
        default="",
        help="Optional custom Outlook subject line",
    )
    parser.add_argument(
        "--due-date",
        default=get_default_due_date(),
        help="Response due date shown in the email body (default: 14 days from today)",
    )
    return parser.parse_args()


def normalize(value: object) -> str:
    return str(value or "").strip().casefold()


def get_business_contact(provided_value: str | None) -> str:
    if provided_value and provided_value.strip():
        return provided_value.strip()

    try:
        entered_value = input("Business Contact: ").strip()
    except EOFError:
        entered_value = ""

    if not entered_value:
        raise ValueError("Business Contact is required.")

    return entered_value


def get_first_name(full_name: str) -> str:
    parts = full_name.strip().split()
    if not parts:
        return full_name.strip()
    return parts[0]


def load_matching_applications(workbook_path: str, business_contact: str) -> list[dict[str, str]]:
    workbook = openpyxl.load_workbook(workbook_path, read_only=True, keep_vba=False)
    worksheet = workbook[DEFAULT_SHEET]

    indexes = {
        "name": 1,
        "description": 4,
        "it_owner": 7,
        "primary_org": 8,
        "depts": 58,
        "business_contact": 59,
        "dr_tier": 60,
        "lifecycle": 74,
    }

    matches: list[dict[str, str]] = []
    target_contact = normalize(business_contact)

    for row in worksheet.iter_rows(min_row=2, values_only=True):
        if not row[indexes["name"]]:
            continue

        if normalize(row[indexes["it_owner"]]) != "business managed":
            continue

        if normalize(row[indexes["lifecycle"]]) == "retired":
            continue

        if normalize(row[indexes["business_contact"]]) != target_contact:
            continue

        matches.append(
            {
                key: str(row[column] or "").strip()
                for key, column in indexes.items()
            }
        )

    workbook.close()
    return matches


def build_application_sections(applications: list[dict[str, str]]) -> str:
    sections: list[str] = []
    for index, application in enumerate(applications, start=1):
        name = html.escape(application["name"])
        dr_tier = html.escape(application["dr_tier"])
        lifecycle = html.escape(application["lifecycle"])

        sections.append(
            "".join(
                [
                    '<p style="margin:18px 0 6px 0;"><b>',
                    f"{index}. {name}",
                    "</b><br>",
                    '<span style="font-style:italic;">',
                    f"Current DR Tier: {dr_tier} | Current Lifecycle: {lifecycle}",
                    "</span></p>",
                    '<ol style="margin-top:0; padding-left:22px;">',
                    "<li>Are you the correct Business Contact? If not, could you please direct me to the appropriate person?</li>",
                    "<li>Is the DR Tier correct? (options are: Business Critical, Mission Critical, Standard Support)</li>",
                    "<li>Is the Lifecycle correct? (options are: Deprecated, Emerging, Restricted, Retired, Retiring, and Standard)</li>",
                    "</ol>",
                ]
            )
        )
    return "".join(sections)


def build_summary_table(applications: list[dict[str, str]]) -> str:
    headers = [
        "Name",
        "Description",
        "IT Owner",
        "Primary Organization",
        "Depts",
        "Business Contact",
        "Lifecycle",
        "DR Tier",
    ]

    header_html = "".join(
        f'<th style="border:1px solid #c9d3df;padding:8px 10px;text-align:left;background:#1f4e78;color:#ffffff;">{html.escape(header)}</th>'
        for header in headers
    )

    rows: list[str] = []
    for application in applications:
        rows.append(
            "".join(
                [
                    "<tr>",
                    f'<td style="border:1px solid #c9d3df;padding:8px 10px;vertical-align:top;">{html.escape(application["name"])}</td>',
                    f'<td style="border:1px solid #c9d3df;padding:8px 10px;vertical-align:top;">{html.escape(application["description"])}</td>',
                    f'<td style="border:1px solid #c9d3df;padding:8px 10px;vertical-align:top;">{html.escape(application["it_owner"])}</td>',
                    f'<td style="border:1px solid #c9d3df;padding:8px 10px;vertical-align:top;">{html.escape(application["primary_org"])}</td>',
                    f'<td style="border:1px solid #c9d3df;padding:8px 10px;vertical-align:top;">{html.escape(application["depts"])}</td>',
                    f'<td style="border:1px solid #c9d3df;padding:8px 10px;vertical-align:top;">{html.escape(application["business_contact"])}</td>',
                    f'<td style="border:1px solid #c9d3df;padding:8px 10px;vertical-align:top;">{html.escape(application["lifecycle"])}</td>',
                    f'<td style="border:1px solid #c9d3df;padding:8px 10px;vertical-align:top;">{html.escape(application["dr_tier"])}</td>',
                    "</tr>",
                ]
            )
        )

    return "".join(
        [
            '<p style="margin:24px 0 8px 0;"><b>Application Summary</b></p>',
            '<table style="border-collapse:collapse;font-size:13px;font-family:Calibri, Arial, sans-serif;">',
            "<thead><tr>",
            header_html,
            "</tr></thead>",
            "<tbody>",
            "".join(rows),
            "</tbody></table>",
        ]
    )


DEFINITIONS_HTML = (
    '<p style="margin-top:24px;"><b><u>Definitions</u></b></p>'
    '<p style="margin:6px 0 2px 0;"><b>Lifecycle:</b></p>'
    '<ul style="margin-top:0;padding-left:22px;">'
    "<li><b>Emerging</b> &ndash; very new, just starting to use it, or even a POC</li>"
    "<li><b>Deprecated</b> &ndash; application is in an unsupported state and is nearing end of life and/or active use</li>"
    "<li><b>Restricted</b> &ndash; application is in limited life, data must be retained for certain period prior to retiring</li>"
    "<li><b>Retired</b> &ndash; application is no longer being used</li>"
    "<li><b>Retiring</b> &ndash; application is nearing end of life and is in the process of being retired. Still being used but end date is in sight.</li>"
    "<li><b>Standard</b> &ndash; application is established &amp; being used</li>"
    "</ul>"
    '<p style="margin:12px 0 2px 0;"><b>DR Tier:</b></p>'
    '<ul style="margin-top:0;padding-left:22px;">'
    "<li><b>Mission-critical</b> &ndash; indispensable; failure halts operations immediately</li>"
    "<li><b>Business critical</b> &ndash; essential for daily efficiency, but temporary workarounds are possible</li>"
    "</ul>"
)


def build_html(contact_name: str, applications: list[dict[str, str]], due_date: str) -> str:
    intro_name = html.escape(get_first_name(contact_name))
    application_sections = build_application_sections(applications)
    summary_table = build_summary_table(applications)
    
    # Format today's date in M/D/YYYY format
    today = date.today()
    today_str = f"{today.month}/{today.day}/{today.year}"
    
    # Build footer with contact name, app count, today's date, and due date
    app_count = len(applications)
    footer = (
        f'<ul style="margin-top:18px;font-family:Calibri;font-size:11pt;color:#666666;padding-left:22px;">'
        f'<li>{html.escape(contact_name)} - {app_count} apps'
        f'<ul style="margin-top:0;padding-left:22px;">'
        f'<li>{today_str} reached out.  Due date {html.escape(due_date)}</li>'
        f'</ul>'
        f'</li>'
        f'</ul>'
    )

    return "".join(
        [
            "<html><body style=\"font-family:Calibri, Arial, sans-serif;font-size:14px;color:#1f1f1f;\">",
            f"<p>Hi {intro_name},</p>",
            "<p>Foods IT is currently reviewing all applications. According to our records, you are listed as the business contact for the applications below. Please review the list and then answer the following questions for each application. ",
            f"<b>Please respond by {html.escape(due_date)}.</b></p>",
            application_sections,
            summary_table,
            DEFINITIONS_HTML,
            "<p style=\"margin-top:18px;\">Thank you for your time and assistance!</p>",
            footer,
            "</body></html>",
        ]
    )


def next_business_day(from_date: date) -> date:
    """Return the first weekday after from_date."""
    next_day = from_date + timedelta(days=1)
    while next_day.weekday() >= 5:  # 5=Saturday, 6=Sunday
        next_day += timedelta(days=1)
    return next_day


def parse_due_date(due_date_str: str) -> date:
    """Parse a due date string in M/D/YYYY format back to a date object."""
    parts = due_date_str.strip().split("/")
    return date(int(parts[2]), int(parts[0]), int(parts[1]))


def create_calendar_reminder(contact_name: str, due_date_str: str) -> None:
    follow_up_date = next_business_day(parse_due_date(due_date_str))
    reminder_date = f"{follow_up_date.month}/{follow_up_date.day}/{follow_up_date.year}"
    escaped_contact = contact_name.replace("'", "''")
    powershell_script = f"""
$outlook = New-Object -ComObject Outlook.Application
$appt = $outlook.CreateItem(1)
$appt.Subject = '{escaped_contact} CMDB Follow Up'
$appt.Start = '{reminder_date} 7:30 AM'
$appt.Duration = 30
$appt.ReminderSet = $true
$appt.ReminderMinutesBeforeStart = 0
$appt.Save()
Write-Host 'Calendar reminder created.'
""".strip()

    result = subprocess.run(
        [
            "powershell",
            "-NoProfile",
            "-ExecutionPolicy",
            "Bypass",
            "-Command",
            powershell_script,
        ],
        capture_output=True,
        text=True,
        check=False,
    )

    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip() or result.stdout.strip() or "Failed to create calendar reminder.")


def build_powershell_script(html_path: str, subject: str, to_address: str) -> str:
    escaped_html_path = html_path.replace("'", "''")
    escaped_subject = subject.replace("'", "''")
    escaped_to = to_address.replace("'", "''")

    return f"""
$htmlBody = Get-Content '{escaped_html_path}' -Raw -Encoding UTF8
$outlook = New-Object -ComObject Outlook.Application
$mail = $outlook.CreateItem(0)
$mail.Display()
Start-Sleep -Milliseconds 1200
$signatureHtml = $mail.HTMLBody
$bodyContent = $htmlBody -replace '(?is)</body>\\s*</html>\\s*$',''
$mail.HTMLBody = $bodyContent + '<br><br>' + $signatureHtml
$mail.Subject = '{escaped_subject}'
if ('{escaped_to}') {{
    $mail.To = '{escaped_to}'
}}
Write-Host 'Outlook draft created.'
""".strip()


def create_outlook_draft(html_body: str, subject: str, to_address: str) -> None:
    with tempfile.NamedTemporaryFile(delete=False, suffix=".html", mode="w", encoding="utf-8") as html_file:
        html_file.write(html_body)
        html_path = html_file.name

    powershell_script = build_powershell_script(html_path, subject, to_address)

    try:
        result = subprocess.run(
            [
                "powershell",
                "-NoProfile",
                "-ExecutionPolicy",
                "Bypass",
                "-Command",
                powershell_script,
            ],
            capture_output=True,
            text=True,
            check=False,
        )
    finally:
        if os.path.exists(html_path):
            os.remove(html_path)

    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip() or result.stdout.strip() or "Failed to create Outlook draft.")


def main() -> int:
    args = parse_args()
    try:
        business_contact = get_business_contact(args.business_contact)
    except ValueError as error:
        print(str(error), file=sys.stderr)
        return 1

    workbook_path = Path(args.workbook)

    if not workbook_path.exists():
        print(f"Workbook not found: {workbook_path}", file=sys.stderr)
        return 1

    applications = load_matching_applications(str(workbook_path), business_contact)
    if not applications:
        print("No applications matched the supplied Business Contact and filter criteria.")
        return 0

    html_body = build_html(business_contact, applications, args.due_date)
    subject = build_subject(args.due_date, args.subject)
    create_outlook_draft(html_body, subject, args.to)
    create_calendar_reminder(business_contact, args.due_date)

    print(f"Created Outlook draft for {business_contact} with {len(applications)} application(s).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
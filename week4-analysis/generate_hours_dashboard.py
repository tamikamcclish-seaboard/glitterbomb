from __future__ import annotations

from generate_hours_dashboard_exact import OUTPUT_HTML, build_dashboard


def main() -> int:
    OUTPUT_HTML.write_text(build_dashboard(), encoding="utf-8")
    print(OUTPUT_HTML)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
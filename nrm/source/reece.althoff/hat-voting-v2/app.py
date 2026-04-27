"""
Hack-a-Thon v2 — Hackathon voting system powered by Streamlit.
State is persisted to a local JSON file (no database required).
"""

import csv
import hashlib
import io
import json
import os
import random
import socket
from datetime import timedelta
from pathlib import Path

import streamlit as st

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
DATA_FILE = Path(__file__).parent / "data.json"
ADMIN_HASH = hashlib.sha256("hat2024".encode()).hexdigest()

DEFAULT_STATE = {
    "current_week": 1,
    "participants": [],       # list of {"name": str, "in_hat": bool, "pin_hash": str}
    "drawn": [],              # names drawn from the hat (in order)
    "voting_open": False,
    "winners_announced": False,
    "categories": ["Most Creative", "Best Execution"],
    "votes": {},              # {category: {voter: voted_for}}
    "voting_mode": "cant_self_vote",  # drawn_cant_vote | cant_self_vote | free_vote
    "history": [],            # past week summaries
    "exclude_previous_winners": True,
}

# ---------------------------------------------------------------------------
# Persistence helpers
# ---------------------------------------------------------------------------

def _load() -> dict:
    if DATA_FILE.exists():
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return json.loads(json.dumps(DEFAULT_STATE))


def _save(data: dict) -> None:
    tmp_path = DATA_FILE.with_suffix(".tmp")
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    os.replace(tmp_path, DATA_FILE)


def _get() -> dict:
    """Load latest data from disk on every rerun to stay in sync with other sessions."""
    st.session_state.data = _load()
    return st.session_state.data


def _commit() -> None:
    """Persist session data to disk."""
    _save(st.session_state.data)

# ---------------------------------------------------------------------------
# Utility helpers
# ---------------------------------------------------------------------------

def _lan_ip() -> str:
    """Best-effort LAN IP detection."""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def _hash_pin(pin: str) -> str:
    return hashlib.sha256(pin.encode()).hexdigest()


def _participant_names(data: dict) -> list[str]:
    return [p["name"] for p in data["participants"]]


def _in_hat_names(data: dict) -> list[str]:
    return [p["name"] for p in data["participants"] if p["in_hat"]]


def _category_winner(data: dict, category: str) -> tuple[str, int]:
    """Return (winner_name, vote_count) for a category. Ties broken deterministically."""
    cat_votes = data["votes"].get(category, {})
    if not cat_votes:
        return ("—", 0)
    tally: dict[str, int] = {}
    for voted_for in cat_votes.values():
        tally[voted_for] = tally.get(voted_for, 0) + 1
    max_count = max(tally.values())
    # deterministic tie-break: alphabetical
    winners = sorted(n for n, c in tally.items() if c == max_count)
    return (winners[0], max_count)


def _vote_tally(data: dict, category: str) -> dict[str, int]:
    cat_votes = data["votes"].get(category, {})
    tally: dict[str, int] = {}
    for voted_for in cat_votes.values():
        tally[voted_for] = tally.get(voted_for, 0) + 1
    return dict(sorted(tally.items(), key=lambda x: (-x[1], x[0])))


def _previous_winners(data: dict) -> set[str]:
    """Collect names that won any category in any past week."""
    winners = set()
    for entry in data.get("history", []):
        for info in entry.get("results", {}).values():
            w = info.get("winner", "\u2014")
            if w != "\u2014":
                winners.add(w)
    return winners

# ---------------------------------------------------------------------------
# Dialogs
# ---------------------------------------------------------------------------

@st.dialog("✅ Week Closed!")
def _show_week_closed_dialog(summary: dict):
    week_num = summary.get("week", "?")
    st.write(f"**Week {week_num}** has been archived.")
    st.divider()
    results = summary.get("results", {})
    for cat, info in results.items():
        winner = info.get("winner", "—")
        votes = info.get("votes", 0)
        tally = info.get("tally", {})
        if winner != "—":
            st.write(f"**{cat}:** 🥇 {winner} ({votes} vote{'s' if votes != 1 else ''})")
            if tally and len(tally) > 1:
                for name, c in tally.items():
                    if name != winner:
                        st.caption(f"  {name}: {c}")
        else:
            st.write(f"**{cat}:** No votes.")
    st.divider()
    new_week = st.session_state.data.get("current_week", week_num + 1)
    st.write(f"Now on **Week {new_week}**. All participants are back in the pool.")
    if st.button("Got it!", type="primary", use_container_width=True):
        del st.session_state["_week_closed_summary"]
        st.rerun()

# ---------------------------------------------------------------------------
# Page config
# ---------------------------------------------------------------------------
st.set_page_config(page_title="🥓 Hack-a-Thon", page_icon="🥓", layout="wide")

# ---------------------------------------------------------------------------
# Sidebar — navigation + LAN info
# ---------------------------------------------------------------------------
st.sidebar.title("🥓 Hack-a-Thon")
lan_ip = _lan_ip()
st.sidebar.info(f"**Join on LAN:** http://{lan_ip}:8501")

# Show current week in sidebar
_sidebar_data = _load()
st.sidebar.markdown(f"### Week {_sidebar_data.get('current_week', 1)}")

page = st.sidebar.radio("Navigate", ["Participant", "Admin"], label_visibility="collapsed")

# ===================================================================
# PARTICIPANT PAGE
# ===================================================================
if page == "Participant":
    data = _get()

    st.title(f"🥓 Hack-a-Thon — Week {data.get('current_week', 1)}")

    verified_voter = st.session_state.get("verified_voter")

    # --- Registration / Login --------------------------------------------
    if not verified_voter:
        st.header("Register or Sign In")
        with st.form("register_form", clear_on_submit=True):
            reg_name = st.text_input("Your name").strip()
            reg_pin = st.text_input("4-digit PIN", type="password", max_chars=4)
            submitted = st.form_submit_button("Join / Sign In")
            if submitted:
                if not reg_name:
                    st.warning("Please enter a name.")
                elif len(reg_name) > 50:
                    st.warning("Name must be 50 characters or less.")
                elif not reg_pin or not reg_pin.isdigit() or len(reg_pin) != 4:
                    st.warning("PIN must be exactly 4 digits.")
                else:
                    existing = next((p for p in data["participants"] if p["name"].lower() == reg_name.lower()), None)
                    if existing:
                        if existing.get("pin_hash") == _hash_pin(reg_pin):
                            st.session_state.verified_voter = existing["name"]
                            st.success(f"Welcome back, **{existing['name']}**! 🥓")
                            st.rerun()
                        else:
                            st.error("That name is already registered and the PIN doesn't match.")
                    else:
                        data["participants"].append({"name": reg_name, "in_hat": True, "pin_hash": _hash_pin(reg_pin)})
                        st.session_state.verified_voter = reg_name
                        _commit()
                        st.success(f"**{reg_name}** is in the pool! 🥓")
    else:
        st.success(f"Signed in as **{verified_voter}**")

    # --- Live-updating section (auto-reruns every 5 seconds) -------------
    @st.fragment(run_every=timedelta(seconds=5))
    def _participant_live():
        data = _get()
        voter = st.session_state.get("verified_voter")

        # Show who's in the hat
        in_hat = _in_hat_names(data)
        if data.get("exclude_previous_winners", True):
            prev_winners = _previous_winners(data)
            in_hat = [n for n in in_hat if n not in prev_winners]
        if in_hat:
            st.caption(f"**In the pool ({len(in_hat)}):** {', '.join(sorted(in_hat))}")

        # --- Drawn names (read-only) ------------------------------------
        if data["drawn"]:
            st.header("Drawn Presenters")
            for i, name in enumerate(data["drawn"], 1):
                st.write(f"{i}. {name}")

        # --- Voting ------------------------------------------------------
        if data["voting_open"] and data["drawn"]:
            st.header("Vote")

            if not voter:
                with st.form("voter_verify", clear_on_submit=False):
                    all_names = _participant_names(data)
                    voter_pick = st.selectbox("Who are you?", [""] + sorted(all_names))
                    voter_pin = st.text_input("Your 4-digit PIN", type="password", max_chars=4)
                    if st.form_submit_button("Verify"):
                        if not voter_pick:
                            st.warning("Please select your name.")
                        elif not voter_pin:
                            st.warning("Please enter your PIN.")
                        else:
                            participant = next((p for p in data["participants"] if p["name"] == voter_pick), None)
                            if participant and participant.get("pin_hash") == _hash_pin(voter_pin):
                                st.session_state.verified_voter = voter_pick
                                st.rerun(scope="app")
                            else:
                                st.error("Wrong PIN.")
            else:
                st.success(f"Voting as **{voter}**")

                mode = data["voting_mode"]
                eligible_presenters = list(data["drawn"])

                if mode == "drawn_cant_vote" and voter in data["drawn"]:
                    st.warning("Drawn participants cannot vote in this mode.")
                else:
                    for cat in data["categories"]:
                        already_voted = data["votes"].get(cat, {}).get(voter)
                        if already_voted:
                            st.info(f"**{cat}:** You voted for **{already_voted}**.")
                        else:
                            choices = list(eligible_presenters)
                            if mode == "cant_self_vote" and voter in choices:
                                choices.remove(voter)
                            pick = st.selectbox(f"Vote — {cat}", [""] + choices, key=f"vote_{cat}")
                            if pick:
                                data["votes"].setdefault(cat, {})[voter] = pick
                                _commit()
                                st.toast(f"Vote recorded for {pick} in {cat}!")
                                st.rerun()

        elif data["voting_open"] and not data["drawn"]:
            st.info("Voting is open but no names have been drawn yet.")
        elif not data["voting_open"] and data["drawn"]:
            st.info("Voting is currently closed.")

        # --- Winners announcement ---------------------------------------
        if data.get("winners_announced") and data["drawn"]:
            st.header("🏆 Winners")
            for cat in data["categories"]:
                winner, count = _category_winner(data, cat)
                if winner != "—":
                    st.write(f"**{cat}:** 🥇 **{winner}** ({count} vote{'s' if count != 1 else ''})")
                else:
                    st.write(f"**{cat}:** No votes.")
            # Only fire balloons once per announcement
            if not st.session_state.get("_balloons_fired"):
                st.session_state._balloons_fired = True
                st.balloons()
        else:
            st.session_state._balloons_fired = False

    _participant_live()

# ===================================================================
# ADMIN PAGE
# ===================================================================
else:
    st.title("🥓 Hack-a-Thon — Admin")

    # --- Auth -----------------------------------------------------------
    if "admin_auth" not in st.session_state:
        st.session_state.admin_auth = False

    if not st.session_state.admin_auth:
        with st.form("admin_login"):
            pwd = st.text_input("Admin password", type="password")
            if st.form_submit_button("Login"):
                if hashlib.sha256(pwd.encode()).hexdigest() == ADMIN_HASH:
                    st.session_state.admin_auth = True
                    st.rerun()
                else:
                    st.error("Wrong password.")
        st.stop()

    data = _get()

    # --- Tabs -----------------------------------------------------------
    tabs = st.tabs([
        "Draw", "Voting", "Categories", "Results", "Week",
        "Participants", "History", "Export", "Reset",
    ])

    # === Draw tab =======================================================
    with tabs[0]:
        st.subheader("🥓 Draw from the Pool")
        exclude_prev = st.checkbox(
            "Exclude previous winners from drawing",
            value=data.get("exclude_previous_winners", True),
            key="exclude_prev_winners",
        )
        if exclude_prev != data.get("exclude_previous_winners", True):
            data["exclude_previous_winners"] = exclude_prev
            _commit()
            st.rerun()
        in_hat = _in_hat_names(data)
        if data.get("exclude_previous_winners", True):
            prev_winners = _previous_winners(data)
            eligible = [n for n in in_hat if n not in prev_winners]
            excluded = sorted(prev_winners & set(in_hat))
        else:
            eligible = in_hat
            excluded = []
        st.write(f"**Eligible to draw:** {len(eligible)}")
        if eligible:
            st.caption(", ".join(sorted(eligible)))
        if excluded:
            st.caption(f"🏆 Excluded (previous winners): {', '.join(excluded)}")

        col1, col2 = st.columns(2)
        with col1:
            if st.button("🎲 Draw a Name", disabled=len(eligible) == 0):
                # Deterministic shuffle seeded on names for reproducibility within a round
                pool = sorted(eligible)
                random.shuffle(pool)
                drawn_name = pool[0]
                # Remove from hat
                for p in data["participants"]:
                    if p["name"] == drawn_name:
                        p["in_hat"] = False
                        break
                data["drawn"].append(drawn_name)
                _commit()
                st.success(f"🎉 **{drawn_name}** was drawn!")
                st.rerun()

        with col2:
            if st.button("🎲 Draw All Remaining", disabled=len(eligible) == 0):
                pool = sorted(eligible)
                random.shuffle(pool)
                for name in pool:
                    for p in data["participants"]:
                        if p["name"] == name:
                            p["in_hat"] = False
                            break
                    data["drawn"].append(name)
                _commit()
                st.success(f"Drew {len(pool)} names!")
                st.rerun()

        if data["drawn"]:
            st.write("**Draw order:**")
            for i, name in enumerate(data["drawn"], 1):
                st.write(f"{i}. {name}")

    # === Voting tab =====================================================
    with tabs[1]:
        st.subheader("Voting Controls")

        # Voting mode
        mode_labels = {
            "cant_self_vote": "Can't self-vote",
            "drawn_cant_vote": "Drawn can't vote",
            "free_vote": "Free vote (no restrictions)",
        }
        mode_descriptions = {
            "cant_self_vote": "Everyone can vote, but you cannot cast a vote for yourself. Good for keeping things honest.",
            "drawn_cant_vote": "Only participants who were NOT drawn can vote. Presenters sit out of voting entirely.",
            "free_vote": "Anyone can vote for anyone — including themselves. No restrictions at all.",
        }
        current_mode = data["voting_mode"]
        new_mode = st.radio(
            "Voting mode",
            list(mode_labels.keys()),
            format_func=lambda k: mode_labels[k],
            index=list(mode_labels.keys()).index(current_mode),
        )
        if new_mode != current_mode:
            data["voting_mode"] = new_mode
            _commit()
        st.caption(mode_descriptions[data["voting_mode"]])

        st.divider()

        if data["voting_open"]:
            st.success("Voting is **OPEN**")
            if st.button("🔒 Close Voting"):
                data["voting_open"] = False
                _commit()
                st.rerun()
        else:
            st.warning("Voting is **CLOSED**")
            col_open, col_announce = st.columns(2)
            with col_open:
                if st.button("🔓 Open Voting"):
                    data["voting_open"] = True
                    data["winners_announced"] = False
                    _commit()
                    st.rerun()
            with col_announce:
                announced = data.get("winners_announced", False)
                if announced:
                    st.info("🏆 Winners are live on the participant screen.")
                    if st.button("Hide Winners"):
                        data["winners_announced"] = False
                        _commit()
                        st.rerun()
                else:
                    if st.button("🏆 Announce Winners", disabled=not data["drawn"]):
                        data["winners_announced"] = True
                        _commit()
                        st.rerun()

        # Live vote counts (auto-refreshes every 10 seconds)
        st.divider()

        @st.fragment(run_every=timedelta(seconds=10))
        def _live_vote_counts():
            data = _load()
            st.subheader("Live Vote Counts")
            total_participants = len(data["participants"])
            for cat in data["categories"]:
                tally = _vote_tally(data, cat)
                voters_in_cat = sum(tally.values()) if tally else 0
                pct = int(voters_in_cat / total_participants * 100) if total_participants else 0
                st.write(f"**{cat}** — {voters_in_cat}/{total_participants} voted ({pct}%)")
                if tally:
                    for name, count in tally.items():
                        st.write(f"  - {name}: {count}")
                else:
                    st.caption("No votes yet.")

        _live_vote_counts()

    # === Categories tab =================================================
    with tabs[2]:
        st.subheader("Vote Categories")
        st.caption("Edit the list of categories voters choose from.")

        for i, cat in enumerate(data["categories"]):
            col_a, col_b = st.columns([4, 1])
            col_a.write(f"**{i+1}.** {cat}")
            if col_b.button("❌", key=f"del_cat_{i}"):
                data["categories"].pop(i)
                # Remove associated votes
                data["votes"].pop(cat, None)
                _commit()
                st.rerun()

        with st.form("add_cat", clear_on_submit=True):
            new_cat = st.text_input("New category name")
            if st.form_submit_button("Add Category"):
                new_cat = new_cat.strip()
                if not new_cat:
                    st.warning("Please enter a category name.")
                elif len(new_cat) > 100:
                    st.warning("Category name must be 100 characters or less.")
                else:
                    data["categories"].append(new_cat)
                    _commit()
                    st.rerun()

    # === Results tab ====================================================
    with tabs[3]:
        st.subheader("🏆 Results")
        if not any(data["votes"].values()):
            st.info("No votes recorded yet.")
        else:
            for cat in data["categories"]:
                winner, count = _category_winner(data, cat)
                tally = _vote_tally(data, cat)
                st.write(f"### {cat}")
                if winner == "—":
                    st.write("No votes.")
                else:
                    st.write(f"🥇 **{winner}** ({count} vote{'s' if count != 1 else ''})")
                    if len(tally) > 1:
                        for name, c in tally.items():
                            if name != winner:
                                st.write(f"  - {name}: {c}")
                st.divider()

    # === Participants tab ===============================================
    with tabs[5]:
        st.subheader("Manage Participants")

        with st.form("admin_add_participant", clear_on_submit=True):
            new_name = st.text_input("Add a participant").strip()
            new_pin = st.text_input("Set their 4-digit PIN", type="password", max_chars=4)
            if st.form_submit_button("➕ Add"):
                if not new_name:
                    st.warning("Please enter a name.")
                elif len(new_name) > 50:
                    st.warning("Name must be 50 characters or less.")
                elif not new_pin or not new_pin.isdigit() or len(new_pin) != 4:
                    st.warning("PIN must be exactly 4 digits.")
                elif new_name.lower() in [n.lower() for n in _participant_names(data)]:
                    st.warning("That name is already registered.")
                else:
                    data["participants"].append({"name": new_name, "in_hat": True, "pin_hash": _hash_pin(new_pin)})
                    _commit()
                    st.toast(f"{new_name} added to the pool!")
                    st.rerun()

        st.divider()
        if not data["participants"]:
            st.info("No participants registered yet.")
        else:
            for i, p in enumerate(data["participants"]):
                col_a, col_b, col_c = st.columns([3, 1, 1])
                status = "🥓 In Pool" if p["in_hat"] else ("🎤 Drawn" if p["name"] in data["drawn"] else "⏸️ Out")
                col_a.write(f"**{p['name']}** — {status}")
                if not p["in_hat"] and p["name"] not in data["drawn"]:
                    if col_b.button("↩️ Return", key=f"return_{i}"):
                        data["participants"][i]["in_hat"] = True
                        _commit()
                        st.rerun()
                if col_c.button("🗑️", key=f"del_part_{i}"):
                    name = data["participants"][i]["name"]
                    data["participants"].pop(i)
                    if name in data["drawn"]:
                        data["drawn"].remove(name)
                    # Remove votes by and for this participant
                    for cat_votes in data["votes"].values():
                        cat_votes.pop(name, None)
                        for voter, voted_for in list(cat_votes.items()):
                            if voted_for == name:
                                del cat_votes[voter]
                    _commit()
                    st.rerun()

    # === History tab ====================================================
    with tabs[6]:
        st.subheader("📅 Past Weeks")
        history = data.get("history", [])
        if not history:
            st.info("No past weeks recorded yet. Close a week to archive its results here.")
        else:
            for entry in reversed(history):
                week_num = entry.get("week", "?")
                with st.expander(f"Week {week_num}", expanded=False):
                    drawn = entry.get("drawn", [])
                    if drawn:
                        st.write(f"**Drawn:** {', '.join(drawn)}")
                    results = entry.get("results", {})
                    for cat, info in results.items():
                        winner = info.get("winner", "—")
                        votes = info.get("votes", 0)
                        tally = info.get("tally", {})
                        st.write(f"**{cat}:** 🥇 {winner} ({votes} vote{'s' if votes != 1 else ''})")
                        if tally and len(tally) > 1:
                            for name, c in tally.items():
                                if name != winner:
                                    st.caption(f"  {name}: {c}")

    # === Export tab ======================================================
    with tabs[7]:
        st.subheader("Export Results")

        if st.button("📥 Download CSV"):
            buf = io.StringIO()
            writer = csv.writer(buf)
            writer.writerow(["Week", "Category", "Candidate", "Votes", "Winner"])
            current_week = data.get("current_week", 1)
            for cat in data["categories"]:
                tally = _vote_tally(data, cat)
                winner, _ = _category_winner(data, cat)
                if tally:
                    for name, count in tally.items():
                        writer.writerow([current_week, cat, name, count, "Yes" if name == winner else ""])
                else:
                    writer.writerow([current_week, cat, "", 0, ""])
            st.download_button(
                "💾 Save CSV",
                data=buf.getvalue(),
                file_name=f"hackathon_week{current_week}_results.csv",
                mime="text/csv",
            )

        st.divider()
        st.subheader("Raw Data (JSON)")
        st.json(data)

    # === Week tab =======================================================
    with tabs[4]:
        st.subheader("⏩ Close & Advance Week")

        current_week = data.get("current_week", 1)
        st.write(f"**Current week:** {current_week}")

        st.divider()
        st.write("Archives this week's results to History, puts everyone back in the pool, and advances to the next week.")
        if st.button("⏩ Close Week & Start Next"):
            # Archive current week
            summary = {
                "week": current_week,
                "drawn": list(data["drawn"]),
                "results": {},
            }
            for cat in data["categories"]:
                winner, count = _category_winner(data, cat)
                tally = _vote_tally(data, cat)
                summary["results"][cat] = {"winner": winner, "votes": count, "tally": tally}
            data["history"].append(summary)

            # Reset for next week
            data["drawn"] = []
            data["votes"] = {}
            data["voting_open"] = False
            data["winners_announced"] = False
            data["current_week"] = current_week + 1
            for p in data["participants"]:
                p["in_hat"] = True
            _commit()
            st.session_state._week_closed_summary = summary
            st.rerun()

        # Show modal after week close
        if st.session_state.get("_week_closed_summary"):
            _show_week_closed_dialog(st.session_state._week_closed_summary)

    # === Reset tab ======================================================
    with tabs[8]:
        st.subheader("Reset")

        current_week = data.get("current_week", 1)

        # Clear checkbox before widget renders if a wipe/cancel just happened
        if st.session_state.get("_clear_wipe_checkbox"):
            st.session_state.confirm_wipe = False
            del st.session_state["_clear_wipe_checkbox"]

        st.write("🔄 **Reset current week** — clears draws & votes but stays on the same week.")
        if st.button("🔄 Reset Week"):
            data["drawn"] = []
            data["votes"] = {}
            data["voting_open"] = False
            for p in data["participants"]:
                p["in_hat"] = True
            _commit()
            st.success(f"Week {current_week} reset. All participants back in the pool.")
            st.rerun()

        st.divider()
        st.write("💥 **Full wipe** — removes everything and starts fresh from Week 1.")
        confirm_wipe = st.checkbox("I understand this deletes all data", key="confirm_wipe")
        if st.button("💥 Full Wipe", disabled=not confirm_wipe):
            st.session_state.pending_wipe = True
            st.rerun()

        if st.session_state.get("pending_wipe"):
            st.error("⚠️ Are you sure? This cannot be undone.")
            col_yes, col_no = st.columns(2)
            with col_yes:
                if st.button("Yes, wipe everything", type="primary"):
                    st.session_state.data = json.loads(json.dumps(DEFAULT_STATE))
                    _commit()
                    st.session_state.pending_wipe = False
                    st.session_state._clear_wipe_checkbox = True
                    st.success("All data wiped.")
                    st.rerun()
            with col_no:
                if st.button("Cancel"):
                    st.session_state.pending_wipe = False
                    st.session_state._clear_wipe_checkbox = True
                    st.rerun()

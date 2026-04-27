# In-Transit Inventory Visibility — What It Takes

**Project:** In-Transit Inventory Visibility  
**Status:** Discovery Spike — Week 3  
**Created:** April 13, 2026  
**Purpose:** Make explicit the process commitments required to make in-transit visibility work. The prototype shows what's possible. This document shows what's required.

---

## The Core Truth

The prototype looks simple: a dashboard that shows what's in-transit, where it's going, and when it will arrive. But the dashboard is only as good as the data feeding it. And that data doesn't come from technology — it comes from people doing things differently than they do today.

**Every feature on the screen has a process behind it. If the process doesn't happen, the feature doesn't work.**

---

## What the Screen Shows vs. What Must Happen

### 1. "Transfer shows up when it ships"

**What the planner sees:** A new row appears on the dashboard as soon as a truck leaves.

**What must actually happen:**

| Source | Process Required | Who | Today? |
|---|---|---|---|
| **Carlisle (plant origin)** | Billing/ship event must fire in near-real-time — not batched to end-of-shift or next morning | Plant floor / Carlisle admins | **Unknown** — need to verify timing of Carlisle billing events |
| **EDI 3PL** | 3PL must send EDI 945 (Shipping Advice) same-day, not days later | 3PL partner | **Varies** — some 3PLs send 945s promptly, some don't. We don't control this. |
| **Non-EDI 3PL** | Billing clerk at the plant must manually enter the shipment into the ERP the same day they learn about it | Billing clerk | **New process** — this does not happen today in a structured way. |

**The hard question for the business:**  
If a billing clerk is busy and doesn't enter a manual 3PL shipment until the next day, the planner has no idea that inventory is moving. **Are we prepared to make same-day entry a firm expectation with accountability?** Or will this become another "best effort" process that degrades over time?

---

### 2. "Expected arrival date and overdue alerts"

**What the planner sees:** Each transfer shows when it should arrive. Overdue transfers are flagged in red.

**What must actually happen:**

| Requirement | Process Required | Who | Today? |
|---|---|---|---|
| **Lane reference table** | Someone must build a table of expected transit days for every origin→destination pair | Operations / Supply Chain | **Does not exist** — needs to be created from scratch. |
| **Lane table maintenance** | When new lanes are added, transit times change seasonally, or a new 3PL is onboarded, the table must be updated | Designated owner (TBD) | **No owner** — who will maintain this? |
| **Manual shipment expected date** | For non-EDI 3PL entries, the billing clerk must enter a reasonable expected arrival date | Billing clerk | **New data point** — clerks don't estimate arrival times today. |

**The hard question for the business:**  
The lane table is the foundation of "Expected Today" and "Overdue." Without it, those two features don't exist. **Who owns building it, and who owns keeping it accurate?** If nobody owns it, the overdue alerts will fire on bad data and planners will stop trusting the dashboard within weeks.

---

### 3. "On Yard" status

**What the planner sees:** A purple badge that says inventory has arrived at the yard but hasn't been unloaded yet.

**What must actually happen:**

| Requirement | Process Required | Who | Today? |
|---|---|---|---|
| **Mark arrival** | Someone at the destination must mark the load as "on yard" — either via a mobile device, a gate check-in, or a desktop action | Gate guard? Receiving clerk? Dock supervisor? | **No process exists** — nobody records "truck is here but not unloaded" in any system today. |

**The hard question for the business:**  
This is a brand new action that doesn't exist in anyone's workflow. It adds a step. It requires someone to remember to do it or have a prompt. **Is yard status valuable enough to justify adding a step to someone's day?** If yes, whose day? If no, this status should be removed from the screen — showing a status that never gets set is worse than not having it.

---

### 4. "Phantom inventory is fixed" (Plant → 3PL)

**What the planner sees:** When a plant ships to a 3PL, inventory shows as "In-Transit" — not falsely on-hand at the 3PL.

**What must actually happen:**

| Requirement | Process Required | Who | Today? |
|---|---|---|---|
| **Change ERP billing behavior** | The current OMS logic that places inventory on-hand at the 3PL immediately after billing must be changed so inventory goes to an in-transit state instead | ERP development / IT | **Requires ERP modification** — this is a change to how the system has always worked. |
| **Downstream impact analysis** | Any reports, allocations, financial processes, or other systems that rely on inventory appearing on-hand at billing must be identified and updated | Finance, Supply Chain, IT | **Unknown scope** — we don't yet know what breaks when we stop showing phantom inventory. |

**The hard question for the business:**  
Fixing phantom inventory is the right thing to do, but it means inventory will appear **lower** at 3PLs than it does today (because in-transit inventory won't be counted as on-hand). **Are teams prepared for that?** Will someone panic when the 3PL balance drops and call it a bug? This is a perception change as much as a system change. The business needs to understand that "less visible inventory at the 3PL" is the feature working correctly — not an error.

---

### 5. "Partial receipt tracking"

**What the planner sees:** A transfer shows 2 of 3 items received, with the third still pending.

**What must actually happen:**

| Requirement | Process Required | Who | Today? |
|---|---|---|---|
| **Item-level receiving** | Carlisle receiving scans must report at the item/SKU level, not just "load received" | Receiving clerks | **Need to verify** — does Carlisle report item-level receipt transactions, or does it batch them? |
| **Timely receipt transactions** | Receiving data must flow from Carlisle to OMS quickly enough that the dashboard reflects partial progress | Carlisle / IT | **Need to verify** — is there a delay between scan and ERP update? |

**The hard question for the business:**  
Partial receipt visibility is only useful if it's close to real-time. If receiving data batches once an hour, the partial view is always stale. **Is the current Carlisle-to-OMS data flow fast enough, or does it need to be changed?**

---

### 6. "Source type shows confidence level"

**What the planner sees:** Each transfer is tagged as Carlisle (blue), EDI (teal), or Manual (amber) so planners know how trustworthy the data is.

**What this really means:**

The Manual (amber) badge is a warning label. It says: "This data was entered by a person, possibly hours after the event, with whatever information they had." If a significant percentage of transfers come from non-EDI 3PLs, a significant percentage of the dashboard is amber — and planners are still making decisions with uncertain data.

**The hard question for the business:**  
**How many of our 3PLs are non-EDI today? What percentage of total transfers do they represent?** If it's a small number, manual entry is manageable. If it's a large number, the dashboard will be full of amber badges and the value proposition degrades. At what point does it make sense to push non-EDI 3PLs toward EDI — or at least toward a lightweight portal where they enter their own shipments?

---

## The Real Risks

These are not technology risks. These are adoption risks.

| Risk | What Happens |
|---|---|
| **Billing clerks don't enter manual shipments promptly** | Non-EDI 3PL transfers are invisible. The core problem persists for those lanes. Planners lose trust in the dashboard. |
| **Lane table is never built or maintained** | "Expected Today" and "Overdue" don't work. The two most actionable features on the screen are broken. |
| **Nobody marks "On Yard"** | The status never fires. Planners still call the dock to ask "is the truck here?" We've added a feature nobody uses. |
| **ERP billing change is too risky / too political** | Phantom inventory continues. Plant→3PL scenario is still broken. The dashboard shows the truth but the ERP doesn't — and people have to choose which one to believe. |
| **Business reacts to lower 3PL balances as a problem** | The fix is working correctly but gets rolled back because it "looks wrong." Change management wasn't done. |
| **3PLs don't send timely EDI 945s** | EDI-sourced transfers still appear late. We have no leverage to force 3PL behavior change. |

---

## What We're Really Asking the Business

Before this project moves forward, the business needs to answer — honestly — whether they are willing to:

1. **Hold billing clerks accountable** for same-day manual entry of non-EDI 3PL shipments
2. **Assign an owner** for the lane reference table and commit to maintaining it
3. **Add a step** to someone's workflow at the receiving dock for yard status (or accept that "On Yard" won't exist)
4. **Accept the ERP behavior change** where 3PL inventory looks lower because in-transit is no longer counted as on-hand
5. **Communicate the change** so teams understand that different numbers are the fix, not a bug
6. **Live with amber badges** on the dashboard for non-EDI 3PLs until those partners move to EDI or a portal

**If the answer to #1–4 is "we're not ready for that," the prototype is still useful** — but the scope narrows significantly. The dashboard becomes a view of Carlisle-sourced plant-to-plant transfers only, which is the one scenario where the data already exists and no process change is needed. That's a valid v1. But it's not the full vision.

---

## Suggested Conversation Approach

When presenting this to the business:

1. **Show the prototype first** — let them see the vision and get excited
2. **Then walk through this document** — for each feature, ask: "Is this process real today? If not, who will own making it real?"
3. **Don't ask if they want it** — of course they want it. Ask: **"What are you willing to change to get it?"**
4. **Identify the v1 that works without process change** — probably Carlisle plant-to-plant only. Then stack additional scenarios based on which process commitments the business will make.
5. **Use the assumptions document as an interview guide** — get answers to the 30 open questions from the people who actually do the work, not just the people who want the dashboard.

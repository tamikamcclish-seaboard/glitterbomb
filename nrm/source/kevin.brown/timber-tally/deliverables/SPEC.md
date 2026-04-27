# Timber Tally — Resource Allocation Game

> **Status:** Pending Approval (Revision 5)
> **Author:** 🔍 Business Analyst
> **Date:** 2026-04-03
> **Revision:** 5
> **Approved by:** —

---

## Overview

Timber Tally is a single-player multi-day resource allocation puzzle game set in a rustic woodmill. The player purchases trees, breaks them into primal components — trunks, branches, and leaves — and fulfills randomized daily contracts to maximize profit. Each tree yields two trunks, ten branches, and one hundred leaves. Eight contracts arrive each day, but hard constraints prevent the player from fulfilling them all: only two trunks per tree, variable branch costs that consume 1–3 branches per product, a leaf processing cap of two leaf contracts per day, and limited cellar space create genuine trade-offs every turn. Priority customers offer bonus revenue but carry steep penalties if ignored. Any inventory overflow that doesn't fit in the cellar at end of day is "rendered" at a loss of $0.01 per unit — making cellar management critical. An in-game shop lets the player invest cumulative profit in upgrades: cellar expansion, additional tree purchases, and increased leaf processing capacity — forming a core progression loop of earn → invest → handle bigger days → earn more. A processing animation system visually narrates the journey from raw tree to finished product — tree arrivals, component separation, contract fulfillment transformations, and cellar deposits all play as lightweight CSS animations that teach the mechanics on first play and feel satisfying on repeat plays. After each day, the game displays the optimal profit that was achievable, letting the player measure their decision-making. Hard mode adds a count-up speed-run timer for competitive play. Version 1 delivers the full multi-day experience with shop/upgrades, priority customers, processing animations, and both Beginner and Hard modes.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | Innovation & Digital Transformation |
| **Level 2 Capability** | Digital Prototyping (R&D) |
| **Rationale** | Standalone game prototype built for fun and design exploration — no core business data or integration required. Falls under R&D rapid application prototyping. |

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| Puzzle Gamer | Primary player (anyone who opens the game) | Solve the daily allocation puzzle to maximize profit |
| Optimizer | Returning player who replays to beat their score | Find the mathematically optimal allocation for each contract set |
| Speed Runner | Competitive player chasing fast completion times | Complete optimal allocations as quickly as possible in Hard Mode |
| Progression Player | Player motivated by long-term upgrades | Earn and invest profit to unlock upgrades and grow the operation |

---

## User Journeys

### Journey 1 — Play a Multi-Day Game (V1 Core)

**Persona:** Puzzle Gamer
**Trigger:** User opens the game in a browser

1. User lands on the game screen — styled as a rustic woodmill — and sees a welcome panel with the game title, mode selector (Beginner / Hard), and a "Start Day" button
2. User selects a mode and clicks "Start Day"
3. **Tree arrival animation plays:** A tree graphic slides/drops into the Supply area. The tree visually splits into its 3 primal components — 2 trunks separate, 10 branches fan out, leaves scatter — and each component type travels to its respective inventory counter. The counters animate up to their values (2T / 10B / 100L plus any retrieved cellar stock). The full sequence lasts ~2–3 seconds and is skippable with a click. Then the game displays:
   - **Supply panel:** Trees purchased for $10 each (quantity based on current Supply tier) → yields components per tree (2T / 10B / 100L), plus any components retrieved from the Cellar — shown as inventory counters
   - **Cellar panel:** shows current cellar contents and capacity limits (base: 3T / 20B / 200L; increases with upgrades)
   - **Contracts panel:** 8 new randomized contracts plus any contracts carried over from previous days (each carried-over contract shows its accumulated penalty visually), each requesting 1 product with its sale price displayed. Priority contracts are visually highlighted with a gold border and star icon.
   - **Workshop panel:** empty area where the player assigns components to contracts
   - **Leaf processing indicator:** shows leaf contracts fulfilled this day (0 / 2 base cap, upgradeable)
4. In Hard Mode, a count-up timer starts when contracts are revealed
5. User reviews all active contracts and decides which to fulfill — constrained by trunk supply, branch supply (variable cost per product), leaf supply, AND the leaf processing cap
6. User drags (or clicks to assign) a component to a contract. **A fulfillment animation plays:** the component visually lifts from the Supply panel, travels along a processing-line path toward the contract card, and midway through the path the raw component visually transforms into the finished product (e.g., a trunk morphs into a bedframe silhouette, branches become a toy horse, leaves become paper). The finished product arrives at the contract card, which lights up green as "Fulfilled." The animation lasts ~1–1.5 seconds and feels satisfying without slowing gameplay. During the animation:
   - If the contract requires a trunk item → a trunk counter decreases by 1
   - If the contract requires a branch item → the branch counter decreases by the branch cost of that product (1–3 branches)
   - If the contract requires a leaf item → the leaf counter decreases by the leaf cost of that product, and the leaf processing counter increments by 1
7. If the player tries to assign a component they don't have enough of (e.g., fewer branches than the product requires), OR if they try to assign a leaf contract and the leaf processing cap is reached, the action is blocked with a visual indicator
8. Player can undo assignments — **a reverse animation plays:** the finished product travels back along the processing line, de-transforms into the raw component, and returns to the Supply panel (~0.5 seconds, faster than forward). Components return to inventory and leaf processing counter decrements
9. Once satisfied, the player clicks "End Day"
10. **Results screen** shows:
    - Revenue from fulfilled contracts (itemized; priority contracts show their 1.5× bonus)
    - Tree cost ($10.00 per tree purchased)
    - Penalties for unfulfilled contracts: $0.01/day for normal contracts, $0.05/day for priority contracts (itemized with age)
    - **Render penalty:** $0.01 per unit of inventory that overflows cellar capacity (itemized by component type)
    - **Day's net profit** (bold, prominent)
    - **Optimal profit** for this day's contract set and available inventory (what was theoretically achievable)
    - Star rating: ★ if profit > $0, ★★ if profit ≥ $30, ★★★ if profit ≥ $50
    - Cellar deposit summary: unused components stored (up to capacity), overflow rendered with per-unit penalty
    - Unfulfilled contracts carrying over to next day (with accumulated penalty indicator; priority contracts flagged)
    - In Hard Mode: completion time displayed
    - **Cumulative profit** across all days in the current game (this is also the player's spendable balance for the shop)
11. User can click **"Shop"** to visit the upgrade shop (see Journey 4), **"New Day"** to advance to the next day (cellar contents, carried-over contracts, cumulative profit, upgrade state, and best-day tracking all persist), or **"New Game"** to reset everything and start fresh

### Journey 2 — Replay for Optimization

**Persona:** Optimizer
**Trigger:** User finishes a day and sees their score vs. the displayed optimal profit

1. User compares their net profit against the optimal profit shown on the results screen
2. User clicks "New Day" to continue the multi-day run, refining strategy across days
3. User leverages the cellar strategically — storing trunks on low-trunk-contract days to use when trunk demand spikes, and banking unused branches for branch-heavy days
4. User manages the leaf processing cap — choosing the two most valuable leaf contracts each day
5. User evaluates branch allocation — on branch-heavy days, choosing the most profitable subset of branch contracts that fits within available branch supply, considering both total price and price per branch
6. User prioritizes priority contracts to avoid steep $0.05/day penalties
7. User manages carried-over contracts to minimize accumulating penalties
8. The game tracks "Best Day Profit" across the session
9. User can click "New Game" at any time to start a completely fresh run

### Journey 3 — Hard Mode Speed Run (V1)

**Persona:** Speed Runner
**Trigger:** User selects "Hard Mode" from mode selector

1. User selects Hard Mode before starting a day
2. A count-up timer begins (0:00.0) the moment contracts are revealed
3. Allocation mechanics are identical to Journey 1 — no time limit, but the clock is always visible
4. Player optimizes quickly and clicks "End Day" to stop the timer
5. Results screen displays completion time alongside profit and optimal profit
6. Speed-run leaderboard (session-based) tracks fastest completion times with profit achieved and star rating

### Journey 4 — Shop & Upgrades (V1)

**Persona:** Progression Player
**Trigger:** User clicks "Shop" from the results screen (available after any completed day)

1. User enters the Shop screen, which displays:
   - **Spendable balance:** current cumulative profit (same pool — spending reduces cumulative profit)
   - **Cellar Expansion:** current tier, next tier's capacity and price
   - **Supply Increase:** current tier, next tier's trees/day and price
   - **Leaf Processing Upgrade:** current tier, next tier's leaf cap and price
2. Each upgrade shows: current level, next level effect, price, and whether the player can afford it
3. Upgrades the player cannot afford are visible but grayed out
4. User clicks an affordable upgrade to purchase it:
   - Cumulative profit decreases by the upgrade price
   - The upgrade tier advances immediately
   - A confirmation animation plays (brief, <300ms)
5. User can purchase multiple upgrades in one shop visit
6. User clicks "Back" to return to the results/game screen, then "New Day" to continue
7. Upgrade effects apply starting on the very next day

---

## Visual Theme

The game uses a **rustic woodmill** aesthetic:

- Warm wood-grain textures and earthy color palette (browns, tans, forest greens, cream)
- Woodmill-inspired UI elements: rough-hewn panels, plank-style borders, saw-blade dividers
- Hand-painted or vintage-sign typography for headings
- Product icons with a crafted, artisanal feel
- Cellar depicted as a wood-plank storage area beneath the workshop
- Priority contracts highlighted with gold border, star icon, and "PRIORITY" label in warm gold
- Shop screen styled as a rustic general store / workshop upgrade bench
- Subtle sawdust or wood-shaving accents (lightweight CSS only — no heavy assets)
- Processing-line visual (curved path or conveyor-belt motif) connecting Supply and Contracts panels, used as the animation travel path for fulfillment and undo animations

---

## Game Mechanics

### Primal Components

Every tree harvested yields exactly three types of primal components:

| Component | Quantity per Tree | Description |
|-----------|-------------------|-------------|
| **Trunk** | 2 | The main stems — produce large, high-value furniture items |
| **Branches** | 10 | Secondary limbs — produce medium-value small wooden goods (1–3 branches per product) |
| **Leaves** | 100 | Foliage byproduct — can only be converted into paper products |

The component ratios are fixed. One tree always produces 2:10:100. Components cannot be converted between types (you cannot turn branches into trunk, or leaves into branches).

### Product Catalog

#### Trunk Products (1 Trunk → 1 Item)

| Product | Component Cost | Sale Price |
|---------|---------------|------------|
| Bedframe | 1 Trunk | $32.00 |
| Dining Table | 1 Trunk | $28.00 |
| Bookshelf | 1 Trunk | $25.00 |
| Rocking Chair | 1 Trunk | $22.00 |
| Garden Bench | 1 Trunk | $18.00 |

> With **two** trunks per tree, the player can fulfill up to 2 trunk contracts per day from the fresh harvest alone. The cellar can stockpile additional trunks (base: 3, upgradeable), enabling more trunk fulfillments on high-demand days.

#### Branch Products (Variable Branches → 1 Item)

| Product | Component Cost | Sale Price | Price per Branch |
|---------|---------------|------------|------------------|
| Wooden Train | 3 Branches | $3.50 | $1.17 |
| Toy Horse | 3 Branches | $3.00 | $1.00 |
| Cutting Board | 2 Branches | $2.75 | $1.38 |
| Picture Frame | 2 Branches | $2.50 | $1.25 |
| Rolling Pin | 1 Branch | $2.25 | $2.25 |
| Wooden Spoon Set | 1 Branch | $2.00 | $2.00 |
| Coat Hook | 1 Branch | $1.50 | $1.50 |

> Branches are a **constrained resource**. With only **10 branches per tree** and products costing **1–3 branches each**, the player can typically fulfill 4–6 branch contracts from a single tree’s harvest depending on the product mix. High-cost branch products (Wooden Train, Toy Horse at 3B each) consume branches rapidly, while low-cost products (Rolling Pin, Wooden Spoon Set, Coat Hook at 1B each) are branch-efficient. The **Price per Branch** column reveals that cheap-per-unit products often have the best branch efficiency — creating a tension between high sticker price and branch economy. The cellar (base: 20 branch capacity, upgradeable) lets surplus accumulate for future use, but on branch-heavy days (5+ branch contracts), the player must choose which products to craft and which to defer.

#### Leaf Products (Variable Leaves → 1 Item)

| Product | Leaf Cost | Sale Price | Price per Leaf |
|---------|-----------|------------|----------------|
| Wrapping Paper Roll | 25 leaves | $3.00 | $0.120 |
| Sketch Pad | 20 leaves | $2.50 | $0.125 |
| Origami Kit | 15 leaves | $2.00 | $0.133 |
| Notebook | 10 leaves | $1.50 | $0.150 |
| Paper Bag Bundle | 8 leaves | $1.00 | $0.125 |
| Greeting Card Set | 5 leaves | $0.75 | $0.150 |

> 100 leaves per tree can produce multiple paper products, BUT the **leaf processing cap** (base: 2 per day) limits how many leaf contracts can be fulfilled regardless of leaf supply. This makes choosing the right 2 leaf contracts a core daily decision.

### Leaf Processing Cap

Leaf processing is the most time-consuming operation in the woodmill. The player can fulfill a **maximum of 2 leaf contracts per day** at base level (upgradeable via the Shop).

#### Rules

- The cap counts **fulfilled leaf contracts**, not leaf units consumed
- Once 2 leaf contracts are fulfilled in a day, no more leaf contracts can be assigned — the UI blocks further leaf assignments
- Unfulfilled leaf contracts (beyond the cap) carry over to the next day like any other unfulfilled contract, accruing the standard $0.01/day penalty (or $0.05/day if priority)
- The cap resets at the start of each new day
- The Leaf Processing Upgrade in the Shop increases this cap (2 → 3 → 4)

#### Strategic Implications

- Even with 300+ leaves in inventory (tree + cellar), the player can only process 2 leaf products per day at base tier
- With 8 contracts per day and ~33% being leaf contracts (≈2.7 expected), the player regularly faces more leaf contracts than they can fulfill
- The player must evaluate: which 2 leaf contracts yield the highest value? Is a priority leaf contract worth one of the 2 slots even if cheaper?
- Leaf contracts that can't be fulfilled pile up as carry-overs, creating penalty pressure that motivates purchasing the Leaf Processing Upgrade

### Priority Customers

Some contracts each day are tagged as **Priority** — representing high-value repeat customers who expect preferential treatment.

#### Generation Rules

- Each of the 8 daily contracts has a **20% chance** of being flagged as Priority
- A **minimum of 1** Priority contract is guaranteed per day (if the random pass produces zero, one contract is randomly promoted)
- A **maximum of 2** Priority contracts can appear per day (if the random pass produces 3+, excess are demoted back to normal)
- Priority status is assigned **after** product selection — any product type (trunk, branch, leaf) can be Priority
- Carried-over Priority contracts retain their Priority status

#### Benefits — Fulfilling a Priority Contract

- The contract pays **1.5× the listed sale price** (50% bonus)
- Example: A Priority Bedframe pays $32.00 × 1.5 = **$48.00** instead of $32.00
- Example: A Priority Notebook pays $1.50 × 1.5 = **$2.25** instead of $1.50

#### Penalties — Not Fulfilling a Priority Contract

- Unfulfilled Priority contracts incur **$0.05 per day** penalty (5× the normal $0.01/day)
- This penalty compounds daily, just like normal carry-over penalties
- A Priority contract unfulfilled for 3 days has accrued $0.15 in total penalties ($0.05 × 3)

#### Strategic Implications

- Priority contracts create a strong pull: the 1.5× bonus AND the 5× penalty make them almost mandatory to fulfill
- The tension arises when a Priority contract competes for a scarce slot:
  - A Priority leaf contract competes for one of only 2 leaf processing slots
  - A Priority trunk contract competes for one of only 2 trunk slots (from a fresh tree)
  - A Priority branch contract (e.g., Toy Horse at 3B) competes for limited branch supply on branch-heavy days
- The player must weigh: "Do I fulfill this low-value Priority contract to avoid the $0.05/day penalty, or do I fulfill a higher-value normal contract and eat the priority penalty?"
- Example dilemma: Priority Greeting Card Set ($0.75 × 1.5 = $1.13, leaf) vs. normal Wrapping Paper Roll ($3.00, leaf) — with only 2 leaf slots. Fulfilling both is impossible. The Priority card saves $0.05/day in penalty but forfeits $1.87 in revenue compared to the Wrapping Paper.

#### Display

Priority contracts are visually distinct:
- Gold border around the contract card
- Star icon (⭐) next to the product name
- "PRIORITY" label in warm gold
- The 1.5× bonus price shown alongside the base price (e.g., "~~$32.00~~ → $48.00")
- If carried over: penalty badge shows the elevated $0.05/day rate

### Cellar System

The Cellar stores unused components between days. At the end of each day, all unassigned components are deposited into the cellar up to its capacity. **Any overflow is rendered — the player loses $0.01 per unit rendered.**

#### Base Cellar Capacity (upgradeable via Shop)

| Resource | Base Capacity | Tier 1 | Tier 2 | Tier 3 |
|----------|---------------|--------|--------|--------|
| **Trunks** | 3 | 5 | 8 | 12 |
| **Branches** | 20 | 35 | 50 | 75 |
| **Leaves** | 200 | 350 | 500 | 750 |

#### Cellar Flow

1. **Day start:** Cellar contents are withdrawn and combined with the day's fresh tree yield (per tree: 2T / 10B / 100L, multiplied by number of trees purchased) to form the available inventory for the day
2. **During day:** Player assigns from the combined inventory pool (no distinction between fresh and cellared components)
3. **Day end:** All remaining unassigned components are deposited back into the cellar, up to capacity per resource type. **Any amount exceeding capacity is rendered** — the player loses $0.01 per unit rendered, itemized on the results screen
4. **New Game:** Cellar is emptied completely

#### Render Penalty (Waste Mechanic)

Overflow inventory that does not fit in the cellar at end of day is **rendered** — disposed of at a cost to the player.

| Overflow Type | Penalty per Unit | Example |
|---------------|-----------------|---------|
| Trunk | $0.01 | 2 trunks overflow → −$0.02 |
| Branch | $0.01 | 5 branches overflow → −$0.05 |
| Leaf | $0.01 | 30 leaves overflow → −$0.30 |

- Render penalties are calculated **after** cellar deposit — only the excess is penalized
- Render penalties are deducted from the day's profit and shown as a line item on the results screen
- **Leaves are the highest-risk overflow** — 100 leaves per tree, and the cellar base holds only 200. With 2 trees (Supply Tier 1), the player generates 200 leaves per day — any existing cellar stock guarantees leaf overflow unless leaves are consumed or cellar is upgraded
- This mechanic makes cellar upgrades a strategic priority — the player must weigh: "Spend profit on cellar expansion now to avoid daily render losses, or save for a bigger upgrade?"

#### Strategic Implications

- On days with few or no trunk contracts, unused trunks go to the cellar (base max 3). A future day with 3+ trunk contracts can draw on the stockpile.
- With variable branch costs (1–3 per product), branches are consumed faster than in a flat-cost model. On branch-light days, surplus branches go to the cellar — but on branch-heavy days, even cellared branches may not be enough. Stockpiling branches matters.
- Leaf-heavy inventory is dangerous without cellar upgrades — carry-over leaves plus new tree leaves can easily overflow
- Buying additional trees (Supply upgrade) dramatically increases render risk if the cellar isn't expanded to match
- The progression loop is: **earn profit → expand cellar (reduce render losses) → buy more trees (increase revenue) → expand cellar again → process more leaves → earn even more**
- Maximum possible inventory on a single day (full Tier 3 cellar + 3 trees): 18T / 105B / 1050L

### Contract System

#### Generation Rules

- **New contracts per day:** 8 (see Contract Count Recommendation below)
- **Each contract:** requests exactly 1 unit of a specific product
- **Product selection:** fully random — each of the 8 contract slots independently selects one product uniformly at random from all 18 products in the catalog (5 trunk + 7 branch + 6 leaf). No weighting, no guarantees.
- Duplicate products within the same day are allowed (e.g., 2 Bedframe contracts can appear)
- **No floor guarantee:** it is possible (≈7.4% chance) for a day to have zero trunk contracts
- **Priority tagging:** after product selection, 1–2 contracts are randomly flagged as Priority (see Priority Customers section)

#### Contract Count Recommendation — Why 8

The original design used 5 contracts per day. With only 2 trunks and 10 branches per tree, the player could regularly fulfill all 5 contracts — eliminating meaningful choice. The new leaf processing cap (2/day), variable branch costs, and priority system add constraints, but 5 contracts still doesn’t create enough tension. Here is the analysis:

**Fulfillment ceiling per day (base tier, fresh tree only):**
- Trunk contracts: max 2 (limited by trunk supply)
- Leaf contracts: max 2 (limited by leaf processing cap)
- Branch contracts: limited by branch supply (10B per tree; variable cost 1–3B per product means ~4–6 branch contracts fulfillable depending on product mix)
- **Hard ceiling with 8 contracts:** at most ~6–7 fulfillable on a typical day

**Probability analysis with 8 contracts (uniform random, 18 products):**

| Trunk Contracts in 8 | Probability | Implication |
|-----------------------|-------------|-------------|
| 0 | ~7.4% | Both trunks → cellar; low-revenue day |
| 1 | ~22.8% | 1 trunk used, 1 → cellar |
| 2 | ~30.7% | Both trunks used — ideal trunk utilization |
| 3+ | ~39.1% | Trunk overflow; must choose best 2, rest carry over |

| Leaf Contracts in 8 | Probability | Implication |
|----------------------|-------------|-------------|
| 0–1 | ~19.5% | Leaf cap not binding — easy leaf day |
| 2 | ~27.3% | Exactly at cap — can fulfill all leaf contracts |
| 3+ | ~53.2% | **More leaf contracts than cap allows — player must choose** |

**Combined constraint frequency:**
- On **~75% of days**, the trunk supply, branch supply, or the leaf processing cap (or a combination) is binding — forcing the player to choose which contracts to fulfill
- On a typical day, the player can fulfill **6–7 of 8** contracts, meaning 1–2 always carry over
- This creates the intended experience: the player must **prioritize** rather than fulfill everything

**Why not 7 or 9?**
- **7 contracts:** The leaf cap only binds ~40% of the time — still too manageable. Many days the player can clear everything.
- **9–10 contracts:** Too many carry-overs accumulate, creating a penalty spiral that feels punishing rather than puzzling. The player drowns in backlog.
- **8 contracts** is the sweet spot: on most days, 1–2 contracts must be skipped, and the player must weigh which ones based on value, priority status, and component availability.

#### Carried-Over Contracts

- Unfulfilled contracts at end of day are **not discarded** — they carry over to the next day as additional active contracts
- Each carried-over contract shows its **age** (number of days unfulfilled) and **accumulated penalty** as a visual badge:
  - Normal contracts: $0.01 × age
  - Priority contracts: $0.05 × age
- On the next day, the carried-over contracts appear alongside the 8 new contracts in the contracts panel
- The player can fulfill carried-over contracts using the day's available inventory (including cellar components)
- If a carried-over contract is fulfilled, no further penalty accrues for it. Prior penalties (from earlier days) have already been charged.
- If a carried-over contract is **still** unfulfilled at end of day, another penalty increment is charged ($0.01 for normal, $0.05 for priority) and the contract carries forward again with incremented age
- **New Game** clears all carried-over contracts

#### Fulfillment Rules

- A contract is fulfilled by assigning the required component(s) to it
- Fulfilled contracts pay the listed sale price (or 1.5× for Priority contracts)
- The player may choose **not** to fulfill a contract (voluntary skip) — it will carry over with penalty
- The player can fulfill contracts in any order — there is no priority between new and carried-over contracts (player decides)
- Leaf contracts are additionally constrained by the leaf processing cap: once the cap is reached, no more leaf contracts can be fulfilled that day regardless of leaf supply

#### Contract Display

Each contract card shows:
- Product name and icon
- Component type required (Trunk / Branch / Leaf)
- Component quantity required (always 1 for trunk; 1–3 for branch; variable for leaf)
- Sale price offered (for Priority: base price crossed out, 1.5× price shown)
- Status indicator (Pending / Fulfilled / Blocked by Cap / Unfulfillable)
- Priority badge (⭐ with gold border) if applicable
- For carried-over contracts: age badge ("Day 2", "Day 3", etc.) and accumulated penalty amount shown visually, with elevated rate noted for Priority contracts

### Shop & Upgrades (V1)

The Shop provides the core progression loop: **earn profit → invest in upgrades → handle bigger days → earn more.** The player spends cumulative profit on permanent upgrades that expand their operational capacity.

#### Shop Access

- The Shop is accessible from the results screen after completing any day (via "Shop" button)
- The Shop can be skipped — the player can go directly to "New Day"
- The Shop displays the player's current cumulative profit as their **spendable balance**
- Purchasing an upgrade deducts the price from cumulative profit
- Upgrades take effect on the very next day

#### Upgrade: Cellar Expansion

Increases the storage capacity of the cellar, reducing render penalties from overflow.

| Tier | Trunk Cap | Branch Cap | Leaf Cap | Upgrade Price | Cumulative Investment |
|------|-----------|------------|----------|---------------|-----------------------|
| **Base** | 3 | 20 | 200 | Free | $0 |
| **Tier 1** | 5 | 35 | 350 | $75 | $75 |
| **Tier 2** | 8 | 50 | 500 | $200 | $275 |
| **Tier 3** | 12 | 75 | 750 | $500 | $775 |

**Rationale:** Tier 1 ($75) is affordable after 2 good days — a quick relief from early render pressure. Tier 3 ($500) requires serious saving, providing a long-term goal. The jump from 200 → 350 → 500 → 750 leaves is significant because leaf overflow is the most common and costly render penalty.

#### Upgrade: Supply Increase (Additional Trees)

Unlocks the ability to purchase additional trees per day. Each tree costs $10/day.

| Tier | Trees/Day | Daily Tree Cost | Yield per Day | Unlock Price | Cumulative Investment |
|------|-----------|-----------------|---------------|-------------|-----------------------|
| **Base** | 1 | $10 | 2T / 10B / 100L | Free | $0 |
| **Tier 1** | 2 | $20 | 4T / 20B / 200L | $100 | $100 |
| **Tier 2** | 3 | $30 | 6T / 30B / 300L | $300 | $400 |

**Rationale:** More trees = more components = more revenue potential, but also more daily cost ($10 per tree) and much higher render risk. A player who buys Supply Tier 1 without first upgrading the cellar will suffer massive leaf render penalties (200 new leaves + cellar stock vs. 200 cellar capacity = guaranteed overflow). This forces the player to plan their upgrade path carefully.

#### Upgrade: Leaf Processing

Increases the maximum number of leaf contracts that can be fulfilled per day.

| Tier | Leaf Contracts/Day | Upgrade Price | Cumulative Investment |
|------|--------------------|---------------|-----------------------|
| **Base** | 2 | Free | $0 |
| **Tier 1** | 3 | $125 | $125 |
| **Tier 2** | 4 | $300 | $425 |

**Rationale:** The leaf cap is the tightest constraint on daily revenue. Increasing it from 2 → 3 opens up ~$1.50–$3.00 additional revenue per day (one more leaf contract fulfilled). Tier 2 (4/day) makes leaf contracts almost never bottlenecked and is priced as a late-game investment.

#### Upgrade Pricing Balance

| Phase | Days ~Needed | Affordable Upgrades | Effect |
|-------|-------------|---------------------|--------|
| **Early** (Days 1–3) | 2–3 days saving | Cellar Tier 1 ($75) | Reduce render penalties, buffer more stock |
| **Mid** (Days 4–8) | 3–4 days saving | Supply Tier 1 ($100), Leaf Processing Tier 1 ($125) | More components + process 3 leaf contracts/day |
| **Late** (Days 8–15) | 4–6 days saving | Cellar Tier 2 ($200), Supply Tier 2 ($300), Leaf Tier 2 ($300) | Large-scale operation |
| **Endgame** (Days 15+) | 8+ days saving | Cellar Tier 3 ($500) | Maximum cellar, minimal render waste |

**Total investment to fully upgrade:** $75 + $200 + $500 + $100 + $300 + $125 + $300 = **$1,600**. At an average of ~$40–50 net profit per day (early game), full upgrades require ~30+ days of play — an extended progression arc.

#### Shop Display

The Shop screen shows:
- **Spendable balance** (cumulative profit) prominently at the top
- Three upgrade categories in a grid or list layout
- Each category shows: current tier (highlighted), next tier (with effect description and price), and locked tiers (grayed out with price visible)
- A "Buy" button on each affordable upgrade
- A "Back" button to return to the game

### Processing Animation

The processing animation system visually narrates the journey from raw tree to finished product, reinforcing the game's core mechanics through motion. All animations use CSS transitions and animations — no canvas, no heavy libraries, no external image assets. Component and product graphics use emoji, simple CSS shapes, or inline SVG icons.

#### Tree Arrival Animation (Start of Each Day)

Plays automatically when a new day begins, after the player clicks "Start Day" or "New Day."

1. A tree graphic slides or drops into the Supply area from above or off-screen
2. The tree visually **splits into its 3 primal components**: 2 trunks separate from the center, 10 branches fan out to the sides, and leaves scatter downward
3. Each component type **travels to its respective inventory counter**: trunks stack, branches bundle, leaves pile
4. Inventory counters **animate upward** from 0 (or from the cellar carry-over value) to their final values (tree yield + cellar stock)
5. If multiple trees are purchased (Supply Tier 1+), the animation repeats for each tree in quick succession or plays in parallel with staggered timing
6. **Duration:** ~2–3 seconds total for the complete sequence
7. **Skippable:** clicking anywhere during the animation immediately completes it — all counters jump to their final values and the game board becomes interactive

#### Contract Fulfillment Animation (Assigning a Component)

Plays each time the player successfully assigns a component to a contract.

1. The assigned component (trunk/branch/leaf) **visually lifts** from the Supply panel
2. It **travels along a processing-line path** — a curved path or conveyor-belt visual connecting the Supply panel to the Contracts panel
3. **Midway through the path**, the raw component visually **transforms** into the finished product:
   - Trunk → furniture silhouette (e.g., bedframe, table, bookshelf shape)
   - Branches → small wooden goods silhouette (e.g., toy horse, cutting board, rolling pin shape)
   - Leaves → paper product silhouette (e.g., notebook, wrapping paper roll shape)
4. The finished product **arrives at the contract card**, which lights up green as "Fulfilled"
5. Inventory counters decrement in sync with the animation start (so the player sees immediate feedback)
6. **Duration:** ~1–1.5 seconds — satisfying but not slow enough to frustrate repeat players
7. Multiple rapid assignments queue animations — they can overlap slightly rather than blocking interaction

#### Undo Animation (Reversing an Assignment)

Plays when the player undoes a previously fulfilled contract.

1. The finished product **reverses back** along the processing-line path (same path, reversed direction)
2. **Midway through the reverse path**, the finished product **de-transforms** back into the raw component (reverse of the forward transformation)
3. The raw component **returns to the Supply panel** and the inventory counter increments
4. The contract card reverts to its "Pending" visual state
5. **Duration:** ~0.5 seconds — noticeably faster than the forward animation, conveying a quick "undo" feel

#### End-of-Day Cellar Animation (On "End Day")

Plays when the player clicks "End Day," before the results screen appears.

1. All unused components remaining in the Supply panel **visually slide downward** into the Cellar panel (storage area below the workshop)
2. Components slide into their respective capacity slots: trunks stack into trunk storage, branches into branch storage, leaves into leaf storage
3. If **overflow occurs** (components exceed cellar capacity for that type):
   - Components that fit slide into the cellar normally
   - Excess components **visually fall off the cellar shelf** and crumble or dissolve with a small puff/dust effect
   - The render penalty counter **increments visibly** for each rendered component type (e.g., "−$0.25 rendered")
4. **Duration:** ~1–2 seconds for the full deposit + render sequence
5. After the animation completes, the results screen appears

#### Animation Speed Settings

The game provides an **Animation Speed** setting accessible from the game screen (gear icon or settings panel):

| Setting | Behavior |
|---------|----------|
| **Normal** | All animations play at their specified durations (default) |
| **Fast** | All animation durations are halved (~50% speed) |
| **Off** | All animations are skipped entirely — state updates are instant |

- The setting persists within the browser session (sessionStorage)
- In **Hard Mode**, the default animation speed is **Fast** (since speed-runners want minimal delay), but the player can change it
- The setting applies to all four animation types (tree arrival, fulfillment, undo, cellar deposit)

#### Accessibility — Reduced Motion

All animations respect the `prefers-reduced-motion` media query:

- If `prefers-reduced-motion: reduce` is active in the user's OS/browser settings, **all animations are replaced with instant transitions** — equivalent to the "Off" animation speed setting
- This applies regardless of the in-game Animation Speed setting (OS preference takes priority)
- No flashing, rapid strobing, or parallax effects are used in any animation

### Economy Model

#### Cost Structure

| Item | Cost |
|------|------|
| Harvest trees | $10.00 per tree per day (1 tree base; 2 at Supply Tier 1; 3 at Supply Tier 2) |
| Unfulfilled contract penalty (normal) | $0.01 per contract per day unfulfilled |
| Unfulfilled contract penalty (priority) | $0.05 per contract per day unfulfilled |
| Render penalty (inventory overflow) | $0.01 per unit of any component exceeding cellar capacity |

#### Revenue Ranges per Day (base tier: 1 tree, 8 contracts, 2 leaf cap, empty cellar)

| Scenario | Revenue | Cost | Penalties | Profit | Notes |
|----------|---------|------|-----------|--------|-------|
| **Best case** | ~$99 | $10.00 | ~$0.02 | ~$89 | 2 Priority Bedframes ($96) + branches + 2 top leaf, skip 2 low contracts |
| **Good day** | ~$75 | $10.00 | ~$0.03 | ~$65 | 2 trunk (1 priority) + 2 branches + 2 leaf, skip 2 contracts |
| **Average day** | ~$53 | $10.00 | ~$0.05 | ~$43 | Mixed trunk/branch/leaf, 6 of 8 fulfilled; variable branch costs occasionally limit fulfillment |
| **Branch-heavy day** | ~$37 | $10.00 | ~$0.02 | ~$27 | 5+ branch contracts with high branch costs (3B each); 1–2 branch contracts unfulfillable from 10B supply |
| **Leaf-heavy day** | ~$40 | $10.00 | ~$0.06 | ~$30 | 4+ leaf contracts but only 2 cap; trunk revenue limited |
| **No-trunk day** | ~$15 | $10.00 | ~$0.04 | ~$5 | 0 trunk contracts; all branches + 2 leaf only |
| **Worst case** | ~$8 | $10.00 | ~$0.08 | −$2 | All-leaf contracts (cap: 2), no trunks, penalties from carry-overs |

> With 8 contracts but only 2 trunk slots, 10 branches (consumed at 1–3 per product), and 2 leaf slots, the player typically fulfills 6–7 contracts per day. The 1–2 unfulfilled contracts carry over, creating accumulating penalty pressure. Priority contracts (1.5× pay) create revenue spikes on good days but demand attention even on constrained days. Variable branch costs add a third resource constraint — on branch-heavy days, the player must evaluate both total price and price-per-branch to maximize revenue from limited branch supply.

#### Contract Probability Analysis (Uniform Random, 18 Products, 8 Contracts)

| Trunk Contracts in 8 | Probability | Implication |
|-----------------------|-------------|-------------|
| 0 | ~7.4% | Both trunks → cellar; low-revenue day |
| 1 | ~22.8% | 1 trunk used, 1 → cellar |
| 2 | ~30.7% | Both trunks used — ideal trunk utilization |
| 3+ | ~39.1% | Trunk overflow; best 2 fulfilled, rest carry over |

| Leaf Contracts in 8 | Probability | Implication |
|----------------------|-------------|-------------|
| 0–1 | ~19.5% | Leaf cap not binding |
| 2 | ~27.3% | Exactly at cap — all leaf contracts fulfillable |
| 3+ | ~53.2% | Leaf overflow — must choose which 2 to process |

On **~75% of days**, at least one of the three resource constraints (trunk supply, leaf processing cap, or branch supply) is binding — making every day a genuine allocation puzzle.

#### Branch Constraint Probability Analysis (10 Branches per Tree, Variable Cost)

Each branch contract draws a product uniformly from 7 branch items: 2 cost 3B (Wooden Train, Toy Horse), 2 cost 2B (Cutting Board, Picture Frame), 3 cost 1B (Rolling Pin, Wooden Spoon Set, Coat Hook). **Average branch cost per contract: 13/7 ≈ 1.86 branches.**

| Branch Contracts in 8 | Probability | Avg Branch Cost | Branch Supply Impact |
|------------------------|-------------|-----------------|----------------------|
| 0–2 | ~34% | 0–3.7 | Branch surplus — excess to cellar |
| 3 | ~28% | ~5.6 | Comfortable — branches used but not scarce |
| 4 | ~22% | ~7.4 | Getting tight — binds ~6% of the time on heavy draws |
| 5+ | ~16% | ~9.3+ | Branch supply frequently binding — must prioritize which products to craft |

**When does the branch constraint bite?**

With 10 branches per tree (fresh tree, no cellar), the constraint binds when total branch cost exceeds 10. This depends on which specific products are drawn:

- **3 branch contracts (28% of days):** Maximum cost = 9 (three 3B products). Always fits in 10B. Branch is never the bottleneck.
- **4 branch contracts (22% of days):** Average cost ~7.4. Binds only when 3+ contracts draw 3-branch products — roughly 6% of these days.
- **5 branch contracts (11% of days):** Average cost ~9.3, very close to the 10B limit. Binds ~35% of these days.
- **6+ branch contracts (4% of days):** Average cost ~11+. Almost always binding.

**Overall probability that branches bind (fresh tree):** ~9% of days. However, in multi-day play where cellar branch stock fluctuates, the effective binding frequency rises to ~15–20% as branches are consumed faster under variable costs and stockpiles build more slowly.

**Branch allocation creates a unique optimization puzzle:** When branches are scarce, the player must choose between high sticker-price products (Wooden Train at $3.50 for 3B = $1.17/B) and high efficiency products (Rolling Pin at $2.25 for 1B = $2.25/B). The optimal set depends on available supply and remaining contracts — a knapsack-style decision distinct from the simpler “pick the most expensive” logic of trunk and leaf contracts.

#### Worked Example — Day 1: First Day, All New Mechanics

*Starting state: empty cellar, base tier everything (1 tree, 2 leaf cap, 3T/20B/200L cellar)*
*Available inventory: 2T / 10B / 100L*

| # | Product | Type | Cost | Base Price | Priority? | Effective Price |
|---|---------|------|------|------------|-----------|-----------------|
| 1 | Bedframe | Trunk | 1T | $32.00 | ⭐ Yes | $48.00 |
| 2 | Dining Table | Trunk | 1T | $28.00 | No | $28.00 |
| 3 | Rocking Chair | Trunk | 1T | $22.00 | No | $22.00 |
| 4 | Wooden Train | Branch | 3B | $3.50 | No | $3.50 |
| 5 | Cutting Board | Branch | 2B | $2.75 | No | $2.75 |
| 6 | Wrapping Paper Roll | Leaf | 25L | $3.00 | No | $3.00 |
| 7 | Notebook | Leaf | 10L | $1.50 | No | $1.50 |
| 8 | Origami Kit | Leaf | 15L | $2.00 | ⭐ Yes | $3.00 |

**Constraints binding:**
- **Trunk:** 3 contracts, 2 trunks → must skip 1
- **Branch:** 2 contracts needing 3B + 2B = 5B, 10B available → no constraint
- **Leaf:** 3 contracts, 2 leaf cap → must skip 1

**Optimal allocation:**
- ✅ Bedframe ⭐: $48.00 (trunk 1/2 — priority, highest value)
- ✅ Dining Table: $28.00 (trunk 2/2 — next highest)
- ❌ Rocking Chair: **skipped** — no trunks remaining → carries over ($0.01/day penalty)
- ✅ Wooden Train: $3.50 (3B used → 7B remaining)
- ✅ Cutting Board: $2.75 (2B used → 5B remaining)
- ✅ Wrapping Paper Roll: $3.00 (leaf 1/2 — highest leaf value)
- ❌ Notebook: **skipped** — leaf cap reached, lowest value → carries over ($0.01/day penalty)
- ✅ Origami Kit ⭐: $3.00 (leaf 2/2 — priority, must fulfill to avoid $0.05/day penalty)

**Results:**
- Revenue: $48.00 + $28.00 + $3.50 + $2.75 + $3.00 + $3.00 = **$88.25**
- Tree cost: −$10.00
- Unfulfilled penalties: Rocking Chair $0.01 + Notebook $0.01 = −$0.02
- End-of-day inventory: 0T / 5B / 60L → all fits in cellar (3T/20B/200L) → **render penalty: $0.00**
- **Day 1 net profit: $78.23** ★★★
- Cellar deposit: 0T / 5B / 60L
- 2 contracts carry over (Rocking Chair, Notebook)
- Cumulative profit: $78.23

> **R4 note — variable branch costs in action:** The two branch contracts consumed 5 of 10 branches (Wooden Train 3B + Cutting Board 2B), compared to just 2 branches under the old flat-cost model. Only 5 branches go to the cellar instead of 8 — branches stockpile more slowly under variable costs.

#### Worked Example — Day 2: Branch-Heavy Day with Hard Choices

*Cellar from Day 1: 0T / 5B / 60L*
*Carry-overs: Rocking Chair (1 day, $0.01 accrued), Notebook (1 day, $0.01 accrued)*
*Available inventory: 2T / 15B / 160L*
*Active contracts: 2 carry-over + 8 new = 10 total*
*Leaf cap: 2*

| # | Product | Type | Cost | Base Price | Priority? | Eff. Price |
|---|---------|------|------|-----------|-----------|------------|
| CO-1 | Rocking Chair | Trunk | 1T | $22.00 | No | $22.00 |
| CO-2 | Notebook | Leaf | 10L | $1.50 | No | $1.50 |
| 1 | Bookshelf | Trunk | 1T | $25.00 | No | $25.00 |
| 2 | Wooden Train | Branch | 3B | $3.50 | ⭐ Yes | $5.25 |
| 3 | Toy Horse | Branch | 3B | $3.00 | No | $3.00 |
| 4 | Wooden Train | Branch | 3B | $3.50 | No | $3.50 |
| 5 | Cutting Board | Branch | 2B | $2.75 | No | $2.75 |
| 6 | Toy Horse | Branch | 3B | $3.00 | No | $3.00 |
| 7 | Picture Frame | Branch | 2B | $2.50 | No | $2.50 |
| 8 | Wrapping Paper Roll | Leaf | 25L | $3.00 | No | $3.00 |

**Constraints binding:**
- **Trunk:** 2 contracts (CO-1 Rocking Chair + #1 Bookshelf), 2 trunks → can fulfill both ✅
- **Branch:** 6 contracts needing 3B + 3B + 3B + 2B + 3B + 2B = **16B**, available: 15B → **must skip at least 1B worth!**
- **Leaf:** 2 contracts (CO-2 Notebook + #8 Wrapping Paper), leaf cap 2 → exactly at cap ✅

**Branch decision (the core puzzle):**
6 branch contracts ranked by effective price:

| Contract | Eff. Price | Branch Cost | Price per Branch |
|----------|-----------|-------------|------------------|
| Wooden Train ⭐ | $5.25 | 3B | $1.75/B |
| Wooden Train | $3.50 | 3B | $1.17/B |
| Toy Horse #3 | $3.00 | 3B | $1.00/B |
| Toy Horse #6 | $3.00 | 3B | $1.00/B |
| Cutting Board | $2.75 | 2B | $1.38/B |
| Picture Frame | $2.50 | 2B | $1.25/B |

Total branch cost: 16B. Available: 15B. Need to drop ≥1B.

**Which to skip?** Evaluate all single-skip options:
- Skip Picture Frame ($2.50, 2B): remaining 14B ≤ 15B. Branch revenue: **$17.50**
- Skip Cutting Board ($2.75, 2B): remaining 14B. Branch revenue: $17.25
- Skip one Toy Horse ($3.00, 3B): remaining 13B. Branch revenue: $17.00
- Skip Wooden Train ($3.50, 3B): remaining 13B. Branch revenue: $16.50

**Best play:** skip Picture Frame (lowest total price) → $17.50 from branch contracts.

**Optimal allocation:**
- ✅ Rocking Chair (CO-1): $22.00 (trunk 1/2 — clearing carry-over)
- ✅ Bookshelf: $25.00 (trunk 2/2)
- ✅ Wooden Train ⭐: $5.25 (3B → 12B left)
- ✅ Toy Horse #3: $3.00 (3B → 9B left)
- ✅ Wooden Train: $3.50 (3B → 6B left)
- ✅ Cutting Board: $2.75 (2B → 4B left)
- ✅ Toy Horse #6: $3.00 (3B → 1B left)
- ❌ Picture Frame: **skipped** — needs 2B, only 1B remaining → carries over ($0.01/day)
- ✅ Notebook (CO-2): $1.50 (leaf 1/2 — clearing carry-over)
- ✅ Wrapping Paper Roll: $3.00 (leaf 2/2)

**Results:**
- Revenue: $22.00 + $25.00 + $5.25 + $3.00 + $3.50 + $2.75 + $3.00 + $1.50 + $3.00 = **$69.00**
- Tree cost: −$10.00
- Unfulfilled penalties: Picture Frame $0.01 = −$0.01
- End-of-day inventory: 0T / 1B / 125L → all fits in cellar (3T/20B/200L) → **render penalty: $0.00**
- **Day 2 net profit: $58.99** ★★★
- Cellar deposit: 0T / 1B / 125L
- 1 contract carries over (Picture Frame)
- Cumulative profit: $78.23 + $58.99 = **$137.22**

> **Key observations:**
> - The **branch constraint** was the binding resource on Day 2 — 16B needed but only 15B available. The player had to choose which branch product to sacrifice.
> - Skipping Picture Frame ($2.50) over Cutting Board ($2.75) saved $0.25 in revenue — small margins matter.
> - Under the old flat-cost model (1B each), all 6 branch contracts would have used only 6 of 15 branches — no constraint at all. **Variable branch costs transform branches from an unlimited resource into a genuine strategic bottleneck.**
> - Only 1B remains in the cellar — the branch stockpile is nearly empty heading into Day 3.
#### Worked Example — Day 3: Render Penalty, Branch Crunch, and Priority Tension

*Cellar from Day 2: 0T / 1B / 125L*
*Carry-overs: Picture Frame (1 day, $0.01 accrued)*
*Available inventory: 2T / 11B / 225L*
*Active contracts: 1 carry-over + 8 new = 9 total*
*Leaf cap: 2*

| # | Product | Type | Cost | Base Price | Priority? | Eff. Price |
|---|---------|------|------|-----------|-----------|------------|
| CO-1 | Picture Frame | Branch | 2B | $2.50 | No | $2.50 |
| 1 | Bedframe | Trunk | 1T | $32.00 | ⭐ Yes | $48.00 |
| 2 | Bookshelf | Trunk | 1T | $25.00 | No | $25.00 |
| 3 | Dining Table | Trunk | 1T | $28.00 | No | $28.00 |
| 4 | Wooden Train | Branch | 3B | $3.50 | ⭐ Yes | $5.25 |
| 5 | Toy Horse | Branch | 3B | $3.00 | No | $3.00 |
| 6 | Cutting Board | Branch | 2B | $2.75 | No | $2.75 |
| 7 | Wooden Spoon Set | Branch | 1B | $2.00 | No | $2.00 |
| 8 | Rolling Pin | Branch | 1B | $2.25 | No | $2.25 |

**Constraints binding:**
- **Trunk:** 3 contracts (Bedframe ⭐, Bookshelf, Dining Table), 2 trunks → must skip 1
- **Branch:** 6 contracts needing 2B + 3B + 3B + 2B + 1B + 1B = **12B**, available: 11B → **must skip at least 1B worth!**
- **Leaf:** 0 contracts. 225 leaves → all go to cellar. 225L > 200L cap → **25 leaves rendered!**

**Decision analysis:**
- **Trunk:** Priority Bedframe ($48.00) is must-do. Dining Table ($28.00) > Bookshelf ($25.00) → skip Bookshelf.
- **Branch:** 11B available, 12B needed. Must drop ≥1B of contracts.
  - Skip Wooden Spoon Set ($2.00, 1B): remaining 11B. Revenue: $2.50 + $5.25 + $3.00 + $2.75 + $2.25 = **$15.75**
  - Skip Rolling Pin ($2.25, 1B): remaining 11B. Revenue: $2.50 + $5.25 + $3.00 + $2.75 + $2.00 = $15.50
  - Skip Picture Frame CO ($2.50, 2B): remaining 10B. Revenue: $5.25 + $3.00 + $2.75 + $2.00 + $2.25 = $15.25
  - Best: skip Wooden Spoon Set → uses exactly 11B, branch revenue $15.75
- **Leaf render:** No leaf contracts to consume inventory. 225 leaves all go to cellar (cap 200). **25 leaves rendered at $0.01 each = $0.25 penalty.**

**Optimal allocation:**
- ✅ Bedframe ⭐: $48.00 (trunk 1/2 — priority)
- ✅ Dining Table: $28.00 (trunk 2/2)
- ❌ Bookshelf: **skipped** → carries over ($0.01/day)
- ✅ Picture Frame (CO-1): $2.50 (2B → 9B left — clears carry-over)
- ✅ Wooden Train ⭐: $5.25 (3B → 6B left — priority)
- ✅ Toy Horse: $3.00 (3B → 3B left)
- ✅ Cutting Board: $2.75 (2B → 1B left)
- ❌ Wooden Spoon Set: **skipped** — lowest value, saves 1B → carries over ($0.01/day)
- ✅ Rolling Pin: $2.25 (1B → 0B left)

**Results:**
- Revenue: $48.00 + $28.00 + $2.50 + $5.25 + $3.00 + $2.75 + $2.25 = **$91.75**
- Tree cost: −$10.00
- Unfulfilled penalties: Bookshelf $0.01 + Wooden Spoon Set $0.01 = −$0.02
- End-of-day inventory: 0T / 0B / 225L
  - Cellar caps: 3T / 20B / 200L
  - Leaves: 225 > 200 → **25 leaves rendered** → −$0.25
  - Trunks and branches fit (both 0)
- **Render penalty: −$0.25**
- **Day 3 net profit: $81.48** ★★★
- Cellar deposit: 0T / 0B / 200L
- 2 contracts carry over (Bookshelf 1d, Wooden Spoon Set 1d)
- Cumulative profit: $137.22 + $81.48 = **$218.70**

> **Key observations:**
> - **All three constraints bound simultaneously:** trunks (3 contracts, 2 supply), branches (12B needed, 11B available), and leaves (225L overflowed 200L cellar cap).
> - The **leaf render penalty** ($0.25) is the most expensive penalty of the run so far — far exceeding the carry-over penalties. With zero leaf contracts to consume inventory, all 225 leaves hit the cellar cap.
> - Branch stockpile is now **completely empty** (0B in cellar). If Day 4 is also branch-heavy, the player has only the fresh 10B from the tree — no cushion.
> - With $218.70 cumulative profit, the player can afford **Cellar Tier 1 ($75) + Leaf Processing Tier 1 ($125) = $200** — addressing both the leaf render problem and the leaf cap constraint. But this leaves only $18.70 — not enough for Supply Tier 1 ($100).

#### Worked Example — Day 4: After Purchasing Cellar Tier 1 and Leaf Tier 1

*Player purchases: Cellar Tier 1 ($75) + Leaf Processing Tier 1 ($125) = $200 spent*
*Remaining cumulative: $218.70 − $200.00 = $18.70*
*Cellar now: 5T / 35B / 350L*
*Leaf cap now: 3/day*
*Cellar from Day 3 (pre-upgrade): 0T / 0B / 200L → fits in new capacity*
*Available inventory: 2T / 10B / 300L*
*Carry-overs: 2 contracts (Bookshelf 1d, Wooden Spoon Set 1d)*
*8 new contracts + 2 carry-over = 10 total active*

With 3 leaf slots, the player can now process 1 more leaf contract per day — clearing any leaf backlog faster. The larger cellar (350L) means 300L of inventory fits comfortably with no render risk. However, with 0B in cellar and only 10B from the fresh tree, branch-heavy days remain dangerous — variable branch costs mean the player must still prioritize carefully.

> This example shows the **progression loop in action:** earn → invest in upgrades → operate more efficiently → earn more. The cellar upgrade eliminates the $0.25 leaf render penalty from Day 3, and the leaf cap upgrade provides an extra revenue slot. But branches remain a constrained resource — no upgrade path currently exists for branch yield (10 per tree is fixed until V2's Sawmill Upgrade).

### Difficulty Modes

| Mode | Timer | Mechanics | Available In |
|------|-------|-----------|-------------|
| **Beginner** | None — turn-based, think as long as you want | Full allocation mechanics including leaf cap, variable branch costs, priority contracts, shop, render penalties — no time pressure | V1 |
| **Hard** | Count-up timer (starts at 0:00.0 when contracts are revealed) | Identical allocation mechanics; no time limit — timer measures speed of completion. Speed-run leaderboard tracks fastest times with profit. Animations default to Fast speed. | V1 |

### Optimal Profit Display

After each day, the game computes and displays the **optimal profit** — the maximum net profit achievable given the day's available inventory, active contracts, leaf processing cap, and priority bonuses. This is computed by evaluating all possible subsets of fulfillable contracts against the resource constraints (trunk count, branch count, leaf count, AND leaf contract cap) and selecting the subset that maximizes revenue minus costs minus render penalty.

With a practical upper bound of ~10–15 active contracts per day (8 new + carried-over), the brute-force subset evaluation (2^n) is computationally trivial in JavaScript.

The optimal profit display:
- Appears on the results screen after "End Day"
- Shows the dollar amount and the specific contracts that would have been optimal
- Accounts for the leaf processing cap, variable branch costs, priority bonuses, and render penalties
- Lets the player see exactly where they left money on the table

### Progression System (Future Phases)

The following features are **out of scope for V1** but define the intended progression arc beyond the shop upgrades already included:

| Unlock | Effect | Estimated Phase |
|--------|--------|-----------------|
| **Sawmill Upgrade** | 1 tree now yields 12 branches instead of 10 | V2 |
| **Leaf Press Upgrade** | 1 tree now yields 120 leaves instead of 100 | V2 |
| **Premium Recipes** | Unlock combo products (e.g., Desk Set = 1 trunk + 3 branches → $45) | V2+ |
| **Hire Workers** | Enable parallel processing — relevant for hard mode speed optimization | V3 |
| **Contract Negotiation** | Reject 1 contract per day and draw a replacement | V2+ |
| **Bulk Orders** | Occasionally receive high-quantity contracts (e.g., "5 Picture Frames" for $15) at a volume discount | V2+ |
| **Reputation System** | Fulfilling contracts on time builds reputation → higher-value contracts appear more often | V3 |
| **Expanded Contracts** | Accept 10 → 12 → 15 new contracts per day | V2 (milestone-based) |

---

## Functional Requirements

| ID | Requirement | Testable Criteria |
|----|-------------|-------------------|
| F1 | The game shall generate exactly 8 new contracts at the start of each day, each selecting a product uniformly at random from the full 18-product catalog | Given a new day starts, when contracts are generated, then exactly 8 new contracts appear with products selected by uniform random from all 18 products |
| F2 | The game shall display the player's available inventory at the start of each day as: (trunks per tree × trees purchased) + cellar trunks, (branches per tree × trees purchased) + cellar branches, (leaves per tree × trees purchased) + cellar leaves | Given a new day starts, when the game board loads, then inventory counters show the combined total of tree yield (scaled by Supply tier) and cellar contents |
| F3 | The player shall be able to assign a component from inventory to a contract; branch products consume a variable number of branches (1–3) as defined in the product catalog | Given a contract requires a Branch product costing N branches (1–3) and the player has ≥N Branches, when the player assigns the component, then the branch counter decreases by N and the contract is marked Fulfilled |
| F4 | The game shall prevent assignment when inventory is insufficient OR when the leaf processing cap is reached for leaf contracts | Given the player has insufficient inventory for a contract (0 Trunks, or fewer Branches than the product requires, or insufficient Leaves) OR the leaf processing cap is reached for a leaf contract, when the player attempts to assign, then the action is blocked and a visual indicator appears |
| F5 | The player shall be able to undo an assignment, returning the component to inventory and decrementing the leaf processing counter if applicable | Given a contract is fulfilled, when the player undoes the assignment, then the component returns to inventory, the contract reverts to Pending, and (for leaf contracts) the leaf processing counter decrements |
| F6 | The game shall calculate and display day's net profit at end of day: sum of fulfilled contract revenues (including 1.5× for priority) minus tree cost ($10 × trees) minus normal penalties ($0.01 × unfulfilled normal contract-days) minus priority penalties ($0.05 × unfulfilled priority contract-days) minus render penalties ($0.01 × overflow units) | Given the player clicks "End Day," then the results screen shows itemized revenue, costs, penalties, render penalties, and net profit |
| F7 | The game shall assign a static star rating: ★ if day profit > $0, ★★ if ≥ $30, ★★★ if ≥ $50 | Given the day ends, then the correct star rating is displayed based on fixed thresholds |
| F8 | The game shall track and display "Best Day Profit" across the browser session | Given the player completes multiple days, then the highest single-day net profit achieved is displayed on the game screen |
| F9 | "New Day" shall advance to the next day, preserving cellar contents, carried-over contracts, cumulative profit, upgrade state, and best-day tracking. "New Game" shall reset all state (including upgrades) to initial. | Given the player clicks "New Day," then a new day starts with cellar, carry-overs, and upgrades intact. Given the player clicks "New Game," then all state resets. |
| F10 | Each contract card shall display: product name, component type, component cost (1 for trunk; 1–3 for branch; variable for leaf), sale price (with 1.5× for priority), fulfillment status, priority badge if applicable, and (for carried-over contracts) age and accumulated penalty with rate indicator | Given contracts are displayed, then each card shows all required information fields, with priority contracts visually distinct |
| F11 | At end of day, unused components shall be deposited into the cellar up to the current capacity (based on Cellar tier); overflow shall incur a render penalty of $0.01 per unit and be itemized on the results screen | Given the day ends with unused components exceeding cellar capacity, then components are stored up to capacity and overflow incurs $0.01/unit render penalty shown in results |
| F12 | Duplicate products within the same day's contracts shall be permitted by the generation algorithm | Given contracts are generated, then it is possible for two or more contracts to request the same product |
| F13 | The game shall deduct tree cost automatically at the start of each day: $10.00 × number of trees purchased (based on Supply tier) | Given a new day starts, then the running cost tracker registers −$10.00 per tree purchased at the current Supply tier |
| F14 | Unfulfilled normal contracts shall carry over to the next day with $0.01 per day penalty; unfulfilled priority contracts shall carry over with $0.05 per day penalty, both displayed visually on the contract card | Given a contract is unfulfilled at end of day, then it appears on the next day's contract panel with its age and penalty badge incremented at the appropriate rate |
| F15 | The results screen shall display the optimal profit achievable for the day's contract set, available inventory, and leaf processing cap | Given the player clicks "End Day," then the optimal profit is computed (respecting all constraints including leaf cap, variable branch costs, and priority bonuses) and shown alongside the player's actual profit |
| F16 | In Hard Mode, a count-up timer shall start when contracts are revealed and stop when the player clicks "End Day" | Given Hard Mode is selected, when the day starts, then a visible timer counts up from 0:00.0 until End Day is clicked |
| F17 | The game shall maintain a session-based speed-run leaderboard in Hard Mode, tracking completion time, day profit, and star rating | Given the player completes a day in Hard Mode, then the result is recorded on the leaderboard sorted by fastest time |
| F18 | The game shall display cumulative profit across all days in the current game, which also serves as the spendable balance for the Shop | Given the player has completed multiple days, then cumulative profit is visible on the game screen and results screen |
| F19 | The cellar panel shall display current contents and capacity limits (reflecting current Cellar tier) at all times during gameplay | Given the game board is visible, then the cellar panel shows current T/B/L stored vs. capacity at the player's current Cellar tier |
| F20 | The game shall enforce a leaf processing cap: at base tier, a maximum of 2 leaf contracts may be fulfilled per day; the cap increases with Leaf Processing upgrades | Given the player has fulfilled 2 leaf contracts (base tier), when the player attempts to assign a 3rd leaf contract, then the action is blocked with a visual indicator |
| F21 | At end of day, any inventory units exceeding cellar capacity shall incur a render penalty of $0.01 per unit, deducted from the day's profit and itemized on the results screen | Given the day ends with 5 branches exceeding cellar capacity, then a render penalty of $0.05 is deducted and shown as a line item |
| F22 | Each day, 1–2 of the 8 new contracts shall be randomly flagged as Priority: each contract has a 20% chance of being flagged, with a guaranteed minimum of 1 and maximum of 2 per day | Given contracts are generated, then 1 or 2 contracts are flagged as Priority, determined by 20% random chance per contract with floor of 1 and ceiling of 2 |
| F23 | Priority contracts shall be visually distinct: gold border, star icon, "PRIORITY" label, and the 1.5× bonus price shown alongside the base price | Given a Priority contract is displayed, then it has a gold border, ⭐ icon, "PRIORITY" label, and shows both base and bonus price |
| F24 | Fulfilled Priority contracts shall pay 1.5× the listed sale price | Given a Priority Bedframe contract ($32.00 base) is fulfilled, then $48.00 is added to the day's revenue |
| F25 | Unfulfilled Priority contracts shall incur $0.05 per day penalty (5× the normal rate) | Given a Priority contract is unfulfilled at end of day, then $0.05 penalty is charged and the contract carries over with the elevated penalty rate |
| F26 | The Shop screen shall be accessible from the results screen after completing any day, displaying the player's cumulative profit as spendable balance and all available upgrades | Given the day ends, when the player clicks "Shop," then the Shop screen appears showing spendable balance and all upgrade categories with current and next tiers |
| F27 | The player shall be able to purchase Cellar Expansion upgrades (Tier 1: $75 → 5T/35B/350L, Tier 2: $200 → 8T/50B/500L, Tier 3: $500 → 12T/75B/750L) by spending cumulative profit | Given the player has ≥$75 cumulative profit and Cellar is Base tier, when "Buy" is clicked, then $75 is deducted and cellar capacity increases to Tier 1 effective next day |
| F28 | The player shall be able to purchase Supply Increase upgrades (Tier 1: $100 → 2 trees/day at $20/day, Tier 2: $300 → 3 trees/day at $30/day) by spending cumulative profit | Given the player has ≥$100 cumulative profit and Supply is Base tier, when "Buy" is clicked, then $100 is deducted and trees per day increases to 2 effective next day |
| F29 | The player shall be able to purchase Leaf Processing upgrades (Tier 1: $125 → 3 leaf contracts/day, Tier 2: $300 → 4 leaf contracts/day) by spending cumulative profit | Given the player has ≥$125 cumulative profit and Leaf Processing is Base tier, when "Buy" is clicked, then $125 is deducted and leaf cap increases to 3 effective next day |
| F30 | Upgrade state shall persist across days within a game and reset completely on "New Game" | Given the player purchases an upgrade and clicks "New Day," then the upgrade remains active. Given the player clicks "New Game," then all upgrades reset to Base tier. |
| F31 | At the start of each day, a tree arrival animation shall play: a tree graphic enters the Supply area, splits into its 3 primal components (trunks, branches, leaves), components travel to their inventory counters, and counters animate to their final values; the animation shall complete within ~2–3 seconds and be skippable by clicking anywhere | Given a new day starts, when the Supply panel loads, then the tree arrival animation plays showing the tree splitting into components and counters animating upward; given the player clicks during the animation, then it completes instantly and counters jump to final values |
| F32 | When the player assigns a component to a contract, a fulfillment animation shall play: the component lifts from the Supply panel, travels along a processing-line path, transforms midway into the finished product graphic, and arrives at the contract card which lights up green; the animation shall complete within ~1–1.5 seconds | Given a component is assigned to a contract, when the assignment is valid, then the fulfillment animation plays showing the component traveling along the processing line and transforming into the finished product before arriving at the contract card |
| F33 | When the player undoes an assignment, a reverse animation shall play: the finished product travels back along the processing-line path, de-transforms into the raw component midway, and returns to the Supply panel; the animation shall complete within ~0.5 seconds | Given the player undoes a fulfilled contract, then the reverse fulfillment animation plays at ~0.5 seconds duration, returning the product-to-component visual to the Supply panel |
| F34 | When the player clicks "End Day," an end-of-day cellar animation shall play: unused components slide from the Supply panel into the Cellar panel; if overflow occurs, excess components visually fall off the cellar shelf and crumble with a puff effect while the render penalty counter increments; the animation shall complete within ~1–2 seconds | Given the player clicks "End Day," then the cellar deposit animation plays showing components sliding into the cellar; given overflow occurs, then excess components visually crumble and the render penalty counter animates |
| F35 | The game shall provide an Animation Speed setting with three options — Normal (full duration), Fast (50% duration), and Off (instant/no animation) — accessible from the game screen; the setting shall persist within the browser session; in Hard Mode the default shall be Fast | Given the player opens the settings, then three animation speed options are available; given Hard Mode is selected, then animation speed defaults to Fast; given the player changes the setting, then all subsequent animations respect the chosen speed |
| F36 | All animations shall respect the `prefers-reduced-motion` OS/browser media query: if the user has enabled reduced motion, all animations shall be replaced with instant transitions regardless of the in-game Animation Speed setting | Given the user's OS has `prefers-reduced-motion: reduce` enabled, then all game animations (tree arrival, fulfillment, undo, cellar deposit) are replaced with instant state updates with no visible motion |

---

## Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| NF1 | The game shall be built with vanilla HTML, CSS, and JavaScript — no frameworks, no build tools, no npm dependencies |
| NF2 | The game shall be playable by opening a single HTML file in any modern browser (Chrome, Firefox, Edge, Safari) |
| NF3 | The game shall be fully playable on desktop viewports (≥1024px width); tablet/mobile are stretch goals |
| NF4 | All game state shall be maintained in memory; page refresh resets the game (except Best Day Profit and Animation Speed setting, which may use sessionStorage) |
| NF5 | Contract generation shall use pseudo-random selection so that results feel varied across plays |
| NF6 | All animations and transitions shall complete within their specified durations: tree arrival ~2–3s, fulfillment ~1–1.5s, undo ~0.5s, cellar deposit ~1–2s, shop confirmation <300ms; at Fast speed all durations are halved |
| NF7 | The game shall be accessible: all interactive elements keyboard-navigable, sufficient color contrast (WCAG AA), screen reader labels on contract cards |
| NF8 | The game shall render and be interactive within 1 second of page load on a standard connection |
| NF9 | All monetary values shall display with 2 decimal places and a dollar sign |
| NF10 | The game shall not make any network requests — fully offline-capable |
| NF11 | The visual theme shall follow the rustic woodmill aesthetic: warm wood-grain textures, earthy palette, plank-style UI borders, vintage typography |
| NF12 | All processing animations shall be implemented using CSS transitions, CSS animations, or CSS keyframes only — no HTML5 Canvas, no JavaScript animation libraries, no external image/asset dependencies; component and product graphics shall use emoji, CSS shapes, or inline SVG |
| NF13 | All animations shall respect the `prefers-reduced-motion: reduce` media query by replacing motion with instant transitions; no flashing, rapid strobing, or parallax effects shall be used in any animation |

---

## V1 Scope — Multi-Day Woodmill Game with Upgrades

### Included in V1

- Multi-day gameplay: "New Day" advances, "New Game" resets (including upgrades)
- Tree purchase per day: 1 tree base, upgradeable to 2 or 3 via Shop → each yields 2T / 10B / 100L
- **Variable branch costs:** branch products consume 1–3 branches each, making branch supply a constrained resource alongside trunks and leaves
- **Cellar system:** unused components carry over between days (base: 3T / 20B / 200L, upgradeable to 12T / 75B / 750L)
- **Render penalty:** overflow inventory costs $0.01 per unit — replaces simple "waste" mechanic
- **Leaf processing cap:** max 2 leaf contracts per day at base, upgradeable to 3 then 4
- **8 new randomized contracts per day** (uniform random from 18 products, no guarantees)
- **Priority customers:** 1–2 per day, 1.5× pay, $0.05/day penalty if unfulfilled
- Unfulfilled contracts carry over with per-day penalty shown visually ($0.01 normal, $0.05 priority)
- Full product catalog (5 trunk, 7 branch, 6 leaf products)
- **In-game Shop** with 3 upgrade paths: Cellar Expansion (3 tiers), Supply Increase (2 tiers), Leaf Processing (2 tiers) — spending cumulative profit
- Drag/click assignment of components to contracts
- Undo assignments
- End-of-day profit calculation with itemized results (including priority bonuses and render penalties)
- Optimal profit display after each day (accounts for all constraints including variable branch costs)
- Star rating system: ★ (profit > $0), ★★ (≥ $30), ★★★ (≥ $50) — static thresholds
- Cumulative profit tracking across days (doubles as shop currency)
- Session-best single-day profit tracking
- Beginner mode (no timer) and Hard mode (count-up timer with speed-run leaderboard)
- **Processing animations:** tree arrival (component separation), contract fulfillment (raw-to-finished transformation along processing line), undo (reverse transformation), end-of-day cellar deposit (with overflow crumble/render effect) — all CSS-only, no external assets
- **Animation speed settings:** Normal / Fast / Off — with Hard Mode defaulting to Fast and `prefers-reduced-motion` always respected
- Rustic woodmill visual theme
- All functional requirements F1–F36
- Vanilla HTML/CSS/JS, single-file or minimal-file deployment

### V1 Victory Condition

The player's goal is to **maximize cumulative profit** across a multi-day run while investing wisely in upgrades to grow their operation. Each day is a puzzle of allocation, trade-offs, and capacity management. The star rating provides per-day benchmarks:
- ★ — You made a profit (any amount above $0)
- ★★ — You made $30+ profit (good allocation)
- ★★★ — You made $50+ profit (excellent allocation — usually requires priority contracts and strong trunk draws)

The **core progression loop** is: earn profit → invest in upgrades (cellar, supply, leaf processing) → handle bigger days with more components and fewer constraints → earn more. Perfect play is rare — on most days, the player must make meaningful trade-offs between priority obligations, revenue maximization, carry-over management, branch allocation efficiency, and render penalty avoidance.

The optimal profit display after each day lets the player see exactly how close they came to perfect play.

---

## Out of Scope (V1)

| Feature | Phase |
|---------|-------|
| Sawmill / Leaf Press yield upgrades | V2 |
| Premium combo recipes | V2+ |
| Worker hiring | V3 |
| Contract negotiation (reject/redraw) | V2+ |
| Bulk quantity contracts | V2+ |
| Reputation system | V3 |
| Sound effects / music | V2 |
| Mobile-optimized layout | V2 |
| Persistent leaderboard (localStorage across sessions) | V2 |
| Tutorial / onboarding walkthrough | V2 |
| Expanded contract slots (10 / 12 / 15 per day) | V2 |

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| SC1 | A player can complete a full day (assign components, end day, see results) in under 5 minutes | Manual testing — time from "Start Day" to results screen |
| SC2 | The economy produces meaningful profit variance — at least $30 difference between worst and best possible outcomes for a given set of 8 contracts | Simulated testing across 100 random contract sets |
| SC3 | On ~75% of days, at least one resource constraint (trunk supply, leaf processing cap, or branch supply) is binding, forcing the player to choose which contracts to skip | Statistical analysis of uniform random generation across 18 products with 8 contracts, accounting for variable branch costs |
| SC4 | All 36 functional requirements pass manual acceptance testing | Checklist verification |
| SC5 | The game loads and works offline as a single HTML file | Open file:// in browser with network disabled |
| SC6 | A new player understands the mechanics without external instructions within 2 minutes | Usability observation (informal) |
| SC7 | The optimal profit solver correctly computes the maximum achievable profit respecting trunk supply, variable branch costs, leaf processing cap, priority bonuses, and render penalties | Verified against 50 hand-calculated scenarios |
| SC8 | Multi-day cellar flow works correctly: components deposit, cap at tier-appropriate capacity, withdraw next day, and overflow renders with penalty | Manual testing across 5+ consecutive days |
| SC9 | The shop correctly deducts cumulative profit, advances upgrade tiers, and applies effects on the next day | Manual testing: purchase each upgrade tier and verify next-day effects |
| SC10 | Priority contracts generate at 1–2 per day, pay 1.5× when fulfilled, and incur $0.05/day when unfulfilled | Manual + statistical testing across 20 random days |
| SC11 | The render penalty correctly charges $0.01 per overflow unit at end of day, itemized by component type | Manual testing with deliberate overflow scenarios |
| SC12 | The upgrade progression loop creates measurable improvement: a player at Tier 2 upgrades earns demonstrably more per day than at base tier | Simulated comparison of 10-day runs at base vs. upgraded tiers |
| SC13 | All four processing animations (tree arrival, fulfillment, undo, cellar deposit) play correctly at Normal speed, complete within their specified durations, and are visually consistent with the woodmill theme | Manual testing — visual inspection of each animation type |
| SC14 | Animation Speed setting (Normal / Fast / Off) correctly adjusts all animation durations; Off mode produces instant state updates with no visible motion | Manual testing — toggle each speed setting and verify behavior across all animation types |
| SC15 | With `prefers-reduced-motion: reduce` enabled in the OS, all animations are replaced with instant transitions regardless of the in-game Animation Speed setting | Manual testing — enable reduced motion in OS settings and verify no animation plays |

---

## Resolved Decisions

| # | Decision | Resolution |
|---|----------|------------|
| RD1 | Star thresholds static or dynamic? | **Static.** ★ > $0, ★★ ≥ $30, ★★★ ≥ $50. Adjusted from R2 ($20/$30) to reflect higher potential revenue from 8 contracts and priority bonuses. |
| RD2 | Show optimal profit after each day? | **Yes.** The game computes and displays optimal profit on the results screen after every day, accounting for leaf cap, variable branch costs, priority bonuses, and render penalties. |
| RD3 | Visual theme? | **Rustic woodmill.** Warm wood-grain textures, earthy palette, plank-style UI, vintage typography. |
| RD4 | Guarantee at least 1 trunk contract per day? | **No.** Fully random — each contract selects uniformly from all 18 products. No floor. Zero-trunk days are possible (~7.4% chance with 8 contracts) and drive cellar strategy. |
| RD5 | Unfulfilled contracts carry over or expire? | **Carry over.** Unfulfilled contracts persist to the next day. Normal contracts accrue $0.01/day, Priority contracts accrue $0.05/day. Cleared only by fulfillment or "New Game." |
| RD6 | Contract count per day? | **8 contracts.** Analysis shows that with 2 trunk supply, variable branch costs (10B per tree), 2 leaf cap, and 8 contracts, the player faces binding constraints on ~75% of days — creating the intended tension of prioritization over completion. See Contract Count Recommendation section for full justification. |
| RD7 | Overflow mechanic: waste or render penalty? | **Render penalty.** Overflow costs $0.01 per unit rendered. This makes cellar management economically meaningful and drives cellar upgrade purchases. |
| RD8 | Shop/upgrades in V1 or deferred? | **V1.** Cellar expansion, supply increase, and leaf processing upgrades are core to the progression loop and included in V1. Total upgrade cost: $1,600 across 7 tiers. |
| RD9 | Leaf processing cap? | **2 per day (base), upgradeable to 3 then 4.** This is the tightest constraint and creates the most acute daily dilemma — especially on leaf-heavy days. |
| RD10 | Priority contract design? | **1–2 per day, 1.5× pay, $0.05/day unfulfilled penalty.** Each contract has 20% chance of Priority with floor 1 / cap 2. Creates a strong incentive to fulfill priority even when another contract offers more raw revenue. |
| RD11 | Branch product costs: flat or variable? | **Variable (R4).** Branch products cost 1–3 branches each, making branch supply a constrained resource. Average cost per branch contract ≈ 1.86 branches. Branches bind on ~9% of days from a fresh tree, rising to ~15–20% in multi-day play with cellar fluctuations. Creates a third resource constraint dimension and a knapsack-style optimization puzzle distinct from trunk and leaf decisions. |
| RD12 | Processing animations: V1 or deferred? | **V1 (R5).** Four animation types — tree arrival, contract fulfillment, undo, and cellar deposit — are included in V1 as CSS-only implementations. Animations teach mechanics on first play and feel satisfying on repeat. An Animation Speed setting (Normal / Fast / Off) and `prefers-reduced-motion` respect ensure animations never frustrate the player. |

---

## Open Questions

| # | Question | Context |
|---|----------|---------|
| OQ1 | Should the Shop offer a "sell-back" option for components at a flat rate as an alternative to rendering? | This would give the player a proactive way to reduce render penalties by selling excess before end-of-day. Could be a V2 feature. |
| OQ2 | Should carry-over contracts have a maximum age before they auto-expire? | Currently contracts carry over indefinitely. After many days, a large backlog of low-value carry-overs is a drag. A 5-day expiry (with final penalty) could prevent this. |
| OQ3 | Should the game display a suggested upgrade path or is pure player discovery preferred? | Some players may not know which upgrade to buy first. A tooltip like "Recommended: Cellar Tier 1 — reduce render penalties" could help new players without removing agency. |
| OQ4 | Should a branch yield upgrade be offered in V1 or remain a V2 feature? | With variable branch costs, branches are now a genuine constraint with no mitigation path in V1 (unlike leaves with Leaf Processing upgrade and trunks with Supply upgrade). A "Sawmill Upgrade" (10 → 12 branches/tree) could be added to the Shop for balance symmetry. Currently deferred to V2. |

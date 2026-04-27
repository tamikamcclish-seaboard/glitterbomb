# Style & Design Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-20  
> **Version:** 1.0 — DRAFT

---

## Purpose

This document defines the visual design system, theming architecture, and UI styling standards for all Seaboard Foods applications. It establishes the canonical source of truth for colors, typography, spacing, iconography, layout patterns, and component styling — ensuring visual consistency across platforms, projects, and teams.

Other standards reference this document for implementation specifics: [REACT.md](REACT.md) for React/MUI component patterns, [MOBILE-UIUX.md](MOBILE-UIUX.md) for responsive and mobile-first design, and [ARCHITECTURE.md](ARCHITECTURE.md) for separation of presentation from business logic.

### Agent Usage Note

When generating UI code, styling, or theming configurations, agents must follow the design tokens defined in this document. Agents must not introduce colors, font sizes, spacing values, or icon libraries outside of what is defined here without human approval. All generated UI must reference the design token system rather than using hardcoded values.

---

## 1. Design Philosophy

Seaboard Foods applications serve a diverse user base — from corporate office workers on large displays to plant floor operators on handheld devices and mobile scanners. The design system must work across all of these contexts. Three principles guide every design decision:

**Clarity over decoration.** Every visual element must serve a purpose. If removing an element does not reduce the user's ability to complete their task, remove it. Avoid decorative borders, gratuitous gradients, shadows for the sake of depth, and animations that do not communicate state changes. Clean, purposeful interfaces reduce cognitive load and improve task completion rates.

**Consistency over novelty.** Users should never have to re-learn the interface when moving between applications. The same action should look the same everywhere — same button style, same color meaning, same spacing rhythm, same feedback pattern. This is achieved by using the shared design token system and component library (MUI / Material UI) rather than custom-styling each application.

**Accessibility by default.** Accessibility is not a feature — it is a baseline. Every color combination must pass WCAG 2.1 AA contrast ratios. Every interactive element must be keyboard-navigable. Every image must have alt text. Every form field must have an associated label. These are not aspirational goals; they are requirements enforced during code review. See [MOBILE-UIUX.md](MOBILE-UIUX.md) §6 for detailed accessibility standards.

---

## 2. Design Tokens

Design tokens are the atomic values of the design system — the single source of truth for every visual property. Instead of writing `color: #1565C0` in a component, developers reference `theme.palette.primary.main`. Instead of writing `padding: 16px`, they reference `theme.spacing(2)`. This indirection is what makes the system maintainable: change a token once, and every component that references it updates automatically.

### 2.1 Token Architecture

Tokens are organized in three tiers:

| Tier | Purpose | Example |
|------|---------|---------|
| **Global tokens** | Raw values with no semantic meaning | `blue-700: #1565C0`, `space-4: 16px`, `font-size-md: 1rem` |
| **Semantic tokens** | Map global tokens to intent | `primary.main: blue-700`, `spacing.md: space-4`, `body.fontSize: font-size-md` |
| **Component tokens** | Override semantic tokens for specific components | `button.primary.bg: primary.main`, `card.padding: spacing.md` |

Developers and agents must use **semantic tokens** in application code. Global tokens are referenced only within the theme definition. Component tokens are used only when a component needs to deviate from the semantic default.

### 2.2 Token Implementation (MUI)

In React applications using Material UI, tokens are implemented through the MUI `createTheme` API:

```tsx
import { createTheme } from '@mui/material/styles';

const theme = createTheme({
    palette: {
        primary: {
            main: '#1565C0',     // Seaboard Blue
            light: '#5E92F3',
            dark: '#003C8F',
            contrastText: '#FFFFFF',
        },
        secondary: {
            main: '#2E7D32',     // Seaboard Green
            light: '#60AD5E',
            dark: '#005005',
            contrastText: '#FFFFFF',
        },
        error: {
            main: '#D32F2F',
        },
        warning: {
            main: '#ED6C02',
        },
        success: {
            main: '#2E7D32',
        },
        info: {
            main: '#0288D1',
        },
        background: {
            default: '#FAFAFA',
            paper: '#FFFFFF',
        },
    },
    spacing: 8,  // Base unit: 8px
    shape: {
        borderRadius: 8,
    },
});
```

For Polaris-native applications, design tokens are managed through the platform's built-in theming capabilities. The same semantic values (colors, spacing, typography) should be maintained for visual consistency across platforms.

---

## 3. Color System

Color is the most immediately visible element of the design system. Misuse of color — inconsistent shades, poor contrast, overuse of saturated tones — makes applications feel unprofessional and creates accessibility barriers.

### 3.1 Brand Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `primary.main` | `#1565C0` | Primary actions, navigation, links, active states |
| `primary.light` | `#5E92F3` | Hover states, secondary emphasis, backgrounds |
| `primary.dark` | `#003C8F` | Pressed states, high-contrast headers |
| `secondary.main` | `#2E7D32` | Secondary actions, success indicators, positive status |
| `secondary.light` | `#60AD5E` | Secondary hover states, positive backgrounds |
| `secondary.dark` | `#005005` | Secondary pressed states |

### 3.2 Semantic Colors

| Token | Hex | Usage |
|-------|-----|-------|
| `error.main` | `#D32F2F` | Error states, validation failures, destructive actions |
| `warning.main` | `#ED6C02` | Warnings, caution states, pending actions |
| `success.main` | `#2E7D32` | Success states, completed actions, positive indicators |
| `info.main` | `#0288D1` | Informational messages, tooltips, helper text emphasis |

### 3.3 Neutral Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `background.default` | `#FAFAFA` | Page background |
| `background.paper` | `#FFFFFF` | Card and surface backgrounds |
| `text.primary` | `#212121` | Primary body text, headings |
| `text.secondary` | `#757575` | Secondary text, labels, captions |
| `text.disabled` | `#BDBDBD` | Disabled text, placeholder text |
| `divider` | `#E0E0E0` | Dividers, borders, separators |

### 3.4 Color Rules

- **Never use raw hex values in component code.** Always reference the theme token (e.g., `theme.palette.primary.main`).
- **Never use color alone to convey meaning.** Pair color with icons, text, or patterns for colorblind accessibility.
- **All text-on-background combinations must meet WCAG 2.1 AA contrast** — minimum 4.5:1 for normal text, 3:1 for large text (18px+ or 14px+ bold).
- **Limit the number of colors on any single screen.** A well-designed interface rarely uses more than 3–4 colors from the palette, plus neutrals.
- **Dark mode:** If a project requires dark mode, invert the neutral palette while keeping semantic colors consistent. Define a separate MUI theme for dark mode using `createTheme` with `mode: 'dark'`.

---

## 4. Typography

Typography is the backbone of readability. The type system defines a scale of sizes, weights, and styles that cover every text need — from page titles to footnotes — without requiring one-off font declarations.

### 4.1 Typeface

| Context | Font Family | Fallback Stack |
|---------|-------------|---------------|
| **UI text** (headings, body, labels) | `Roboto` | `'Roboto', 'Helvetica Neue', Arial, sans-serif` |
| **Code / monospace** | `Roboto Mono` | `'Roboto Mono', 'Courier New', monospace` |

Roboto is the default typeface for Material UI and is included automatically when using MUI. Do not introduce additional typefaces without design review and Engineering Leadership approval.

### 4.2 Type Scale

| Token | Element | Size | Weight | Line Height | Usage |
|-------|---------|------|--------|-------------|-------|
| `h1` | Page title | 2.125rem (34px) | 400 | 1.235 | One per page; top-level heading |
| `h2` | Section title | 1.5rem (24px) | 400 | 1.334 | Major section divisions |
| `h3` | Subsection | 1.25rem (20px) | 500 | 1.6 | Subsection headings, card titles |
| `h4` | Group heading | 1.125rem (18px) | 500 | 1.6 | Table headers, group labels |
| `body1` | Body text | 1rem (16px) | 400 | 1.5 | Primary body copy |
| `body2` | Secondary text | 0.875rem (14px) | 400 | 1.43 | Descriptions, helper text |
| `caption` | Captions | 0.75rem (12px) | 400 | 1.66 | Timestamps, footnotes, metadata |
| `button` | Button text | 0.875rem (14px) | 500 | 1.75 | Button labels, action text |
| `overline` | Overline | 0.75rem (12px) | 400 | 2.66 | Category labels, section tags |

### 4.3 Typography Rules

- **Use the type scale exclusively.** Do not introduce custom font sizes. If the scale does not cover a use case, propose an addition through a PR.
- **Limit heading levels per page.** Most pages need only `h1`, `h2`, and `h3`. If you need `h5` or `h6`, the page structure is likely too complex — consider splitting content.
- **Body text must never be smaller than 14px** (0.875rem). Below this threshold, readability degrades significantly, especially on lower-resolution displays.
- **Use weight, not size, for emphasis within a level.** Bold a word within body text rather than increasing its font size.

---

## 5. Spacing & Layout

Consistent spacing creates visual rhythm and hierarchy. The spacing system is based on an **8px base unit**, meaning all spacing values are multiples of 8. This aligns with Material Design's 8dp grid and ensures elements align predictably across the layout.

### 5.1 Spacing Scale

| Token | Value | Common Usage |
|-------|-------|-------------|
| `spacing(0.5)` | 4px | Tight internal padding (icon-to-text gap) |
| `spacing(1)` | 8px | Compact padding, inline element gaps |
| `spacing(2)` | 16px | Standard padding, form field gaps |
| `spacing(3)` | 24px | Section padding, card internal margins |
| `spacing(4)` | 32px | Large section gaps |
| `spacing(5)` | 40px | Page-level vertical separation |
| `spacing(6)` | 48px | Major section dividers |

### 5.2 Layout Grid

| Context | Columns | Gutter | Margin |
|---------|---------|--------|--------|
| Desktop (≥1280px) | 12 | 24px | 24px |
| Tablet (600–1279px) | 8 | 16px | 16px |
| Mobile (<600px) | 4 | 16px | 16px |

### 5.3 Spacing Rules

- **Always use `theme.spacing()` in code.** Never write `padding: 16px`; write `padding: theme.spacing(2)`.
- **Vertical rhythm matters more than exact pixel counts.** Related elements should be closer together than unrelated elements (Gestalt proximity principle).
- **Minimum touch target size is 44×44px** on mobile (see [MOBILE-UIUX.md](MOBILE-UIUX.md) §3).
- **Do not use margin for layout.** Prefer CSS Flexbox or Grid with gap properties. Margin creates coupling between components; gap creates spacing between layout children.

---

## 6. Iconography

Icons supplement text — they do not replace it. An icon without a label is ambiguous to most users, especially in enterprise applications where users span a wide range of technical literacy.

### 6.1 Icon Library

| Library | Usage | Notes |
|---------|-------|-------|
| **Material Icons** | Primary icon set | Bundled with MUI; use `@mui/icons-material` |
| **Material Symbols** | Extended icon set | Use when Material Icons does not have the needed glyph |

Do not introduce additional icon libraries (Font Awesome, Heroicons, Lucide, etc.) without Engineering Leadership approval. Mixing icon libraries creates visual inconsistency.

### 6.2 Icon Rules

- **Always pair icons with text labels** in navigation, buttons, and actions. Icon-only buttons are permitted only for universally understood actions (close, search, menu toggle) and must include an `aria-label`.
- **Use outlined style by default.** Filled icons should be reserved for active/selected states.
- **Icon size must align with the type scale:** 20px for body-level context, 24px for standard UI elements, 36–48px for feature-level illustrations.
- **Never use icons as decoration.** Every icon must communicate or reinforce meaning.

---

## 7. Component Styling Patterns

Components should derive their visual properties from the theme — not from inline styles, CSS modules with hardcoded values, or one-off styled-components. This section defines how styling is applied.

### 7.1 Styling Hierarchy (Preferred Order)

| Priority | Method | When to Use |
|----------|--------|-------------|
| 1 | **MUI `sx` prop** | Component-level overrides using theme tokens; preferred for most cases |
| 2 | **MUI `styled()` API** | Reusable styled components that extend MUI components |
| 3 | **CSS Modules** | Non-MUI components or complex layout styling not covered by `sx` |
| 4 | **Global CSS** | Only for CSS resets, font imports, and root-level variables |

### 7.2 What to Avoid

| Anti-Pattern | Why It's a Problem |
|--------------|--------------------|
| Inline styles (`style={{ color: 'red' }}`) | Bypasses the theme; not responsive; difficult to maintain |
| `!important` | Indicates a specificity battle — fix the root cause instead |
| Arbitrary z-index values | Use a defined z-index scale (see §7.3) |
| Vendor-specific hacks | Let MUI handle cross-browser compatibility |
| CSS-in-JS with hardcoded values | Breaks theming; makes dark mode impossible |

### 7.3 Z-Index Scale

Define z-index values in a centralized scale to prevent stacking conflicts:

| Token | Value | Usage |
|-------|-------|-------|
| `zIndex.appBar` | 1100 | Top navigation bar |
| `zIndex.drawer` | 1200 | Side navigation drawer |
| `zIndex.modal` | 1300 | Modal dialogs |
| `zIndex.snackbar` | 1400 | Toast notifications |
| `zIndex.tooltip` | 1500 | Tooltips |

MUI provides these defaults. Do not override them unless absolutely necessary, and document any overrides in the component.

---

## 8. Forms & Input Patterns

Forms are where users spend most of their time in enterprise applications. A well-designed form reduces errors, speeds data entry, and improves user satisfaction. A poorly designed form causes abandonment, support tickets, and data quality issues.

### 8.1 Form Layout Rules

- **Single-column layout by default** for forms. Multi-column layouts are permitted only for closely related fields (e.g., City / State / Zip) on desktop viewports.
- **Top-aligned labels** for all form fields. Do not use left-aligned labels (they reduce scanability) or placeholder-as-label (accessibility failure).
- **Group related fields visually** using whitespace and section headings — not borders or cards.
- **Progressive disclosure:** Show fields as they become relevant. Do not overwhelm users with every field on load.

### 8.2 Validation & Feedback

- **Validate on blur, not on change.** Per-keystroke validation is distracting. Validate when the user moves to the next field.
- **Error messages below the field**, in `error.main` color, with a clear description of what needs to change ("Enter a valid email address" — not "Invalid input").
- **Success indicators are optional** — only use them when confirmation reduces anxiety (e.g., "Username available").
- **Disable the submit button** only while the form is actively submitting. Never disable it because of validation errors — users cannot tell why the button is disabled.

### 8.3 Input Components

| Field Type | Component | Notes |
|-----------|-----------|-------|
| Short text | `TextField` | Default variant: `outlined` |
| Long text | `TextField` with `multiline` | Set `minRows` for initial height |
| Selection (≤5 options) | `RadioGroup` | Visible options reduce cognitive load |
| Selection (>5 options) | `Autocomplete` or `Select` | Autocomplete preferred for large lists |
| Boolean | `Switch` (for settings) / `Checkbox` (for consent/agreement) | |
| Date | `DatePicker` | Use MUI X date pickers; no native HTML date inputs |
| File | Custom `FileUpload` component | Drag-and-drop with click fallback |

---

## 9. Data Display Patterns

### 9.1 Tables

- Use MUI `DataGrid` for tabular data with sorting, filtering, or pagination.
- **Column headers must be descriptive** — avoid abbreviations unless universally understood.
- **Right-align numeric columns.** Left-align text columns.
- **Zebra striping is optional** but recommended for wide tables (>5 columns).
- **Sticky headers** are required for tables with more than 10 visible rows.

### 9.2 Cards

- Cards represent a single entity or concept (e.g., a work order, a user profile, a report summary).
- **Every card must have a clear primary action** — either the entire card is clickable, or a primary action button is visible.
- **Card height should be consistent** within a grid. Use CSS Grid with `minmax()` to prevent ragged layouts.

### 9.3 Empty States

- **Never show a blank screen.** When data is not available, show an empty state with an illustration or icon, a short explanation, and a call-to-action if the user can resolve it.
- Example: "No orders found for this date range. Try adjusting your filters."

### 9.4 Loading States

- **Skeleton screens** for initial page loads (preferred over spinners).
- **Inline spinners** for button actions and field-level async operations.
- **Progress bars** for operations with known duration (file uploads, batch processing).
- See [MOBILE-UIUX.md](MOBILE-UIUX.md) §8 for mobile-specific loading patterns.

---

## 10. Motion & Animation

Animation should communicate state changes, provide feedback, and guide attention. It should never be decorative.

### 10.1 When to Animate

| Scenario | Animation | Duration |
|----------|-----------|----------|
| Page/route transition | Fade or slide | 200–300ms |
| Modal open/close | Fade + scale | 200ms |
| Drawer open/close | Slide | 250ms |
| Button press feedback | Ripple (MUI default) | 150ms |
| Toast/snackbar appearance | Slide up + fade | 200ms |
| Skeleton → content | Fade | 150ms |

### 10.2 Motion Rules

- **Never exceed 400ms** for any UI animation. Animations longer than this feel sluggish.
- **Use `ease-out` for entrances**, `ease-in` for exits.
- **Respect `prefers-reduced-motion`.** If the user's OS requests reduced motion, disable all non-essential animations.
- **No animation on data grids or tables.** Row transitions should be instant.

---

## 11. Dark Mode

Dark mode is not required for all applications, but when implemented it must be done through the theme system — not through ad hoc CSS overrides.

### 11.1 Implementation

Create a separate MUI theme with `mode: 'dark'` and swap the `ThemeProvider` based on user preference:

```tsx
const darkTheme = createTheme({
    palette: {
        mode: 'dark',
        primary: { main: '#90CAF9' },      // Lighter blue for dark backgrounds
        secondary: { main: '#A5D6A7' },    // Lighter green for dark backgrounds
        background: {
            default: '#121212',
            paper: '#1E1E1E',
        },
    },
});
```

### 11.2 Dark Mode Rules

- **Semantic colors (error, warning, success, info) remain consistent** in hue but may be lightened for contrast on dark backgrounds.
- **Do not simply invert the light theme.** Dark mode requires intentional surface elevation (lighter grays for higher surfaces) and adjusted contrast.
- **Test all color combinations** against WCAG 2.1 AA in both light and dark themes.
- **Persist the user's preference** in localStorage or a user settings API. Default to the OS preference (`prefers-color-scheme`).

---

## 12. Platform-Specific Considerations

### 12.1 Polaris / Foundry Applications

Polaris-native applications use the platform's built-in styling and theming. The design tokens defined in this document (colors, spacing philosophy, typography hierarchy) should be mapped to Polaris's configuration as closely as possible to maintain visual consistency across platforms. Work with Engineering Leadership to define the Polaris-specific token mapping.

### 12.2 Power Platform

Power Apps and Power BI follow their own theming systems. When building on Power Platform, use the Seaboard brand colors (§3.1) and adhere to the same accessibility standards (WCAG 2.1 AA). Custom themes in Power Apps should reference the hex values from the brand palette.

### 12.3 UiPath

UiPath attended automations with user-facing forms should use the brand colors and follow the form design patterns in §8. Unattended automations have no UI and are not subject to this standard.

---

## Cross-References

| Standard | Relationship |
|----------|-------------|
| [REACT.md](REACT.md) | Component patterns, hooks, Redux state management — implements the styling approach defined here |
| [MOBILE-UIUX.md](MOBILE-UIUX.md) | Mobile-first design, accessibility (WCAG 2.1 AA), responsive breakpoints, performance, touch targets |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Separation of concerns — presentation layer must not contain business logic |
| [CODING-STANDARDS.md](CODING-STANDARDS.md) | Naming conventions, file structure, code cleanliness |
| [STACK.md](STACK.md) | Approved technologies including React, TypeScript, MUI |
| [AGENTIC-SDLC-STRATEGY.md](AGENTIC-SDLC-STRATEGY.md) §3 | Platform hierarchy (Polaris > VS Code + Copilot > UiPath > Power Platform) |

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-20 | Ryan Mitchell | v1.0 DRAFT — Initial creation: design philosophy, tokens, color system, typography, spacing, iconography, component styling, forms, data display, motion, dark mode, platform considerations |

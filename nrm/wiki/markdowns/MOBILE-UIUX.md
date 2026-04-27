# Mobile UI/UX Design Standards

> **Audience:** AI agents and human developers  
> **Owner:** Jake Sweany  
> **Last Updated:** 2026-02-13  
> **Version:** 1.0

---

## Purpose

This document outlines mobile UI/UX development principles focusing on consistency, performance, and accessibility across all mobile implementations.

### Agent Usage Note

When generating mobile UI code or component designs, agents must follow these standards for responsiveness, touch targets, accessibility, and performance. All generated mobile interfaces must meet WCAG guidelines and follow the 4 E's framework.

---

## 1. The 4 E's

Every mobile interface must be:

1. **Error-free** — no bugs or broken flows.
2. **Easy to use** — intuitive navigation and interaction.
3. **Easy to understand** — clear labels, feedback, and hierarchy.
4. **Effective** — achieves the end goal for the user.

---

## 2. Responsiveness & Layout

### Adaptive Design

- Design **mobile-first**, then scale up to larger screens.
- Use a **fluid grid system** and flexible layouts.
- **Avoid fixed widths** — use relative units (`%`, `em`, `rem`).
- Identify target device types for your application. For internal tools, you may target a few specific devices. Do not create more breakpoints than necessary.

### Spacing & Layout

- Maintain **uniform spacing** across screen sizes.
- Use a **consistent grid system** to structure content.
- **Single column** for mobile, possibly 2 columns for tablet.
- Margins and padding must be **proportional to the viewport**.

---

## 3. Navigation & Usability

- Keep navigation **intuitive and easily accessible**.
- Use standard mobile-friendly patterns: **bottom navigation** or **hamburger menus**.
- Touch targets must be at minimum **44×44px**.
- Prefer **field focus** and **radio buttons** over dropdowns (unless the options list is long).
- Date pickers are **especially important** on mobile.

---

## 4. Performance

### Optimized Content Loading

- Implement **lazy loading** for images and components.
- Prioritize **essential content first** to improve perceived performance.
- Test on target devices as early as possible.

### Efficient Rendering

- Reduce unnecessary **re-renders** through optimized state management.
- Avoid excessive animations on lower-end devices.

### Optimized Media & Assets

- Use **responsive images** and modern formats (e.g., **WebP**).
- **Compress assets** and optimize image delivery for different screen sizes.

### Adaptive Pagination & Content

- Adjust content density dynamically for readability on small screens.
- Use **adaptive pagination** or **infinite scrolling** where appropriate.

---

## 5. Gestures & Feedback

- Support intuitive gestures where applicable (swipe, pinch-to-zoom).
- Provide **visual feedback** on user interactions (button presses, input focus).
- Use **progress indicators** for long forms on mobile. Consider jump-to-field navigation as an alternative.

---

## 6. Accessibility (A11y) Compliance

### Keyboard & Screen Reader Support

- All elements must be **navigable via keyboard and screen readers**.
- Use **semantic HTML** and **ARIA attributes**.

### Color Contrast & Readability

- Follow **WCAG guidelines** for sufficient color contrast.
- Ensure text is legible across different lighting conditions and screen resolutions.

### Form Elements & Labels

- **Always associate labels with inputs**.
- Use **accessible error messages** and hints to guide users.

### References

- [Mobile Accessibility — MDN](https://developer.mozilla.org/en-US/docs/Learn/Accessibility/Mobile)
- [Responsive UI — Material Design](https://m3.material.io/)

---

## 7. Theming & Components

### Consistent UI Components

- Use a **standard component library** or design system (e.g., **MUI / Material UI**).
- Maintain consistency in **typography, colors, and UI patterns**.

### Scalable Design Tokens

- Define scalable **design tokens** for colors, spacing, and typography.
- Support **light and dark mode** preferences.

---

## 8. Error Handling & Feedback

### Notifications

- Provide **clear, non-intrusive notifications** for system updates or errors.
- Use **snack bars or toasts** for temporary messages — avoid modals for transient feedback.

### Loading States

- Use **loading indicators** or **skeleton screens** to prevent UI flicker.
- Provide **progress feedback** for operations that take time to complete.

---

## Further Reading

- [A Comprehensive Guide To Mobile App Design — Smashing Magazine](https://www.smashingmagazine.com/2018/02/comprehensive-guide-to-mobile-app-design/)
- [Material UI Documentation](https://mui.com/)
- [Mobile Accessibility — MDN](https://developer.mozilla.org/en-US/docs/Learn/Accessibility/Mobile)

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |

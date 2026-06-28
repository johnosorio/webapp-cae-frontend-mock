---
name: Ontime CAE Logic
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#43474f'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#737780'
  outline-variant: '#c3c6d0'
  surface-tint: '#3e5f90'
  primary: '#001836'
  on-primary: '#ffffff'
  primary-container: '#002d5b'
  on-primary-container: '#7696ca'
  inverse-primary: '#a7c8ff'
  secondary: '#505f76'
  on-secondary: '#ffffff'
  secondary-container: '#d0e1fb'
  on-secondary-container: '#54647a'
  tertiary: '#300e00'
  on-tertiary: '#ffffff'
  tertiary-container: '#501e01'
  on-tertiary-container: '#ce825b'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d5e3ff'
  primary-fixed-dim: '#a7c8ff'
  on-primary-fixed: '#001b3c'
  on-primary-fixed-variant: '#254776'
  secondary-fixed: '#d3e4fe'
  secondary-fixed-dim: '#b7c8e1'
  on-secondary-fixed: '#0b1c30'
  on-secondary-fixed-variant: '#38485d'
  tertiary-fixed: '#ffdbcb'
  tertiary-fixed-dim: '#ffb692'
  on-tertiary-fixed: '#341100'
  on-tertiary-fixed-variant: '#713716'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  tabular-nums:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  container-max: 1440px
  sidebar-width: 260px
---

## Brand & Style
The design system is engineered for the high-stakes environment of Corporate Activity Coordination (CAE). The brand personality is rooted in **Reliability, Compliance, and Efficiency**. It serves a professional user base—logistics managers, safety officers, and external contractors—who require high data density without cognitive overload.

The aesthetic follows a **Corporate / Modern** approach with a heavy emphasis on **Systematic Minimalism**. Every visual element is functional; there is no decoration without purpose. The UI communicates authority and trust through a structured grid, balanced whitespace, and a rigorous adherence to state-driven color logic. It is designed to feel like a high-performance tool rather than a consumer app.

## Colors
The color palette is strictly governed by functional utility.
- **Primary (Deep Blue):** Used for navigation, primary actions, and brand identification. It reinforces stability.
- **Secondary (Slate Grey):** Used for supporting text and iconograpy to prevent visual fatigue.
- **Surface Neutrals:** A range of cool-toned greys (`#F8FAFC` to `#E2E8F0`) differentiate content areas and table headers.
- **Compliance States:** These are the only high-saturation colors allowed. 
  - **Success Green:** Indicates "Approved" documentation or safe status.
  - **Warning Orange:** Indicates "Pending Expiry" or "In Review".
  - **Danger Red:** Indicates "Expired," "Denied," or "Critical Action Required."

## Typography
The design system utilizes **Inter** for its exceptional legibility in data-heavy environments. The hierarchy is designed to make scanning rows of information effortless.
- **Numerical Data:** Use `tabular-nums` for all table values, dates, and IDs to ensure vertical alignment and quick comparison.
- **Labels:** Small caps or bolded uppercase labels are used for table headers and form field captions to distinguish them from user input.
- **Mobile Scaling:** Headlines scale down by a factor of 0.85 on mobile devices, while body text remains at 14px to maintain readability.

## Layout & Spacing
The layout follows a **Fixed Grid** philosophy for the main content area, anchored by a persistent **Side Navigation**.
- **Desktop:** A 12-column grid with 24px gutters. The sidebar is fixed at 260px.
- **Tablet:** The sidebar collapses into an icon-only rail (72px) or a hamburger menu. Content uses a 6-column grid.
- **Mobile:** A single-column flow with 16px side margins.
- **Spacing Rhythm:** An 8px base unit (with a 4px half-step for tight components) ensures consistency across padding, margins, and component heights.

## Elevation & Depth
Depth is created through **Tonal Layers** rather than shadows. This maintains a clean, "flat" corporate feel that focuses on information hierarchy.
- **Level 0 (Background):** `#F8FAFC` (White-Grey).
- **Level 1 (Cards/Tables):** Pure `#FFFFFF` with a 1px border in `#E2E8F0`. 
- **Level 2 (Modals/Popovers):** Pure `#FFFFFF` with a soft ambient shadow (0px 4px 20px rgba(0, 0, 0, 0.08)) to indicate temporary interaction.
- **Interaction:** Hover states on table rows use a subtle tint of the primary color (`#F1F5F9`) to provide feedback without visual noise.

## Shapes
This design system uses **Soft** geometry. 
- A standard **4px (0.25rem)** radius is applied to buttons, input fields, and status badges.
- Large containers like cards or dashboard panels may use **8px (0.5rem)** to subtly soften the interface while maintaining a professional, structured edge.
- Icons should follow a consistent 2px stroke weight with slight rounding on corners to match the UI elements.

## Components
- **Data Tables:** The core of the portal. Use sticky headers, zebra striping (subtle), and a fixed height for rows (48px for standard, 40px for compact views).
- **Status Badges:** Small, high-contrast pills. Use a background tint (10% opacity) of the state color with a 100% opacity text color for maximum legibility.
- **Buttons:** 
  - *Primary:* Solid Deep Blue with white text.
  - *Secondary:* Transparent with a Grey border.
  - *Action:* All caps bold text for "Review" or "Upload" triggers within rows.
- **Input Fields:** Rectangular with a 1px border. Focus state is indicated by a 2px Deep Blue border and a soft glow.
- **Side Navigation:** Vertical list with clear active states (Deep Blue left-accent bar). Group items logically (Dashboard, Contractors, Vehicles, Documentation, Reports).
- **Progress Indicators:** Linear bars used for document verification progress (e.g., "75% of documents approved").
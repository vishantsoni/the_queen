---
name: "Aurelia Atelier"
description: "Warm luxury beauty salon design system with ivory surfaces, deep charcoal typography, and soft rose-gold accents."
---

## Overview

Aurelia Atelier embodies quiet, editorial luxury for a modern Indian beauty and bridal salon. The interface pairs generous warm-ivory breathing room with crisp white cards, refined hairline borders, and soft rose-gold accents that feel calm, tactile, and trustworthy.

## Colors

The palette preserves the exact warm-luxury brand colors—Warm Ivory (`#FAF8F5`) for the canvas, Crisp White (`#FFFFFF`) for elevated cards, Warm Sand (`#EAE4DC`) for subtle borders, Deep Charcoal (`#1E1E1E`) for primary text and dark CTAs, Soft Rose Gold (`#C59D7C`) for luxury accents, and Botanical Emerald (`#2E7D5B`) for verified and success states. Companion tonal steps support muted text, tinted badges, and hover states while maintaining WCAG AA contrast.

- **Primary (`#1E1E1E`):** Deep charcoal for primary editorial actions and high-contrast focal buttons, paired with `#FFFFFF`.
- **Accent / Rose Gold (`#C59D7C`):** Soft champagne rose gold for luxury highlights, active indicators, and warm accents, paired with `#1E1E1E` text or `#78583B` (`accent-text`) when used as text on light surfaces.
- **Surfaces:** Warm Ivory (`#FAF8F5`) background, `#FFFFFF` card surfaces, `#F6F0E8` (`surface-container`) for soft inset panels, and `#EAE4DC` (`outline-variant`) for 1px borders.
- **Semantic:** `#2E7D5B` (`success`) for verified visit badges and booking confirmations, paired with `#F4FFF6` (`success-container`) and `#005236` (`on-success-container`).

```yaml
colors:
  rose-gold: "#C59D7C"
  warm-ivory: "#FAF8F5"
  warm-border: "#EAE4DC"
  deep-charcoal: "#1E1E1E"
  matte-black: "#121212"
  crisp-ivory: "#FAF9F6"
  royal-border: "#E8E2D5"
  antique-gold: "#B8934A"
  champagne-gold: "#D4B572"
  royal-text: "#1A1A1A"
  ivory-text: "#F5F2EB"
  warning: "#C87D20"
  on-warning: "#282828"
  warning-container: "#FFF4E5"
  on-warning-container: "#7A4500"
  accent: "#C59D7C"
  on-accent: "#1E1E1E"
  accent-container: "#FFEEE2"
  on-accent-container: "#452A12"
  accent-text: "#78583B"
  success: "#2E7D5B"
  on-success: "#FFFFFF"
  success-container: "#F4FFF6"
  on-success-container: "#005236"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#410002"
  light:
    primary: "#1E1E1E"
    on-primary: "#FFFFFF"
    primary-container: "#FFEEE2"
    on-primary-container: "#2C1602"
    secondary: "#78583B"
    on-secondary: "#FFFFFF"
    secondary-container: "#F6DECD"
    on-secondary-container: "#25190E"
    surface: "#FAF8F5"
    surface-card: "#FFFFFF"
    surface-container-low: "#FEFCF9"
    surface-container: "#F6F0E8"
    surface-container-high: "#EAE4DC"
    on-surface: "#1E1E1E"
    on-surface-variant: "#5E5E5C"
    outline: "#949089"
    outline-variant: "#EAE4DC"
```

## Typography

Editorial serif headings in **Playfair Display** and **Cinzel** create poise and royal warmth, while **Plus Jakarta Sans** keeps navigation, service descriptions, tabular `₹` pricing, durations, and booking summaries effortless to scan.

```yaml
typography:
  royal-display:
    fontFamily: "Cinzel"
    fontSize: 44px
    fontWeight: 600
    lineHeight: 52px
    letterSpacing: 0.5px
  royal-display-mobile:
    fontFamily: "Cinzel"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: 0.25px
  royal-headline:
    fontFamily: "Cinzel"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: 0.25px
  royal-subhead:
    fontFamily: "Cinzel"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0.25px
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 52px
    fontWeight: 600
    lineHeight: 60px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
  headline-md:
    fontFamily: "Playfair Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
  headline-sm:
    fontFamily: "Playfair Display"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
  body-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  label-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
```

## Layout & Spacing

Desktop-first `1440px` responsive layout with a centered `max-w-7xl` (`1280px`) content container and generous `px-8` (`32px`) horizontal gutters. Sections breathe with `64px`–`80px` vertical rhythm, while card internals use `24px` padding and `16px`–`24px` grid gaps on an `8px` base unit.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 32px
```

## Elevation & Depth

Hierarchy relies on tonal contrast (`#FFFFFF` cards resting on `#FAF8F5` warm ivory) paired with crisp `1px` `#EAE4DC` borders and ultra-soft ambient warm shadows (`shadow-sm` / `shadow-md`) rather than heavy drop shadows. Sticky booking summaries and modals use slightly elevated soft shadows.

## Shapes

Consistent `12px` (`rounded-md` / `rounded-xl`) corners across cards, booking summary panels, inputs, and buttons, with `9999px` (`rounded-full`) reserved for category filter chips, verified badges, and avatar frames.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are calm and unhurried: `150ms` ease-out for button hover, tab selection, and card border highlights; `250ms` cubic-bezier(0.2, 0, 0, 1) for modal reveals and step transitions.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, refined, and reassuring—like a senior salon concierge. Avoid clinical jargon or loud promotional hype.
- **Capitalisation:** Title Case for headings, navigation links, and service/package names; Sentence case for descriptions and helper text.
- **Currency & Units:** All prices use `₹` with Indian comma formatting (`₹4,500`, `₹24,999`) and `tabular-nums`. Durations use `min` or `hrs` (`45 min`, `2 hrs`).
- **Button labels:** Clear verb phrases (`Book Appointment`, `Book Package`, `Add +`, `Confirm Booking`, `Publish Review`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

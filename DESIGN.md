---
version: alpha
name: WRC Comedy Web
description: Web design system for the West River Comedy public site and demo flows.

colors:
  background: "#080808"
  surface: "#1C1C1E"
  surface-elevated: "#282626"
  primary: "#F64E1D"
  secondary: "#FFC626"
  text-primary: "#FFFFFF"
  text-secondary: "#8F8F8F"
  divider: "#2A2A2A"

typography:
  title:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 3rem
    fontWeight: "900"
    usage: Hero and major page headings
  headline:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 1.5rem
    fontWeight: "800"
    usage: Section headings and card titles
  body:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 1rem
    fontWeight: "400"
    usage: Body copy and descriptions
  caption:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 0.75rem
    fontWeight: "700"
    usage: Labels, metadata, badges

spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px

rounded:
  sm: 8px
  md: 8px
  lg: 16px

components:
  primary-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.sm}"
  surface-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    borderColor: "{colors.divider}"
    rounded: "{rounded.sm}"
  demo-banner:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.background}"
    rounded: "{rounded.sm}"
---

# WRC Comedy Web Design System

## Overview

The WRC Comedy web surface should feel like a working comedy club product, not a generic landing page. The core visual language is dark room lighting, high-contrast type, WRC orange-red calls to action, and gold accents for emphasis. The native companion design source lives at [wrcapp/DESIGN.md](wrcapp/DESIGN.md); this file adapts those tokens for the Next.js web app.

## Colors

| Token | Hex | Usage |
| --- | --- | --- |
| `colors.background` | `#080808` | Default page background and room-dark sections |
| `colors.surface` | `#1C1C1E` | Cards, form fields, phone mock surfaces |
| `colors.surface-elevated` | `#282626` | Raised panels, modals, elevated rows |
| `colors.primary` | `#F64E1D` | Primary actions and selected states |
| `colors.secondary` | `#FFC626` | Highlights, badges, demo notices |
| `colors.text-primary` | `#FFFFFF` | Primary text on dark surfaces |
| `colors.text-secondary` | `#8F8F8F` | Metadata and secondary labels |
| `colors.divider` | `#2A2A2A` | Separators and quiet borders |

## Typography

Use the Inter/system stack already configured in `styles/globals.css`. Large headings can be heavy and condensed by layout, but compact controls should stay readable and avoid oversized marketing type inside tool surfaces.

## Layout

Use the 4px spacing base with common increments of 8, 16, 24, 32, and 48px. Keep page sections full-width and constrain inner content to the established `max-w-6xl` rhythm.

## Elevation

Prefer color-based elevation over decorative shadows: background, surface, then surface-elevated. Photo-led hero areas can use overlays, but operational flows should remain quiet and scannable.

## Shapes

Use 8px radius for buttons, inputs, cards, and repeated items. Larger radius is reserved for phone mockups or immersive framed previews that intentionally depart from the standard component system.

## Components

Primary buttons use WRC primary with white text. Demo/status banners use secondary with dark text. Cards use surface colors on dark pages or restrained white/light surfaces only where the existing public marketing layout requires contrast.

## Do's And Don'ts

Do use real WRC imagery when showing the venue, performers, or app context. Do keep phone-light and live-room etiquette surfaces dark. Do not introduce a separate color palette, soft pastel treatment, or generic gradient-heavy landing style.

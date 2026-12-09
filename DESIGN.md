# AUS One Stop Scheduler — Design System (`DESIGN.md`)

## Visual Direction
An editorial, utilitarian desk tool built for university operations—inspired by printed academic timetables and AUS One Stop's terracotta-and-charcoal identity. No SaaS marketing fluff, no purple gradients, no glassmorphism, no decorative emojis.

## Color Palette
- **Signature Accent (Terracotta)**: `#C85A3F`
- **Accent Dark (Hover / Active Border)**: `#A3422B`
- **Accent Tint (Selected Cells / Highlights)**: `#F6E7E2`
- **Canvas (Warm Paper)**: `#F7F4EF`
- **Surface (Crisp Sheet)**: `#FFFFFF`
- **Primary Ink (Charcoal)**: `#1E1D1B`
- **Secondary Ink**: `#5C574F`
- **Border (Hairline)**: `#D9D2C7`
- **Status — Covered / Balanced**: `#2B6E4A` (tint `#E8F3EC`)
- **Status — Soft Warning (1 Person / Variance)**: `#B5721A` (tint `#FDF3E3`)
- **Status — Conflict / Error**: `#B42318` (tint `#FCECEB`)

## Typography
- **Headings**: `Space Grotesk` (weights 600, 700)
- **Body / UI**: `DM Sans` (weights 400, 500, 600)
- **Data / Time Slots / AUS IDs / Hours**: `IBM Plex Mono` (weights 400, 500, 600)

## Layout & Surface Rules
- **Radius**: Crisp `4px` on buttons/inputs, `6px` on panels and modals.
- **Hierarchy**: Persistent top bar with One Stop logo, 4-step workflow navigation (`1. Guide & Setup`, `2. Team & Availability`, `3. Schedules`, `4. Hours & Export`), and quick Save/Load actions.
- **Tables & Grids**: High-legibility timetable cells with clear hover states, `cursor: pointer` on all interactive controls, and responsive horizontal scrolling on narrow screens.

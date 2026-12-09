# AUS One Stop Scheduler — Head Instructions & Backup Guide

Welcome to the **AUS One Stop Shift Scheduler**. This app is a **100% client-side** React web application built to help the Head of AUS One Stop create, adjust, and export the **Orientation Week** and **Week of Welcome** schedules—with zero backend, zero login, and zero maintenance.

---

## 1. How to Run the App

Open a terminal inside the `scheduler-app` folder and run:

```bash
bun install
bun run dev
```

*(If you use Node.js instead of Bun, `npm install` and `npm run dev` also work.)*

To build a static version for hosting (GitHub Pages, Netlify, Vercel, or local preview):

```bash
bun run build
```

---

## 2. Step-by-Step Workflow for the Head

### Step 1 — Guide & Setup
1. Set the **Semester Label** (e.g., `Fall 2026`), **Orientation Week dates** (Mon–Thu), and **Week of Welcome dates** (Mon–Thu).
2. Keep the **Target People Per Shift** at `2` (soft minimum: the app will aim for 2 people per shift, warn you if only 1 is available, and never block you).

### Step 2 — Team & Availability (2 Input Methods)
Every member is saved by **Name** and **AUS ID** (e.g., `b00090001`). Because students often send blurry or inconsistent screenshots, **raw unformatted schedule dumps are not accepted**. Use either of these two methods:

1. **Interactive Time-Block Grid (Recommended for blurry screenshots)**
   - Add each member with their **Name** and **AUS ID**.
   - Click their busy **Week of Welcome** class blocks (1h 15m AUS slots: `8:00–9:15`, `9:30–10:45`, `11:00–12:15`, `12:30–1:45`, `2:00–3:15`, `3:30–4:45`).
   - Optionally switch to **Orientation Week (1h slots)** to mark any training/personal unavailability or set a **Max Hours Cap** (e.g., `3` hours if someone is only available part of the week).
   - Add any one-off restrictions in **Notes** (e.g., *"Thu Aug 27: cannot stay till 5 PM"*).

2. **Structured CSV Upload or Paste**
   - Download the sample CSV template from the **Guide & Setup** tab.
   - Format your CSV with exact columns:
     ```csv
     Name,AUS_ID,Day,Start,End,Notes
     Marina,b00090004,Mon,09:30,10:45,Class Piano I
     Suhaib,b00090002,Tue,09:30,10:45,Programming Languages
     ```
   - Upload or paste it in **Team & Availability → CSV Import**.

### Step 3 — Generate & Edit Schedules
1. Click **Auto-Fill Fair Schedule** for **Orientation Week** (1-hour slots, automatically grouped back-to-back up to 3 consecutive hours where possible) and **Week of Welcome** (1h 15m class-aligned slots).
2. **Swapping Shifts**: Click **Swap Two Shifts**, then click any two cells to exchange their assigned teams.
3. **Sick / Emergency Covers (Unbalanced Overrides)**:
   - Click any shift cell to open the override modal.
   - Remove the sick member and assign an available cover.
   - You do **not** need to give the sick member payback hours—the app allows unbalanced hours (e.g., 1 hr vs. 3 hrs) and updates the live sidebar automatically.

### Step 4 — Overtime, Extra Helpers & Split Export
1. In **4. Hours & Export**, enter any manual **Overtime (OT)** for members.
2. Add any **Extra / Guest Helpers** (non-One Stop students who helped out) with their **Name, AUS ID, Hours, and OT**.
3. Click **Download Split ZIP (Head/ + Members/)**. This downloads a single `.zip` file containing two separate folders:
   - **`Members/`** → Clean PDF & Excel schedules with **Names only** (NO hours, NO OT, NO AUS IDs). Share this folder with the team.
   - **`Head/`** → Full PDF & Excel schedules **with AUS IDs, Hours, OT, Extra Helpers, and 2-Week Totals**, plus the **`AUS_OneStop_Workspace_*.json`** backup file.

---

## 3. Backup Precautions (IMPORTANT!)

Because this app has **no database or cloud server**, your work is stored only in your browser's `localStorage` until you export it. **Follow these precautions so you never lose your schedules:**

1. **Always Download the `.json` Workspace Backup**:
   - Browser `localStorage` is wiped if you clear browser data, switch browsers, use Incognito/Private mode, or switch laptops.
   - Click **Save JSON** in the top-right bar (or download the **Split ZIP**) after every editing session and save the `.json` file to your OneDrive / Google Drive / USB.
2. **How to Resume Editing Later (3 Ways)**:
   - Open the app on any computer and click **Resume Saved File** (in Tab 1 or Tab 4).
   - You can upload:
     - The **`AUS_OneStop_Workspace_*.json`** file (fastest & recommended), **OR**
     - The **`Head/` Excel (`.xlsx`)** file exported by this app (it contains a hidden `_WorkspaceData` sheet), **OR**
     - The **`Head/` PDF (`.pdf`)** file exported by this app (it embeds the workspace state in its PDF metadata).
   - *Note*: Do **not** edit the `_WorkspaceData` sheet in Excel or re-save the Head PDF in another PDF editor if you plan to re-import it—always keep the `.json` file as your primary master backup.
3. **Privacy Check Before Sharing**:
   - Never send files from the **`Head/`** folder to regular team members—only share files from the **`Members/`** folder so AUS IDs, hours, and OT remain private to the Head and AUS administration.

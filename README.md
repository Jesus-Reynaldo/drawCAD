# drawCAD

A precision 2D CAD editor that runs entirely in your browser. No installation required. Draw lines, arcs, circles, polylines, ellipses and rectangles on an infinite canvas with object snapping, a full layer system, and export to DXF (AutoCAD R12) and PDF.

---

## Quick Start

> **Prerequisites:** [Node.js 20+](https://nodejs.org/) and [pnpm 9+](https://pnpm.io/installation)

```bash
# 1. Clone the repository
git clone <repo-url>
cd draw_cad

# 2. Install dependencies
pnpm install

# 3. Set up environment variables
cp .env.example .env.local
#    → open .env.local and fill in your values (see Environment Variables below)

# 4. Generate the Prisma client
pnpm prisma generate

# 5. Run database migrations
pnpm prisma migrate dev --name init

# 6. Start the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) — the app is ready.

> **No database?** Steps 4 and 5 are optional if you only need local storage.
> The editor works fully offline using `localStorage`. OAuth and cloud sync require the full setup.

---

## Installation — Step by Step

### 1. Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | 20 or later | https://nodejs.org/ |
| pnpm | 9 or later | `npm install -g pnpm` |
| Git | any | https://git-scm.com/ |
| PostgreSQL | 14+ (optional) | https://neon.tech (recommended) |

### 2. Clone & install

```bash
git clone <repo-url>
cd draw_cad
pnpm install
```

### 3. Environment variables

Create `.env.local` in the project root:

```env
# ── Database (PostgreSQL) ──────────────────────────────────────────────────
# Neon serverless example:
DATABASE_URL="postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"

# ── NextAuth ──────────────────────────────────────────────────────────────
AUTH_SECRET="a-random-string-at-least-32-characters-long"
AUTH_URL="http://localhost:3000"

# ── GitHub OAuth ──────────────────────────────────────────────────────────
# Create an app at https://github.com/settings/developers
# Callback URL: http://localhost:3000/api/auth/callback/github
AUTH_GITHUB_ID="your-github-client-id"
AUTH_GITHUB_SECRET="your-github-client-secret"

# ── Google OAuth ──────────────────────────────────────────────────────────
# Create credentials at https://console.cloud.google.com/apis/credentials
# Callback URL: http://localhost:3000/api/auth/callback/google
AUTH_GOOGLE_ID="your-google-client-id"
AUTH_GOOGLE_SECRET="your-google-client-secret"
```

### 4. Database setup (optional)

```bash
# Generate Prisma client from schema
pnpm prisma generate

# Apply migrations (creates tables in your database)
pnpm prisma migrate dev --name init

# (Optional) Open Prisma Studio to inspect data
pnpm prisma studio
```

The schema creates three tables: `User`, `Project`, and `ProjectVersion`.

### 5. Run

```bash
# Development (with hot reload)
pnpm dev

# Production build
pnpm build
pnpm start
```

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [User Manual](#user-manual)
  - [Navigation](#navigation)
  - [Drawing Tools](#drawing-tools)
  - [Modify Tools](#modify-tools)
  - [Edit Tools](#edit-tools)
  - [Actions](#actions)
  - [Object Snapping](#object-snapping)
  - [Selection](#selection)
  - [Layers](#layers)
  - [Viewport Controls](#viewport-controls)
  - [Keyboard Shortcuts](#keyboard-shortcuts)
  - [Import & Export](#import--export)
  - [Projects](#projects)
- [Architecture](#architecture)

---

## Features

| Category | Details |
|---|---|
| **Draw** | Line, Polyline, Circle, Arc, Rectangle, Ellipse |
| **Modify** | Move, Copy, Rotate, Scale, Mirror, Array (Rectangular & Polar), Align |
| **Edit** | Erase, Offset, Fillet, Trim, Extend, Explode, Join |
| **Snapping** | Endpoint, Midpoint, Center, Intersection |
| **Modes** | Ortho (F8), Snap Grid (F9), Grid display (F7) |
| **Layers** | Create, rename, toggle visibility, lock, color per layer |
| **Clipboard** | Cut, Copy, Paste (offset on paste) |
| **Undo/Redo** | Full history stack |
| **Export** | DXF (AutoCAD R12), PDF |
| **Import** | DXF files |
| **Storage** | Projects saved locally in `localStorage`; optional cloud persistence via PostgreSQL |
| **Auth** | GitHub and Google OAuth via NextAuth v5 |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript 5 (strict mode) |
| UI | React 19 |
| Styling | Tailwind CSS v4 |
| State | Zustand v5 |
| Auth | NextAuth v5 (GitHub, Google) |
| Database | PostgreSQL via Prisma 7 + Neon serverless driver |
| Export | jsPDF (PDF), custom DXF generator (AutoCAD R12) |
| Fonts | DM Sans, DM Mono, Syne (via `next/font/google`) |

---

## Project Structure

```
draw_cad/
├── app/                          # Next.js routing — thin shells only
│   ├── page.tsx                  # Landing page (Server Component)
│   ├── dashboard/page.tsx        # Project list
│   ├── editor/                   # CAD editor route
│   │   ├── page.tsx
│   │   └── EditorClientWrapper.tsx
│   ├── api/
│   │   ├── auth/[...nextauth]/   # NextAuth handler
│   │   └── projects/[id]/        # REST endpoint for cloud projects
│   ├── layout.tsx
│   └── globals.css
│
├── features/                     # Domain modules (Screaming Architecture)
│   ├── editor/                   # CAD editor UI
│   │   ├── components/           # CADEngine, Canvas, Toolbar, TopBar, LayerPanel…
│   │   └── hooks/                # useEditorSave, useEditorClipboard, useEditorIO
│   ├── drawing/                  # CAD geometry engine
│   │   ├── commands/
│   │   │   ├── draw/             # DrawLineCommand, DrawCircleCommand…
│   │   │   ├── modify/           # TrimCommand, OffsetCommand, FilletCommand…
│   │   │   └── transform/        # TransformCommands, ArrayCommand, AlignCommand
│   │   └── geometry/             # entities, math-utils, snapping, hit-test, transform
│   ├── projects/                 # Project management
│   │   ├── actions/              # Server Actions (create, delete, getOrCreate)
│   │   ├── components/           # ProjectGrid, ProjectCard, NewProjectForm, EmptyState
│   │   └── storage/              # localStorage persistence helpers
│   ├── io/                       # Import / Export
│   │   ├── dxf/                  # parseDXF, exportDXF (AutoCAD R12)
│   │   └── pdf/                  # exportPDF, renderToCanvas
│   └── marketing/
│       └── components/           # CADDecoration (landing page SVG)
│
├── store/                        # Zustand global state
│   ├── drawing/                  # useEntityStore, useLayerStore, useToolStore…
│   └── project/                  # useProjectStore, useProjectListStore, useSettingsStore
│
├── infrastructure/
│   └── db/prisma.ts              # Prisma client singleton
│
├── shared/
│   ├── components/Logo.tsx       # Reusable wordmark
│   └── types/next-auth.d.ts      # Session type augmentation
│
├── prisma/
│   └── schema.prisma             # User, Project, ProjectVersion models
│
├── auth.ts                       # NextAuth configuration
└── proxy.ts                      # Next.js 16 proxy (auth guard)
```

---

## User Manual

### Navigation

| Action | How |
|---|---|
| **Pan** | Middle-mouse drag  ·  Hold `Space` + left-drag |
| **Zoom in / out** | Mouse wheel |
| **Zoom to fit** | Double-click middle mouse button |
| **Reset view** | Press `Home` |

---

### Drawing Tools

Activate tools from the **left toolbar** or with the keyboard shortcut shown next to each tool.

#### Line — `L`
Click to set the **start point**, click again to set the **end point**. Continue clicking to chain lines. Press `Esc` to finish.

#### Polyline — `P`
Click to add vertices one by one. Press `Enter` or **right-click** to close the polyline. Press `Esc` to cancel.

#### Circle — `C`
Click to set the **center**, then click again to define the **radius**.

#### Arc — `A`
Three-click workflow: **start point** → **point on arc** → **end point**.

#### Rectangle — `R`
Click the **first corner**, then click the **opposite corner**.

#### Ellipse — `Y`
Click the **center**, then click to set the **X-axis radius**, then click to set the **Y-axis radius**.

---

### Modify Tools

These tools transform existing entities. Select entities first (or the tool will prompt you to select), then activate.

#### Move — `M`
Pick a **base point**, then pick the **destination point**. The selection moves by the vector between the two points.

#### Copy — `D`
Same workflow as Move but leaves the original in place.

#### Rotate — `G`
Pick the **rotation center**, then pick an **angle point**. The angle between the base direction and your pick point determines the rotation.

#### Scale — `K`
Pick the **base point**, pick a **reference length** endpoint, then pick the **target length** endpoint. The ratio defines the scale factor.

#### Mirror — `N`
Pick two points that define the **mirror axis**. The selection is reflected across that axis.

#### Array — `Q`

Opens the **Array Dialog**:

- **Rectangular Array**: set rows, columns, row spacing, and column spacing. Preview updates live on the canvas.
- **Polar Array**: set the number of copies and the total fill angle. The center is computed from the selection's centroid.

Click **Create Array** to confirm or **Cancel** to abort.

#### Align — `I`
Aligns a selection to a target position using two point pairs:
1. Pick **source point 1** on the object
2. Pick **target point 1** on the destination
3. Pick **source point 2** on the object
4. Pick **target point 2** on the destination

Hold `Shift` on the last pick to scale the object proportionally.

---

### Edit Tools

#### Erase — `E`
Click individual entities to delete them. Press `Esc` to exit.

#### Offset — `O`
Click the entity to offset, then click on the side where you want the copy. Parallel lines and concentric circles are created at an equal distance.

#### Fillet — `F`
Click the **first line**, then the **second line**. Rounds the corner between two intersecting lines with a smooth arc.

#### Trim — `T`
Click the **segment** of a line you want to remove. Segments are determined by intersections with other entities.

#### Extend — `X`
Click the **end** of a line to extend it to the nearest intersecting entity.

---

### Actions

Located at the bottom of the toolbar. Available when at least one entity is selected.

#### Explode — `\`
Breaks a **Polyline** into individual **Line** segments.

#### Join — `J`
Connects adjacent co-linear or end-to-end **Lines** into a single **Polyline**.

---

### Object Snapping

The snapping engine activates automatically when your cursor is near a snap point. A colored indicator shows the snap type in the **status bar**.

| Snap Type | Color | Trigger |
|---|---|---|
| **Endpoint** | Green | Near the start or end of a line/arc |
| **Midpoint** | Yellow | Near the midpoint of any entity |
| **Center** | Orange | Near the center of a circle, arc, or ellipse |
| **Intersection** | Purple | Near where two entities cross |

**Snap Grid** (`F9`) snaps the cursor to a regular grid defined by the current scale.
**Ortho mode** (`F8`) constrains movement to horizontal or vertical only.

---

### Selection

| Action | How |
|---|---|
| **Select one** | Click an entity in SELECT mode (`V`) |
| **Window selection** | Drag left-to-right — selects entities fully inside the box |
| **Crossing selection** | Drag right-to-left — selects entities that touch the box |
| **Select all** | `Ctrl + A` |
| **Deselect** | Click on empty canvas |
| **Context menu** | Right-click with SELECT tool active (no pending points) |

---

### Layers

The **Layer Panel** is on the right side of the editor.

| Action | How |
|---|---|
| **Add layer** | Click `+` in the panel header |
| **Set active layer** | Click any layer row |
| **Toggle visibility** | Click the eye icon (`◉` / `○`) on hover |
| **Toggle lock** | Click the lock icon (`■` / `□`) on hover — locked layers cannot be edited |
| **Delete layer** | Click `×` on hover (disabled if only one layer exists) |
| **Layer color** | Assigned automatically from a preset palette on creation |

New entities are drawn on the **active layer** (highlighted with a blue left border).

---

### Viewport Controls

The **Status Bar** (bottom of the editor) shows live information and mode toggles.

| Element | Description |
|---|---|
| **Tool chip** | Active tool name with color indicator |
| **F7 GRID** | Toggle grid overlay |
| **F8 ORTHO** | Toggle orthogonal movement constraint |
| **F9 SNAP** | Toggle snap-to-grid |
| **Snap indicator** | Shows current snap type (ENDPOINT / MIDPOINT / CENTER / INTERSECTION) |
| **Hint** | Context-sensitive instructions for the active tool |
| **Object count** | Total entities + selected count |
| **Scale** | Current drawing scale (e.g. 1:50) — changeable in the TopBar dropdown |
| **X / Y** | World coordinates of the cursor |
| **Z** | Zoom percentage |

---

### Keyboard Shortcuts

#### Global

| Key | Action |
|---|---|
| `Ctrl + Z` | Undo |
| `Ctrl + Y` | Redo |
| `Ctrl + S` | Save project |
| `Ctrl + A` | Select all entities |
| `Ctrl + C` | Copy selection |
| `Ctrl + X` | Cut selection |
| `Ctrl + V` | Paste (offset from original position) |
| `Delete` / `Backspace` | Delete selected entities |
| `Esc` | Cancel current operation / deselect |

#### Tools

| Key | Tool |
|---|---|
| `V` | Select |
| `L` | Line |
| `P` | Polyline |
| `C` | Circle |
| `A` | Arc |
| `R` | Rectangle |
| `Y` | Ellipse |
| `M` | Move |
| `D` | Copy |
| `G` | Rotate |
| `K` | Scale |
| `N` | Mirror |
| `Q` | Array |
| `I` | Align |
| `E` | Erase |
| `O` | Offset |
| `F` | Fillet |
| `T` | Trim |
| `X` | Extend |
| `\` | Explode |
| `J` | Join |

#### Drawing (while a tool is active)

| Key | Action |
|---|---|
| `Enter` | Confirm / close polyline |
| `Esc` | Cancel current tool / clear pending points |
| `F7` | Toggle grid |
| `F8` | Toggle ortho mode |
| `F9` | Toggle snap grid |

---

### Import & Export

All I/O controls are in the **TopBar** (top of the editor).

#### Export DXF
Generates an **AutoCAD R12 DXF** file containing all visible entities with their layer names and colors mapped to the AutoCAD Color Index (ACI). Click **Export** → **DXF**.

#### Export PDF
Opens the **Print Dialog** where you can configure paper size, orientation, and scale before generating a PDF via jsPDF. Click **Export** → **PDF**.

#### Import DXF
Click the **Import** button (↑ icon) and select a `.dxf` file. Supported entities: LINE, CIRCLE, ARC, LWPOLYLINE. Layers from the DXF are merged with existing layers by name.

---

### Projects

drawCAD stores projects in two ways:

#### Local storage (default)
Project metadata (name, dates) is stored in `localStorage` under the key `drawcad:projects`. Entity and layer data is stored separately as `drawcad:<id>:e` and `drawcad:<id>:l`.

Creating a project from the **Dashboard** (`/dashboard`) saves it locally immediately — no account required.

#### Cloud storage (optional)
When authenticated via GitHub or Google, projects can be synced to PostgreSQL through the REST API at `/api/projects/[id]`. The cloud schema supports full version history via `ProjectVersion`.

#### Dashboard actions

| Action | How |
|---|---|
| **Create project** | Type a name in the input field and press Enter or click **+ New Project** |
| **Open project** | Click **Open →** on any project card |
| **Delete project** | Hover the card and click `×` |
| **Open blank editor** | Click **Open Editor** in the header (no project attached) |

Saving from inside the editor (`Ctrl + S` or the **Save** button) writes to localStorage and updates the project's `updatedAt` timestamp.

---

## Architecture

drawCAD follows **Screaming Architecture** — the folder structure reflects business domains, not technical layers.

```
features/
  editor/     → "I am a CAD editor"
  drawing/    → "I am the CAD geometry engine"
  projects/   → "I manage drawing projects"
  io/         → "I import and export CAD files"
  marketing/  → "I am the landing page"
```

### State management

Eight Zustand stores are organized by domain:

| Store | Domain | Persisted |
|---|---|---|
| `useEntityStore` | All drawn entities + undo history | No |
| `useLayerStore` | Layer list + active layer | No |
| `useToolStore` | Active tool, pending points, snap result | No |
| `useViewportStore` | Camera transform (pan/zoom), cursor position | No |
| `useClipboardStore` | Clipboard entities | No |
| `useProjectStore` | Current project id/name, save status | No |
| `useProjectListStore` | All local project metadata | Yes (`localStorage`) |
| `useSettingsStore` | Drawing scale preference | Yes (`localStorage`) |

### CAD engine decomposition

The editor is split into focused layers:

```
CADEngine.tsx         ← layout shell, mounts hooks and sub-components
  ├── useEditorSave   ← load on mount, Ctrl+S, save status
  ├── useEditorClipboard ← copy / cut / paste
  ├── useEditorIO     ← DXF import/export, explode/join, array ops
  ├── TopBar          ← breadcrumb, undo/redo, scale, import, save, export
  ├── Toolbar         ← tool buttons + keyboard shortcut labels
  ├── Canvas          ← imperative WebGL/Canvas2D rendering
  ├── LayerPanel      ← layer CRUD
  └── StatusBar       ← cursor coords, mode toggles, hint text
```

### Geometry pipeline

```
User click → Canvas (screen coords)
           → Viewport transform (screen → world)
           → Snapping engine (world → snapped point)
           → Active command (DrawLineCommand, etc.)
           → Entity added to useEntityStore
           → Canvas re-renders (dirty flag)
```

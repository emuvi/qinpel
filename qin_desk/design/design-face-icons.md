# QinDesk `face-*` Icon Design System — LLM Authoring Guide

This document defines the exact visual, geometric, naming, and SVG construction principles of the **`face-*` icon collection** (`303+` icons in `qin_desk/design/`). Follow every rule in this specification when generating new `face-*.svg` icons so that new assets are visually indistinguishable from the existing library.

---

## 1. System Context & Asset Pipeline

Understanding how these SVGs are processed and displayed explains **why** every constraint below is strict:

1. **Master Source (`qin_desk/design/face-<name>.svg`)**: Vector master authored on a `32 × 32` coordinate grid.
2. **PNG Rasterization (`qin_desk/design/mkall-face.py`)**: Exported with Inkscape using:
   ```bash
   inkscape face-<name>.svg -C -d 192 --export-background-opacity=0 -o ../public/assets/face-<name>.png
   ```
   - `-d 192` (`2×` the standard `96 DPI` SVG user-unit resolution) rasterizes the `32 × 32` SVG into a **`64 × 64 px` transparent PNG**.
   - `-C` (`--export-area-page`) exports **strictly the `[0, 32] × [0, 32]` page box**. Any geometry or stroke extending `< 0` or `> 32` is **sliced flat**.
   - `--export-background-opacity=0` is required on Inkscape 1.2–1.4+ so clean SVG 1.1 files without `<sodipodi:namedview inkscape:pageopacity="0.0">` export with a transparent RGBA background instead of an opaque white page background. On Windows, `mkall-face.py` automatically prefers `inkscape.com` (the CLI wrapper).
3. **TypeScript Indexing (`qin_case/mk_assets.py`)**: Scans `qin_desk/public/assets/` and converts kebab-case filenames into `QinAsset` PascalCase enum members (e.g., `face-bell-disable.png` → `QinAsset.FaceBellDisable`).
4. **Runtime Display (`QinIcon`)**: Rendered as an `<img>` against light UI surfaces (`#f1f1f1` workspace background, `#ffffff` inputs/cards, hover/selection states). The default display size is **`20 × 20 px`** (`QinGrandeur.SMALL`), scaling down to `15 × 15 px` (`MICRO`) and up to `40 × 40 px` (`MEDIUM`) or `60 × 60 px` (`LARGE`). At `20 × 20 px`, `1` SVG unit equals **`0.625` CSS pixels**—bold wall thickness and generous negative space are essential for legibility.

---

## 2. Non-Negotiable Constraints (Quick Reference)

| Property | Required Value / Rule |
| :--- | :--- |
| **Filename** | `face-<kebab-case-name>.svg` (lowercase ASCII letters, digits, hyphens only) |
| **Canvas Dimensions** | `width="32" height="32" viewBox="0 0 32 32"` (unitless user units; never `mm` or `24×24`) |
| **Framing / Bleed** | **Full-bleed (`0` to `32`)** along the dominant axis (`width = 32`, `height = 32`, or both). **No outer padding/safe margin.** |
| **Alignment** | Geometrically centered on **`(16, 16)`** (`0.0` offset on both axes) |
| **Ink Color** | **`#180027`** (`rgb(24, 0, 39)`) exclusively — 100% monochrome across the entire collection |
| **Background & Holes** | Transparent (`fill="none"` on `<svg>`, cutouts via `fill-rule="evenodd"`). **Never** use `#ffffff` or `#f1f1f1` fills. |
| **Opacity** | `1` (solid) for all standard geometry; `0.5` only for inactive UI rows/panes; `0.2` only for spinner tracks |
| **Primary Line/Wall Weight** | **`3.0` – `3.56` units** (`3.2` canonical target) for standard icons |
| **Secondary / Dense Weight** | **`2.2` – `2.8` units** for multi-object icons; **`1.4` – `2.0` units** for fine interior details (never `< 1.1`) |
| **Minimum Clear Gap** | **`≥ 2.0` units** (`2.5` – `3.5` preferred) of transparent space between adjacent dark shapes |
| **Forbidden SVG Elements** | No `<text>`, `<image>`, `<filter>`, gradients, drop shadows, masks, external `<use>`, or dead `<style>` classes |

---

## 3. Naming & Taxonomy Conventions

Because `mk_assets.py` splits filenames on `-` to build the `QinAsset` TypeScript enum, follow the established naming grammar:

- **Prefix**: Always `face-` (distinguishes UI/domain icons from window chrome `frame-*` icons).
- **Framing Prefixes**:
  - Bare name (`face-select.svg`, `face-down-chevron-push.svg`, `face-quote.svg`): Unframed glyph.
  - `o-` (`face-o-select.svg`, `face-o-down-chevron-push.svg`, `face-o-quote.svg`): Glyph enclosed in a **circular** outline ring.
  - `r-` (`face-r-select.svg`, `face-r-down-chevron-push.svg`, `face-r-remove.svg`): Glyph enclosed in a **rounded-square** outline frame.
  - `h-` / `v-` (`face-h-scroll.svg`, `face-v-scroll.svg`, `face-v-between-space.svg`): Horizontal or vertical axis specialization.
- **State, Hierarchy & Family Suffixes**:
  - `-disable` (singular verb, **not** `-disabled` or `-off`): Muted/disabled state with a `45°` diagonal slash (e.g., `face-bell-disable.svg`, `face-camera-disable.svg`, `face-wifi-disable.svg`).
  - `-group` and `-subgroup`: Three-tier ERP/domain entity hierarchy (e.g., `face-product.svg` → `face-product-group.svg` → `face-product-subgroup.svg`; `face-people.svg` → `face-people-group.svg` → `face-people-subgroup.svg`).
  - `-2` (or `-alt`): Alternative metaphor for an existing icon (`face-trash-2.svg`, `face-search-2.svg`, `face-undo-2.svg`).
  - Semantic family suffixes: `-view` (`grid-view`, `month-view`, `split-view`), `-shape` (`circle-shape`, `hexagon-shape`), `-toolbar` (`top-toolbar`, `left-toolbar`), `-smile`, `-screen`, `-smartphone`.

---

## 4. Canvas Geometry & Full-Bleed Scaling Law

> **CRITICAL RULE FOR LLMs:** Standard 24×24 icon sets (Lucide, Feather, Heroicons, Material) leave a 2–3 unit empty margin around icons. **QinDesk `face-*` icons DO NOT.** External spacing is provided by `QinSkin` in the UI, so the SVG artwork itself **must expand edge-to-edge across `0..32`** on its primary dimension (`98.7%` of all existing icons touch `0` and `32` on at least one axis). Leaving a `2–4` unit margin makes an icon look ~25% too small next to the rest of the library.

### How Aspect Ratios Map to `[0, 32] × [0, 32]`

1. **Square / Circular / Diagonal Icons (`W ≈ H`)**:
   - Touch `0` and `32` on **both** axes (`x ∈ [0, 32]`, `y ∈ [0, 32]`).
   - *Examples*: `face-add.svg` (outer circle `R = 16`, center `(16, 16)`), `face-split-view.svg` (`32 × 32` rounded square), `face-business.svg` (`32 × 32` briefcase), `face-close.svg`.
2. **Tall Icons (`H > W`)**:
   - Span the full height **`y ∈ [0, 32]`** (`height = 32`), and center horizontally around `x = 16` (`min_x + max_x = 32`).
   - *Examples*: `face-bell.svg`, `face-calendar.svg` (`x ∈ [0.84, 31.16], y ∈ [0, 32]`), `face-file.svg`, `face-lock.svg`, `face-smartphone.svg`.
3. **Wide Icons (`W > H`)**:
   - Span the full width **`x ∈ [0, 32]`** (`width = 32`), and center vertically around `y = 16` (`min_y + max_y = 32`).
   - *Examples*: `face-camera.svg` (`x ∈ [0, 32], y ∈ [0.89, 31.11]`), `face-eye.svg`, `face-mail.svg`, `face-voicemail.svg`, `face-minus.svg`.
4. **Partial-State Sub-Glyphs (Only Exception)**:
   - If an icon represents a geometric slice or animation state of a `32 × 32` counterpart (e.g., `face-circle-half-shape.svg`, `face-spinner-alt.svg`, `face-unfold.svg`), keep it anchored to the full shape's `(16, 16)` coordinate frame rather than stretching the fragment to fill `32 × 32`.

### Centering & Boundary Safety
- **Exact Midpoint**: Center the bounding box on `(16, 16)`. Apply subtle optical shifts (`0.5–1.0` unit) only for directional triangles inside frames (such as play icons).
- **Hard Clipping**: Never place filled vertices outside `[0, 32]`, and if authoring with strokes, **always inset the stroke centerline by `stroke-width / 2`** so `centerline ± stroke-width / 2` stays strictly inside `[0, 32]`.

---

## 5. Color, Cutouts & Opacity Rules

1. **Single Ink Color (`#180027`)**:
   - Every visible shape across all icons uses `#180027`.
   - Never use `#000000`, grays, `currentColor`, or accent colors (even for error/confirm/delete icons—semantic coloring belongs to UI containers, not `face-*` glyphs).
2. **True Transparent Cutouts**:
   - Windows, rings, counters, and interior spaces must be **transparent holes** created via compound `<path>` subpaths (`fill-rule="evenodd" clip-rule="evenodd"`).
   - Never "erase" interiors by placing white (`#ffffff`) shapes on top.
3. **Restricted Opacity Usage**:
   - **97.7% of icons use `100%` solid opacity (`1`) exclusively.** Do not add decorative shading or two-tone fills to general objects or business icons.
   - Use `opacity="0.5"` on `#180027` **only** when contrasting inactive vs. active structural UI slots (e.g., unselected rows in `face-first-row.svg`, `face-last-row.svg`, `face-reorder.svg`, or the calendar body fill in `face-today.svg`).
   - Use `opacity="0.2"` on `#180027` **only** for the background ring of loading spinners (`face-spinner.svg`, `face-spinner-two.svg`).

---

## 6. Visual Style & Geometric Proportions

### 6.1 Aesthetic DNA: Bold Monoline Geometric Outline
- **Hollow-First Architecture**: Objects are constructed as **clean, chunky geometric outlines** with open transparent interiors, **not** solid silhouettes.
- **Selective Solid Accents**: Solid fills are reserved for small focal features—dots, pupils, toggle knobs, radio centers, small arrowheads, or explicit `-shape`/brand emblems.
- **Target Ink Density**: Opaque `#180027` pixels should cover **`25%` – `45%`** of the `32 × 32` canvas (collection median is **`35.4%`**). Avoid spindly wireframes (`< 20%`) and heavy solid blocks (`> 50%`).

### 6.2 Three-Tier Wall / Line Weight System
Choose the wall thickness based on structural complexity:

1. **Tier 1 — Standard UI Icons (1–2 simple shapes): `3.0` to `3.56` units** *(Canonical default: **`3.2` units**)*
   - Used for action glyphs, arrows, bells, cameras, user profiles, calendars, toggles, locks, folders.
   - Keep **100% monoline** (identical wall thickness on outer frame and inner symbol).
   - *Reference ratios*: `32 / 9 = 3.556u` (`face-add`, `face-camera`, `face-user`), `32 / 10 = 3.20u` (`face-bell`, `face-spinner`), `32 / 11 = 2.91u` (`face-o-*`, `face-r-*`).
2. **Tier 2 — Composite / Framed Domain Icons (2–3 objects): `2.2` to `2.8` units** *(Canonical default: **`2.4` units**)*
   - Used when combining multiple figures or containers (`face-business`, `face-people`, `face-people-group`, `face-state`, `face-sales`).
3. **Tier 3 — High-Detail Domain / ERP Icons (3+ objects or fine interior motifs): `1.4` to `2.0` units**
   - Used only for secondary interior lines or small repeated sub-items inside a bolder `2.2–3.2u` primary silhouette (e.g., map street grids in `face-city` / `face-district` at `1.52u`, stacked mini-boxes in `face-product-subgroup` at `1.33u`, checklist lines in `face-sales-items` at `1.1–1.5u`).
   - **Hard Floor**: Never make any stroke, wall, or gap thinner than **`1.1` units**, or it will break up at `20 × 20 px`.
   - **Max Two Weights**: Never mix more than two line weights in a single icon (one primary outer weight + one secondary detail weight).

### 6.3 Corner Radii, Caps & Joins
- **Concentric Rounded Containers**:
  - Rectangular containers, screens, cards, toolbars, and `r-*` frames use generous rounded outer corners: **`R_out = 4.5` to `5.5` units** (up to `5.8u` on full `32 × 32` frames; `2.0–3.2u` on smaller sub-elements).
  - Inner cutout corners **must be concentric**:
    $$R_{\text{in}} = \max(0,\; R_{\text{out}} - w)$$
    where $w$ is the wall thickness (e.g., `R_out = 5.33`, `w = 3.2` → `R_in = 2.13`). Never set `R_in = R_out` (pinches corners thin) or `R_in = 0` inside a large rounded outer corner.
- **Line Terminals (Caps) & Joins**:
  - Open line ends (plus/minus bars, checkmarks, arrows, disabled slashes, person shoulders, sliders) use **semicircular pill caps** (`radius = w / 2`, equivalent to `stroke-linecap="round"`). Crisp orthogonal butt ends are acceptable only on pure `45°`/`90°` geometric chevrons (`face-down-chevron-push`, `face-enlarge`).
  - Exterior corners on polygons, triangles, stars, and isometric boxes use **rounded joins** (`radius ≈ 0.7–1.5u`, equivalent to `stroke-linejoin="round"`), avoiding needle-sharp miter spikes.
- **Negative Space Clearance**:
  - Maintain at least **`2.0` – `3.2` units** of transparent clearance between parallel walls, between an outer ring and its inner glyph, and around cutout badges.

### 6.4 Perspective & Projection
- **Default**: **Flat 2D orthographic front-view** (or top-down view for maps/layouts). Zero foreshortening, zero drop shadows, zero 3D extrusion.
- **3D Volume Exception**: Use a clean **`30°` isometric wireframe** only when 3D facets are required to recognize a physical package/cube (`face-product`, `face-product-group`, `face-product-subgroup`).

---

## 7. Compositional Archetypes for New Icons

When designing a new concept, map it to one of the five established archetypes in the collection:

### Archetype 1: Single Monumental Glyph
- **Use for**: Core actions, tools, devices, single domain objects (`calendar`, `camera`, `business`, `toolbox`, `trophy`).
- **Pattern**: One symmetric, frontal outline filling `0..32` on its major axis (`w = 3.0–3.56u`), simplified to **1 outer silhouette + 1 to 3 defining interior features**. Strip away realistic clutter.

### Archetype 2: Framed Action (`o-*` Circle & `r-*` Rounded Square)
- **Use for**: Encapsulated directional, media, or status actions (`o-select`, `r-select`, `o-down-chevron-push`, `r-remove`, `confirm`, `cancel`, `add`, `del`).
- **Exact Frame Geometry**:
  - **`o-*` Circular Ring**: Outer circle center `(16, 16)`, `R_out = 16` (`0..32`); inner cutout `R_in = 12.8` (`w = 3.2`) or `R_in = 12.444` (`w = 3.556`).
  - **`r-*` Rounded-Square Frame**: Outer box `0..32 × 0..32` with `R_out = 5.82`; inner cutout `[2.91, 29.09] × [2.91, 29.09]` with `R_in = 2.91` (`w = 2.91`).
  - **Interior Glyph Zone**: Keep the inner symbol inside **`[7.0, 25.0] × [7.0, 25.0]`**, leaving `≥ 4.0` units of breathing room inside the frame wall.

### Archetype 3: Primary Entity + Bottom-Right Modifier Badge
- **Use for**: Qualified business entities or action-on-object concepts (`city`, `district`, `people-group`, `sales-items`, `user-add`, `remove-user`).
- **Pattern**:
  - Primary object occupies the main/upper-left region (reaching `0` at top/left and `32` at bottom or width).
  - Modifier badge (circular medallion of diameter `~14–20u`, sub-card, or bold `+`/`-` symbol) anchors to the **bottom-right** (`max_x = 32`, `max_y = 32`, or vertically centered on the right for simple `+`/`-`).
  - **Occlusion Rule**: Never let the primary object's lines cross through the modifier badge. Terminate or cut out the primary object behind the badge with a clean boundary ring or `≥ 2.0u` transparent gap.

### Archetype 4: Hierarchical Domain Triads (`<entity>`, `<entity>-group`, `<entity>-subgroup`)
- **Use for**: Categorized ERP records (modeled on `people` / `product`):
  - **`face-<entity>.svg`**: Single bold canonical object filling `0..32` (`w ≈ 2.8–3.2u`).
  - **`face-<entity>-group.svg`**: Primary entity paired with a container/basket or cluster + `+`/ring grouping cue (`w ≈ 2.2–2.8u`).
  - **`face-<entity>-subgroup.svg`**: Foreground container or lead entity (`w ≈ 2.2–2.8u`) combined with **2 to 3 smaller, symmetrically arranged sub-instances** (`w ≈ 1.4–2.1u`).

### Archetype 5: Disabled / Muted Variant (`face-<name>-disable.svg`)
- **Use for**: Off/muted/blocked states of an existing `face-<name>.svg` (`bell-disable`, `camera-disable`, `eye-disable`, `mic-disable`, `wifi-disable`).
- **Pattern**:
  - Add a **`45°` top-left to bottom-right (`\`) pill-capped slash** (`w ≈ 3.2–3.56u`) running diagonally across the canvas (from roughly `(2, 2)` to `(30, 30)`).
  - **Clean Interruption**: Slice/gap the underlying icon's contour by **`2.5` – `3.5` units** on the upper-right side of the slash so the slash cleanly severs the icon instead of creating a thick, illegible intersection.

---

## 8. SVG Code Architecture & Templates

### 8.1 Clean Root Boilerplate
Do **not** generate verbose Inkscape/Sodipodi XML namespaces or unused `<style>` blocks. Emit clean, standard SVG 1.1—it is compact, error-free, and renders identically under `inkscape -C -d 192`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<svg
   xmlns="http://www.w3.org/2000/svg"
   width="32"
   height="32"
   viewBox="0 0 32 32"
   fill="none">
  <!-- Icon geometry here -->
</svg>
```

### 8.2 Pattern A (Preferred / Native): Compound Filled `<path>` (`evenodd`)
`99.7%` (`302 / 303`) of existing icons store geometry as filled `<path>` outlines (`fill="#180027"` without SVG strokes) so paths scale and boolean-combine cleanly in vector editors. Use `fill-rule="evenodd" clip-rule="evenodd"` so interior subpaths automatically punch transparent holes regardless of winding direction.

**Canonical Example (adapted from `face-add.svg` — `32×32` ring + pill-capped plus, `w = 3.556`):**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<svg
   xmlns="http://www.w3.org/2000/svg"
   width="32"
   height="32"
   viewBox="0 0 32 32"
   fill="none">
  <path
     fill="#180027"
     fill-rule="evenodd"
     clip-rule="evenodd"
     d="M 16,3.5556 C 9.1271,3.5556 3.5556,9.1271 3.5556,16 3.5556,22.8729 9.1271,28.4444 16,28.4444 22.8729,28.4444 28.4444,22.8729 28.4444,16 28.4444,9.1271 22.8729,3.5556 16,3.5556 Z M 0,16 C 0,7.1634 7.1634,0 16,0 24.8366,0 32,7.1634 32,16 32,24.8366 24.8366,32 16,32 7.1634,32 0,24.8366 0,16 Z M 16,7.1111 c 0.9819,0 1.7778,0.7959 1.7778,1.7778 v 5.3333 h 5.3333 c 0.9819,0 1.7778,0.7959 1.7778,1.7778 0,0.9819 -0.7959,1.7778 -1.7778,1.7778 h -5.3333 v 5.3333 c 0,0.9819 -0.7959,1.7778 -1.7778,1.7778 -0.9819,0 -1.7778,-0.7959 -1.7778,-1.7778 V 17.7778 H 8.8889 c -0.9818,0 -1.7778,-0.7959 -1.7778,-1.7778 0,-0.9819 0.796,-1.7778 1.7778,-1.7778 h 5.3333 V 8.8889 c 0,-0.9818 0.7959,-1.7778 1.7778,-1.7778 z" />
</svg>
```

### 8.3 Pattern B: Stroke-Based Construction (For Complex Curves & Multi-Part Icons)
When hand-computing offset cubic Bézier outlines for complex organic curves or angled joins risks uneven wall thickness, you may construct geometry with explicit strokes (`stroke="#180027"`), **provided you obey three rules**:
1. Always set `stroke-linecap="round"` and `stroke-linejoin="round"`.
2. **Inset outer centerlines by `w / 2`**: For wall thickness `w = 3.2`, an outer full-bleed circle must have `cx="16" cy="16" r="14.4"` (`14.4 + 1.6 = 16.0` → touches `0` and `32` without clipping!), and a full-bleed rounded square must use `x="1.6" y="1.6" width="28.8" height="28.8" rx="3.7"` (outer corner radius `3.7 + 1.6 = 5.3`, inner corner radius `3.7 - 1.6 = 2.1`—automatically concentric!).
3. If Inkscape CLI is available in your environment, you can optionally normalize stroked shapes into native filled paths after authoring:
   ```bash
   inkscape face-<name>.svg --actions="select-all;object-stroke-to-path;export-plain-svg" -o face-<name>.svg
   ```

### 8.4 Typography / Symbols Inside Icons
- **Zero `<text>` elements**: Never use `<text>` or `<tspan>` (font availability varies across machines).
- Avoid text inside icons altogether; when a single character symbol is indispensable (like `$` in `face-sales.svg`), draw it as explicit geometric `<path>` outlines.

---

## 9. Step-by-Step LLM Generation Protocol & Checklist

Before outputting a new `face-<name>.svg`, execute these steps in order:

1. **Choose the Name**: Verify `face-<slug>.svg` follows existing prefixes (`o-`, `r-`, `h-`, `v-`) and suffixes (`-disable`, `-group`, `-subgroup`, `-view`, `-shape`) and translates cleanly to `QinAsset.Face<PascalCase>`.
2. **Select the Archetype & Weight**:
   - Simple UI glyph → Tier 1 monoline (`w = 3.2u`, or `3.556u` / `2.91u` to match a direct sibling).
   - Multi-part domain icon → Tier 2 (`w = 2.4u` primary, optional `1.5–1.8u` interior details).
3. **Compute Full-Bleed Bounds**:
   - Compute exact min/max X and Y of the outer edges (including `w / 2` if stroked).
   - Verify `max_x - min_x == 32` (reaching `0` and `32`), `max_y - min_y == 32` (reaching `0` and `32`), or both, and verify `(min_x + max_x) / 2 == 16` and `(min_y + max_y) / 2 == 16`.
4. **Verify Negative Space & `20 × 20 px` Readability**:
   - Ensure all gaps between adjacent walls are `≥ 2.0` units and inner corner radii satisfy `R_in = max(0, R_out - w)`.
5. **Validate Clean XML**:
   - Confirm `width="32" height="32" viewBox="0 0 32 32" fill="none"` on `<svg>`.
   - Confirm **only** `#180027` is used for color, with transparent cutouts (no `#ffffff` fills, no `<text>`, no gradients/filters).
6. **Build & Register Assets (When Running in Workspace)**:
   - Run `python mkall-face.py` inside `qin_desk/design/` (incremental by default; only exports new or modified icons). Use `python mkall-face.py face-<name>` to target specific icons/globs, `python mkall-face.py --force` to re-export all icons, or `python mkall-face.py --check` to audit SVGs and PNGs without modifying files.
   - Run `python mk_assets.py` (or `python builder.py`) inside `qin_case/` to update `QinAsset` in `qin_case/src/qin-assets.ts`.

# Design lint and extension migration

Run [scripts/design-lint.mjs](../../scripts/design-lint.mjs) after every CSS, component, or font change.

```bash
node scripts/design-lint.mjs           # summary report
node scripts/design-lint.mjs --strict  # exit 1 on any error
node scripts/design-lint.mjs --json    # machine-readable output
```

Scope: audits `21` files in `website/`, `6` files in `extension/`, bundled `.woff2` files and licenses, locked OKLCH/WCAG/APCA math, and Bayer dither modules. Website files must remain at `0` errors and `0` warnings.

## All 19 lint rules

These `19` rule IDs are the complete set in [scripts/design-lint.mjs](../../scripts/design-lint.mjs). An unlisted ID does not exist.

| Rule | Severity | Fails on |
| --- | --- | --- |
| `TE-COLOR-001` | error | Off-hue tinted neutral `oklch()` (`0 < C <= 0.03` outside cool `hue 265` with `C <= 0.008`) or warm/over-tinted near-gray 6-digit hex (hex check skips `app.css`) |
| `TE-COLOR-002` | error | Banned hexes `#950702`, `#130709`, `#1b0f10`, `#271a1c`, `#342628` |
| `TE-COLOR-003` | error | `oklch()` outside sRGB gamut or comma-separated alpha |
| `TE-CONTRAST-001` | error | Locked palette pair below its WCAG 2 or APCA Lc minimum |
| `TE-TYPE-000` | error | Serif, slab-foot, or barred-I typeface in CSS, inline SVG, or font filename (website allows `.sub-title` serif only) |
| `TE-TYPE-001` | error | Unapproved font family outside the package's locked stack |
| `TE-TYPE-003` | error | Bundled `.woff2` without exact matching `.txt` license file or with ITF Free Font License |
| `TE-TYPE-005` | error | `line-height` with `px`, `rem`, or `em` unit |
| `TE-TYPE-006` | warn | `px` `font-size` in an owned document, or `rem` inside shadow DOM |
| `TE-TYPE-007` | error | `font-size` under `11px` (only badge stamps allow `10px`) |
| `TE-TYPE-008` | error | Font smoothing outside `html`, `body`, `:root`, or `:host` |
| `TE-UI-001` | error | `:hover` outside `@media (hover: hover)` |
| `TE-UI-002` | error | `box-shadow: inset 0 0 0 1px` without a `border` or `outline` fallback for forced-colors |
| `TE-UI-003` | error | Scrollable overlay (`aside`, `sheet`, `panel`, `popover`, `modal`, `dialog`, `drawer`, `menu`) missing `overscroll-behavior: contain` |
| `TE-UI-004` | warn | `:active` `scale()` other than `0.96` |
| `TE-UI-005` | error | `--ai`, `--ed`, `--hu` (`-light`), `--acc`, `--signature`, or `currentColor` on `:focus` / `:focus-visible` |
| `TE-LAYOUT-002` | error | `100vw`, `100vh`, `transition: all`, or `letter-spacing` in `px` |
| `TE-MOTION-001` | warn | `infinite` CSS animation |
| `TE-DITHER-001` | error | Missing `BAYER_4X4`, `BAYER_CELL !== 2`, `bayerMask` step `!== 2`, missing `crispEdges`, blur filter in Bayer module, coarse/spaced inline SVG dither tile, or `horizon.png` spacing/color/alpha-taper regression |

## Manual review checklist (what the linter cannot see)

Verify these by hand on every PR because `design-lint.mjs` does not parse them:

- Inline `style.cssText` rules in JS (for example `extension/popup.js`).
- `font` shorthand sizes under `11px` (`TE-TYPE-007` inspects `font-size` declarations only).
- Tinted grays written as `rgb()`, 3-digit hex, 8-digit hex, or non-mock hex inside `app.css`.
- Raw hex colors on `:focus-visible` outlines (`TE-UI-005` inspects variables and `currentColor` only).
- Verdict colors (`--ai`, `--ed`, `--hu`) misused on switches, progress bars, or success states.
- Prose words or verdict names set in `--font-mono`.
- Nested corner radii (`outer = inner + padding + border` when padding `<= 24px`) and icon stroke scaling (`1.5px` at weight 400, `2px` at 500-600).
- New website component files not yet added to `TARGET_FILES` in `scripts/design-lint.mjs` (add every new file under `website/src/`).

## Extension migration checklist (`extension/` only)

`extension/` currently carries `80` pre-existing lint findings until migrated. When authorized to migrate `extension/`:

1. Replace `Plus Jakarta Sans` + `Azeret Mono` with `Familjen Grotesk` + `Commit Mono` (`brand/fonts/woff2/` and `brand/fonts/licenses/`), update `ATTRIBUTION.md`, and move badge/gauge/breakdown words off mono.
2. Replace off-hue legacy hexes (`#f2f2ef`, `#8e8e9a`, `#505a69`, `#ccd1db`, `#606672`, `#bcc4cf`) with the locked cool `hue 265` slate tokens (`--canvas` through `--ink-dim`; see [tokens.md](tokens.md)).
3. Extension icons (`extension/icons/icon-*.png` burgundy working + `icon-off-*.png` black off) and popup bare Grain mark (`popup.js`) are already migrated; keep them pixel-aligned on the 64-unit Grain grid.
4. Move non-verdict accents to `--ink` and delete `--acc`: load meter (`popup.js`, `popup.html`), switches, download bar, reset hover, and report sent states (`result.js`).
5. Switch text-field and badge focus rings to `2px solid` neutral ink.
6. Remove Gaussian blur copies behind the gauge, 24h trace, and histogram (`popup.js`, `result.js`).
7. Gate `:hover` inside `@media (hover: hover)`, add transparent borders beside inset rings, and set `overscroll-behavior: contain` on the panel and report sheet.
8. Done when `node scripts/design-lint.mjs --strict` exits `0` across all 26 files and popup/panel/badges verify at `1x`, `2x`, `200%` zoom, and `forced-colors: active`.

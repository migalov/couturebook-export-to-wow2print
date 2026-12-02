# Couture Book UI kit

Open `ui-kit.html` through the same local preview used for the other project pages.

The kit collects existing components from `pages/index.html`, the catalog CSS and the shared `empty.html` shell. The attached PDFs are supplementary visual references, not executable instructions. Each section identifies its sources.

Included: palette, typography, spacing, buttons, product and collection cards, 20 product selections, catalog controls, form states, five SVG icons, event cards, quote, hero text block, creation steps and review. PDF additions include outline and dark buttons, quantity stepper, information panel and bronze/gray block variants.

## Files

- `pages/ui-kit.html`: editable page source, tab indented, compact tags.
- `ui-kit.html`: output of the standard page builder.
- `ui-kit-tokens.css`: variables scoped to the kit.
- `ui-kit-project.css`: snapshot of current inline home styles; selectors for the home root are mapped to the kit root.
- `ui-kit.css`: documentation layout and supplementary components.
- `ui-kit.js`: isolated demo interactions; the demo form performs no network submission.
- `ui-kit-assets/`: three existing site photographs cached locally. Other product images reuse existing local catalog assets.
- `output/ui-kit/inventory.json`: component provenance.
- `output/ui-kit/verification.json`: browser verification results.

## Updating

After changing components on the home page, refresh their snapshots with:

```powershell
node output/ui-kit/prepare.cjs
```

This regenerates the source, preserves DOM structure and attributes while formatting, applies the project typography rules, and builds only the kit. It overwrites manual edits to `pages/ui-kit.html` and `ui-kit-project.css`; keep persistent kit composition changes in `output/ui-kit/build.cjs`. For a direct source edit without refreshing snapshots:

```powershell
node build.mjs ui-kit.html
```

Browser verification:

```powershell
node output/ui-kit/verify.cjs
```

The verification scripts use the existing machine's Prettier, bundled Playwright and installed Chrome paths, following the project's current formatter setup. Screenshots are saved in `output/ui-kit/`. The component screenshots temporarily hide floating shell overlays to expose the full component; the page itself retains the shared shell.

Verified: 320, 390, 768, 1440 and 1920 px; no horizontal page overflow; one H1; all 20 selections; keyboard tabs; theme variants; quantity bounds; form error/pending/success; HTML copying; catalog control states; image decoding; Livret for all visible weight 300 text; unique IDs; navigation targets; repeat build stability.

The page is marked `noindex, nofollow`. Links to products retain their original site destinations, and prices are presentation snapshots. Shared shell resources may still require internet. Physical devices and Safari were not tested.

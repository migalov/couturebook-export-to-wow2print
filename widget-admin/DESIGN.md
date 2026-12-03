---
name: Couture Book Widget Admin
description: Local working editor using the established warm neutral and bronze identity.
colors:
  paper: "#f5f3ef"
  surface: "#ffffff"
  ink: "#292523"
  muted: "#716961"
  line: "#ded8cf"
  bronze: "#79603f"
  wash: "#eee7dc"
  code: "#252927"
typography:
  brand:
    fontFamily: "TT Livret Display, Georgia, serif"
    fontSize: "28px"
    lineHeight: 1.2
  body:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: "14px"
    lineHeight: 1.5
  code:
    fontFamily: "ui-monospace, Consolas, monospace"
    fontSize: "12px"
    lineHeight: 1.7
rounded:
  control: "4px"
  editor: "5px"
spacing:
  small: "8px"
  medium: "16px"
  large: "24px"
  section: "32px"
---

## Overview

Operate mode: a restrained working editor for a local Node.js workflow. The existing Couture Book identity appears in the serif brand, warm paper surfaces and bronze primary action. Source of truth: `style.css`, `index.html` and `app.js` in this directory. This document applies only to the widget admin.

## Colors

Use paper for the workspace, white for controls and the header, ink for primary text, muted for supporting labels, and line for separators. Bronze marks save and keyboard focus; wash identifies the selected library item. Code fields use the dark code surface with light text. Success and error messages use distinct green and red text, respectively.

## Typography

Use the brand serif only for the wordmark; ordinary controls and working text use Inter. Monospace belongs to source code, asset paths and identifiers. Main and section headings are compact (20px/500 and 15px/600). Supporting labels range from 10px to 13px. If adding weight 300 text, use `var(--font-unique)` as required by the project.

## Layout

Desktop has a 76px header, a 264px library sidebar and a flexible working area with 32px horizontal padding. HTML, CSS and JS fields stack in the left column; preview occupies the right, with a 24px gutter. Publication and history follow underneath.

At widths up to 1100px, the sidebar narrows to 220px, toolbar stacks, main padding becomes 24px and preview moves below the code fields. At widths up to 640px, the header becomes 64px, the library moves above the editor, padding becomes 16px, and the library list scrolls within 170px. Preview height is 590px on desktop and 480px below the first breakpoint. Code fields scroll internally and resize vertically; fixed preview widths scroll inside their stage.

## Elevation & Depth

Use flat tonal surfaces and thin separators. No shadows or decorative motion are present. Preview content has its own styling and must not redefine the admin identity.

## Shapes

Controls and the embed field use the control radius; code groups use the editor radius. The widget name is a simple underline input. Avoid ornamental cards around the working sections.

## Components

Primary save uses bronze with white text and a darker hover. Ordinary buttons use white and acquire wash plus a bronze border on hover. Focus is a visible 2px bronze outline; code fields use an inset light bronze outline. Disabled controls fade and lose the pointer cursor.

The selected library item uses wash and a stronger neutral border. Fields have explicit labels. Save status communicates new, dirty, saving and saved states; a polite live region reports success and errors. Loading prevents editing; saving prevents navigation and duplicate commits while allowing further code edits. Preserve those edits as dirty after the response. Confirm before discarding unsaved changes.

The sandboxed preview runs edited code separately from the admin. Refresh executes current fields; the width selector changes only the preview viewport. The publication section stays empty until a saved version supplies assets. History loads old source into the editor as unsaved changes rather than silently publishing it.

## Do's and Don'ts

- Preserve task visibility, native controls, keyboard focus and compact working typography.
- Keep code scrolling inside fields and wide previews inside their stage.
- Keep saved versions distinguishable from unsaved editor contents.
- Do not add marketing decoration, dashboard metrics or sitewide styling to this scoped editor.
- Follow project typography rules for all new human text; preserve technical code and paths.

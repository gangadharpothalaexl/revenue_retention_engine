# Revenue Recovery Engine — Flowchart (Easy-Edit Version)

This is a friendlier way to maintain the flowchart. Instead of editing
Python code, **almost everything you'd want to change lives in one file:
`flow_config.yaml`.**

## The 3 files

| File | What it's for | Do you edit it? |
|---|---|---|
| `flow_config.yaml` | Every box, arrow, label, and color | ✅ Yes — this is the one you touch |
| `generate_flowchart.py` | Turns the config into a diagram (SVG) | 🚫 No need, unless you want a new capability |
| `render_png.py` | Turns the diagram into a PNG/JPG image | 🚫 No need |

## Quick start

```bash
# 1. Turn the config into a diagram (SVG)
python3 generate_flowchart.py

# 2. Turn that diagram into a PNG + JPG you can open/share
python3 render_png.py
```

That's it — you'll get `revenue_recovery_engine_flowchart.png` and `.jpg`.

Requires **Python 3** with the `pyyaml` package (`pip install pyyaml` if
you don't have it), and for step 2, either `wkhtmltoimage` + ImageMagick,
`rsvg-convert`, or Inkscape installed (see `render_png.py` for details —
if none are available, you can still open the `.svg` file in a browser).

## Editing the diagram — common tasks

Open `flow_config.yaml` in any text editor. It has two main sections:
`nodes` (the boxes/diamonds/ovals) and `connections` (the arrows).

### Change text in a box
Find the node by its `id` (a short internal name, e.g. `retry_strategy`)
and edit its `label`. Use `\n` for a manual line break.

```yaml
- id: retry_strategy
  label: "Retry Strategy\n(Change Offer / Channel / Timing / Advisor Follow-up / Manager Call)"
  ...
```

### Add a new arrow
Add one line under `connections:`, using the `id`s of the two nodes:

```yaml
- { from: retry_strategy, to: measure_outcomes, color: "#b8412f", dashed: true }
```

### Remove an arrow
Delete (or comment out with a `#` at the start of the line) the matching
line under `connections:`.

### Change a box's color
Every node has a `category` (e.g. `process`, `retry`, `success`). Either
change which category a node uses, or edit that category's colors in the
`colors:` section at the top of the file (this changes every node that
uses it, plus the legend, automatically).

### Move a box up/down or left/right
Change its `row` (vertical order — lower number = higher up the page;
ties are drawn side-by-side) or `col` (0 = center, negative = left,
positive = right). You never need to calculate pixels — the script
works out the actual coordinates for you.

### Add a brand-new box
Copy an existing node block, give it a new unique `id`, set its `label`,
`category`, `row`, and `col`, then add connections to/from it. That's it.

## Advanced: routing long loop-back arrows

Most arrows just need `from`/`to` — the script draws a sensible curve
automatically. For long loop-back arrows that need to travel around the
*outside* of the diagram (so they don't cut through unrelated boxes),
add:

```yaml
route: margin_left      # or margin_right
lane: 1                 # use 2, 3... if two margin loops would overlap
```

This is already used for the "reprocess loop," "continuous learning
loop," and "retry → root cause" arrows in the current file — look at
those entries as examples if you need to add another one.

## If something looks wrong after an edit

- **Text spilling outside a box** — usually means the box is narrower
  than its text needs. Either shorten the label or add a `width:` value
  to the node (in pixels, e.g. `width: 380`).
- **Two arrows overlapping** — if it's a margin-routed loop, try a
  different `lane` number.
- **A box landed in a weird spot** — double check its `row`/`col`, and
  remember nodes sharing a row are placed side-by-side by their `col`
  value, evenly spaced by a fixed unit — extreme `col` values (below
  about -2.5 or above 2.5) can push a box off the edge of the canvas.

## Regenerating after every edit

Just re-run both commands from Quick Start above — the script rebuilds
the whole diagram fresh every time, so there's no stale state to worry
about.

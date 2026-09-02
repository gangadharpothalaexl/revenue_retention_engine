#!/usr/bin/env python3
"""
Revenue Recovery Engine — Flowchart Generator
================================================
Reads flow_config.yaml and produces an SVG flowchart. No layout math
needed in the config — just list your boxes (with a row/col position)
and your arrows (from -> to), and this script figures out the pixel
geometry automatically.

Usage:
    python3 generate_flowchart.py                 # reads flow_config.yaml
    python3 generate_flowchart.py my_other.yaml    # or a different file

Output:
    revenue_recovery_engine_flowchart.svg

To turn the SVG into a PNG/JPG you can view or share, run:
    python3 render_png.py
(see render_png.py or the README for details / alternatives)
"""

import sys
import textwrap
import yaml

CANVAS_W = 2100
TOP_MARGIN = 70
ROW_GAP = 70
COL_UNIT = 380
LANE_GAP = 70
LANE_BASE = 70
FAN_SPREAD = 46          # how far apart converging/diverging arrows fan out
DEFAULT_ARROW_COLOR = "#4a4f57"

DEFAULTS = {
    "oval":    dict(width=220, height=58, fontsize=18),
    "box":     dict(width=420, height=64, fontsize=15),
    "diamond": dict(width=260, height=90, fontsize=15),
}


def esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def wrap_lines(text, width):
    out = []
    for line in str(text).split("\n"):
        if line.strip() == "":
            out.append("")
        else:
            out.extend(textwrap.wrap(line, width=width) or [""])
    return out


def node_defaults(node):
    shape = node.get("shape", "box")
    d = DEFAULTS[shape]
    width = node.get("width", d["width"])
    height = node.get("height", d["height"])
    fontsize = node.get("fontsize", d["fontsize"])
    # wrap defaults to a character count that matches the node's actual
    # pixel width, so a narrower/wider box automatically wraps text at a
    # sensible point instead of overflowing. Can still be overridden.
    default_wrap = max(8, int(width / (fontsize * 0.62)))
    wrap = node.get("wrap", default_wrap)
    return shape, width, height, fontsize, wrap


def compute_node_size(node):
    """Returns (half_w, half_h, lines, fontsize) using the same wrapping
    logic used at render time, so layout and drawing always agree."""
    shape, width, height, fontsize, wrap = node_defaults(node)
    lines = wrap_lines(node["label"], wrap)
    n = len(lines)
    lh = fontsize + 6
    text_h = n * lh + 24
    half_h = max(height, text_h) / 2
    half_w = width / 2
    return half_w, half_h, lines, fontsize, lh


def load_config(path):
    with open(path) as f:
        return yaml.safe_load(f)


def build_layout(cfg):
    nodes = {n["id"]: dict(n) for n in cfg["nodes"]}

    # size every node up front
    for nid, node in nodes.items():
        half_w, half_h, lines, fontsize, lh = compute_node_size(node)
        node["_half_w"] = half_w
        node["_half_h"] = half_h
        node["_lines"] = lines
        node["_fontsize"] = fontsize
        node["_lh"] = lh

    # group nodes by row, in the order rows first appear (sorted numerically)
    rows = sorted(set(n["row"] for n in nodes.values()))
    row_half_height = {r: max(n["_half_h"] for n in nodes.values() if n["row"] == r) for r in rows}

    row_cy = {}
    cy = TOP_MARGIN
    for i, r in enumerate(rows):
        if i == 0:
            cy = TOP_MARGIN + row_half_height[r]
        else:
            prev_r = rows[i - 1]
            cy = row_cy[prev_r] + row_half_height[prev_r] + ROW_GAP + row_half_height[r]
        row_cy[r] = cy

    center_x = CANVAS_W / 2
    for node in nodes.values():
        node["_cx"] = center_x + node.get("col", 0) * COL_UNIT
        node["_cy"] = row_cy[node["row"]]

    total_height = row_cy[rows[-1]] + row_half_height[rows[-1]]
    return nodes, total_height


def draw_node(parts, node, colors):
    cat = colors[node["category"]]
    fill, stroke, tc = cat["fill"], cat["stroke"], cat["text"]
    cx, cy = node["_cx"], node["_cy"]
    hw, hh = node["_half_w"], node["_half_h"]
    lines, fontsize, lh = node["_lines"], node["_fontsize"], node["_lh"]
    shape = node.get("shape", "box")
    bold_first = node.get("bold_first_line", False)

    if shape == "oval":
        parts.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{hw}" ry="{hh}" fill="{fill}" stroke="{stroke}" stroke-width="2"/>')
    elif shape == "diamond":
        pts = f"{cx},{cy-hh} {cx+hw},{cy} {cx},{cy+hh} {cx-hw},{cy}"
        parts.append(f'<polygon points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="2"/>')
    else:
        x, y = cx - hw, cy - hh
        parts.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{2*hw:.1f}" height="{2*hh:.1f}" rx="12" '
                     f'fill="{fill}" stroke="{stroke}" stroke-width="2"/>')

    n = len(lines)
    start_y = cy - (n - 1) * lh / 2
    for i, ln in enumerate(lines):
        wt = "700" if (bold_first and i == 0) else "600"
        fsz = fontsize + 1 if (bold_first and i == 0) else fontsize
        parts.append(f'<text x="{cx:.1f}" y="{start_y+i*lh:.1f}" font-size="{fsz}" font-weight="{wt}" '
                     f'fill="{tc}" text-anchor="middle" dominant-baseline="middle">{esc(ln)}</text>')


def label_box(parts, x, y, text, color):
    w = len(text) * 7.4 + 12
    parts.append(f'<rect x="{x-w/2:.1f}" y="{y-13:.1f}" width="{w:.1f}" height="22" fill="#ffffff" opacity="0.95" rx="4"/>')
    parts.append(f'<text x="{x:.1f}" y="{y+1:.1f}" font-size="13.5" font-weight="700" fill="{color}" '
                 f'text-anchor="middle" dominant-baseline="middle">{esc(text)}</text>')


def assign_sides(nodes, connections):
    """Decide which side of each box every arrow leaves/enters, and fan
    out multiple arrows on the same side so they don't overlap."""
    for c in connections:
        route = c.get("route", "auto")
        fr, to = nodes[c["from"]], nodes[c["to"]]
        if route != "auto":
            # margin routes always leave/enter on the side facing the margin
            side = "right" if route == "margin_right" else "left"
            c["_exit_side"], c["_enter_side"] = side, side
            continue
        same_row = fr["row"] == to["row"]
        if same_row:
            if to["_cx"] >= fr["_cx"]:
                c["_exit_side"], c["_enter_side"] = "right", "left"
            else:
                c["_exit_side"], c["_enter_side"] = "left", "right"
        else:
            if to["row"] > fr["row"]:
                c["_exit_side"], c["_enter_side"] = "bottom", "top"
            else:
                c["_exit_side"], c["_enter_side"] = "top", "bottom"

    # fan-out: group auto-routed connections by (node, side)
    groups = {}
    for c in connections:
        if c.get("route", "auto") != "auto":
            continue
        groups.setdefault((c["from"], c["_exit_side"]), []).append(("exit", c))
        groups.setdefault((c["to"], c["_enter_side"]), []).append(("enter", c))

    for (nid, side), items in groups.items():
        node = nodes[nid]
        count = len(items)
        if count <= 1:
            continue
        # order left-to-right (or top-to-bottom) by the *other* endpoint's position
        def other_pos(pair):
            role, c = pair
            other = nodes[c["to"]] if role == "exit" else nodes[c["from"]]
            return other["_cx"] if side in ("top", "bottom") else other["_cy"]
        items = sorted(items, key=other_pos)
        span = min(FAN_SPREAD * (count - 1), (node["_half_w"] * 1.7 if side in ("top", "bottom") else node["_half_h"] * 1.4))
        step = span / (count - 1)
        for i, (role, c) in enumerate(items):
            offset = -span / 2 + i * step
            key = "_exit_offset" if role == "exit" else "_enter_offset"
            c[key] = offset


def anchor_point(node, side, offset=0.0):
    cx, cy, hw, hh = node["_cx"], node["_cy"], node["_half_w"], node["_half_h"]
    if side == "top":
        return cx + offset, cy - hh
    if side == "bottom":
        return cx + offset, cy + hh
    if side == "left":
        return cx - hw, cy + offset
    return cx + hw, cy + offset  # right


def draw_connection(parts, nodes, c):
    fr, to = nodes[c["from"]], nodes[c["to"]]
    color = c.get("color", DEFAULT_ARROW_COLOR)
    dashed = c.get("dashed", False)
    route = c.get("route", "auto")
    dash_attr = ' stroke-dasharray="7,6"' if dashed else ""

    x1, y1 = anchor_point(fr, c["_exit_side"], c.get("_exit_offset", 0.0))
    x2, y2 = anchor_point(to, c["_enter_side"], c.get("_enter_offset", 0.0))

    if route in ("margin_left", "margin_right"):
        lane = c.get("lane", 1)
        lane_x = (CANVAS_W - LANE_BASE - (lane - 1) * LANE_GAP) if route == "margin_right" else (LANE_BASE + (lane - 1) * LANE_GAP)
        d = f'M {x1:.1f} {y1:.1f} C {lane_x:.1f} {y1:.1f}, {lane_x:.1f} {y2:.1f}, {x2:.1f} {y2:.1f}'
        parts.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="2.2"{dash_attr} marker-end="url(#arrowhead)"/>')
        label_x, label_y = lane_x, (y1 + y2) / 2
    elif c["_exit_side"] in ("left", "right") and c["_enter_side"] in ("left", "right") and abs(y1 - y2) < 1:
        parts.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" '
                     f'stroke-width="2.2"{dash_attr} marker-end="url(#arrowhead)"/>')
        label_x, label_y = (x1 + x2) / 2, y1 - 16
    elif abs(x1 - x2) < 1 and c["_exit_side"] in ("top", "bottom"):
        parts.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" '
                     f'stroke-width="2.2"{dash_attr} marker-end="url(#arrowhead)"/>')
        label_x, label_y = x1 + 45, (y1 + y2) / 2
    else:
        mid = (y1 + y2) / 2 if c["_exit_side"] in ("top", "bottom") else (x1 + x2) / 2
        if c["_exit_side"] in ("top", "bottom"):
            d = f'M {x1:.1f} {y1:.1f} C {x1:.1f} {mid:.1f}, {x2:.1f} {mid:.1f}, {x2:.1f} {y2:.1f}'
        else:
            d = f'M {x1:.1f} {y1:.1f} C {mid:.1f} {y1:.1f}, {mid:.1f} {y2:.1f}, {x2:.1f} {y2:.1f}'
        parts.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="2.2"{dash_attr} marker-end="url(#arrowhead)"/>')
        label_x, label_y = (x1 + x2) / 2, (y1 + y2) / 2

    if c.get("label"):
        label_box(parts, label_x, label_y, c["label"], color)


def build_svg(cfg):
    nodes, content_height = build_layout(cfg)
    connections = [dict(c) for c in cfg["connections"]]
    assign_sides(nodes, connections)

    colors = cfg["colors"]
    legend_items = []
    seen = set()
    for n in cfg["nodes"]:
        cat = n["category"]
        if cat not in seen:
            seen.add(cat)
            legend_items.append(cat)

    legend_y = content_height + 70
    total_h = int(legend_y + 40)

    parts = []
    parts.append(f'<svg viewBox="0 0 {CANVAS_W} {total_h}" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">')
    parts.append(f'<rect x="0" y="0" width="{CANVAS_W}" height="{total_h}" fill="#f7f8fb"/>')
    parts.append('<defs><marker id="arrowhead" markerWidth="10" markerHeight="10" refX="8" refY="3" '
                 'orient="auto" markerUnits="strokeWidth"><path d="M0,0 L8,3 L0,6 Z" fill="#4a4f57"/></marker></defs>')
    parts.append(f'<text x="{CANVAS_W/2}" y="40" font-size="30" font-weight="800" fill="#1c2330" '
                 f'text-anchor="middle">{esc(cfg["title"])}</text>')

    for node in nodes.values():
        draw_node(parts, node, colors)
    for c in connections:
        draw_connection(parts, nodes, c)

    # legend
    lx = 60
    for cat in legend_items:
        info = colors[cat]
        parts.append(f'<rect x="{lx}" y="{legend_y-14}" width="26" height="26" rx="5" '
                     f'fill="{info["fill"]}" stroke="{info["stroke"]}" stroke-width="1.5"/>')
        parts.append(f'<text x="{lx+34}" y="{legend_y}" font-size="14" fill="#2a2f37" '
                     f'dominant-baseline="middle">{esc(info["name"])}</text>')
        lx += 34 + len(info["name"]) * 8 + 40

    parts.append('</svg>')
    return "\n".join(parts)


def main():
    config_path = sys.argv[1] if len(sys.argv) > 1 else "flow_config.yaml"
    cfg = load_config(config_path)
    svg = build_svg(cfg)
    out_path = "revenue_recovery_engine_flowchart.svg"
    with open(out_path, "w") as f:
        f.write(svg)
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()

"""
Builds docs/Bank_Eligibility_Flows.pdf — one flowchart per lender, nothing else.

    python scripts/build-flow-pdf.py

Input: docs/bank-flows/<lender>.json, field "flowchart" = ordered nodes traced from the code:
    { "type": "start" | "process" | "decision" | "end", "text": "...", "no": "...", "yes": "..." }
"""
import json
import os

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FLOW_DIR = os.path.join(ROOT, 'docs', 'bank-flows')
OUT = os.path.join(ROOT, 'docs', 'Bank_Eligibility_Flows.pdf')

ORDER = ['kotak', 'tata', 'poonawala', 'idfc', 'hdfc', 'icici', 'bandhan', 'chola', 'axis-fin',
         'indusind', 'piramal', 'axis-bank', 'lnt', 'smfg', 'incred', 'au-bank', 'abfl']

FONT_DIR = 'C:/Windows/Fonts'
pdfmetrics.registerFont(TTFont('Body', os.path.join(FONT_DIR, 'arial.ttf')))
pdfmetrics.registerFont(TTFont('Body-Bold', os.path.join(FONT_DIR, 'arialbd.ttf')))

W, H = A4
MARGIN_TOP = 16 * mm
MARGIN_BOTTOM = 14 * mm
MAIN_X = 18 * mm            # left edge of the main column
MAIN_W = 112 * mm           # width of main boxes
SIDE_X = MAIN_X + MAIN_W + 12 * mm
SIDE_W = W - SIDE_X - 12 * mm
FONT = 8.2
LEAD = 10.2
PAD = 3.2 * mm
GAP = 6 * mm                # vertical gap between nodes (arrow length)

C = {
    'start': (colors.HexColor('#e0e7ff'), colors.HexColor('#1e40af')),
    'end': (colors.HexColor('#dcfce7'), colors.HexColor('#15803d')),
    'process': (colors.white, colors.HexColor('#374151')),
    'process_code': (colors.HexColor('#fff7ed'), colors.HexColor('#c2410c')),
    'decision': (colors.HexColor('#fef9c3'), colors.HexColor('#a16207')),
    'reject': (colors.HexColor('#fee2e2'), colors.HexColor('#b91c1c')),
    'arrow': colors.HexColor('#4b5563'),
    'title': colors.HexColor('#111827'),
}


def lines_for(text, width, bold=False):
    return simpleSplit(str(text or ''), 'Body-Bold' if bold else 'Body', FONT, width)


def node_height(node):
    t = node.get('type', 'process')
    inner = MAIN_W - 2 * PAD - (14 * mm if t == 'decision' else 0)
    n = len(lines_for(node.get('text'), inner, bold=t in ('start', 'end')))
    h = n * LEAD + 2 * PAD
    if t == 'decision':
        h += 2 * mm
    return max(h, 9 * mm)


def side_height(text):
    n = len(lines_for(text, SIDE_W - 2 * PAD))
    return max(n * LEAD + 2 * PAD, 8 * mm)


def draw_text(c, text, x, y_top, width, bold=False, color=colors.black, center=False):
    c.setFillColor(color)
    c.setFont('Body-Bold' if bold else 'Body', FONT)
    y = y_top - FONT
    for line in lines_for(text, width, bold):
        if center:
            c.drawCentredString(x + width / 2, y, line)
        else:
            c.drawString(x, y, line)
        y -= LEAD


def arrow(c, x1, y1, x2, y2):
    c.setStrokeColor(C['arrow'])
    c.setFillColor(C['arrow'])
    c.setLineWidth(0.9)
    c.line(x1, y1, x2, y2)
    # arrow head pointing to (x2, y2)
    import math
    ang = math.atan2(y2 - y1, x2 - x1)
    s = 2.2 * mm
    p = c.beginPath()
    p.moveTo(x2, y2)
    p.lineTo(x2 - s * math.cos(ang - 0.4), y2 - s * math.sin(ang - 0.4))
    p.lineTo(x2 - s * math.cos(ang + 0.4), y2 - s * math.sin(ang + 0.4))
    p.close()
    c.drawPath(p, fill=1, stroke=0)


def draw_node(c, node, y_top):
    t = node.get('type', 'process')
    text = node.get('text', '')
    h = node_height(node)
    x, w = MAIN_X, MAIN_W
    code_only = '(code)' in text
    fill, stroke = C['process_code' if (t == 'process' and code_only) else t if t in C else 'process']
    c.setFillColor(fill)
    c.setStrokeColor(stroke)
    c.setLineWidth(1.1 if t in ('start', 'end', 'decision') else 0.8)
    if t in ('start', 'end'):
        c.roundRect(x, y_top - h, w, h, h / 2, fill=1, stroke=1)
        draw_text(c, text, x + PAD, y_top - PAD, w - 2 * PAD, bold=True, color=stroke, center=True)
    elif t == 'decision':
        k = 7 * mm
        p = c.beginPath()
        p.moveTo(x + k, y_top)
        p.lineTo(x + w - k, y_top)
        p.lineTo(x + w, y_top - h / 2)
        p.lineTo(x + w - k, y_top - h)
        p.lineTo(x + k, y_top - h)
        p.lineTo(x, y_top - h / 2)
        p.close()
        c.drawPath(p, fill=1, stroke=1)
        draw_text(c, text, x + k, y_top - PAD - 1 * mm, w - 2 * k, color=colors.black, center=True)
    else:
        c.roundRect(x, y_top - h, w, h, 2 * mm, fill=1, stroke=1)
        draw_text(c, text, x + PAD, y_top - PAD, w - 2 * PAD, color=colors.black)
    return h


def draw_side(c, text, y_mid, kind='reject'):
    h = side_height(text)
    fill, stroke = C[kind]
    c.setFillColor(fill)
    c.setStrokeColor(stroke)
    c.setLineWidth(0.8)
    y_top = y_mid + h / 2
    c.roundRect(SIDE_X, y_top - h, SIDE_W, h, 2 * mm, fill=1, stroke=1)
    draw_text(c, text, SIDE_X + PAD, y_top - PAD, SIDE_W - 2 * PAD, color=stroke)
    return h


def label(c, text, x, y):
    c.setFont('Body-Bold', 7)
    c.setFillColor(C['arrow'])
    c.drawString(x, y, text)


def title(c, name, cont=False):
    c.setFont('Body-Bold', 15)
    c.setFillColor(C['title'])
    c.drawString(MAIN_X, H - MARGIN_TOP, name + ('  (continued)' if cont else ''))
    c.setLineWidth(0.5)
    c.setStrokeColor(colors.HexColor('#d1d5db'))
    c.line(MAIN_X, H - MARGIN_TOP - 3 * mm, W - 12 * mm, H - MARGIN_TOP - 3 * mm)


def draw_lender(c, flow):
    nodes = flow.get('flowchart') or []
    name = flow.get('name', flow.get('id'))
    title(c, name)
    y = H - MARGIN_TOP - 9 * mm
    cx = MAIN_X + MAIN_W / 2
    for i, node in enumerate(nodes):
        h = node_height(node)
        side_h = side_height(node['no']) if node.get('no') else 0
        need = max(h, side_h) + GAP
        if y - need < MARGIN_BOTTOM:
            # continue on the next page
            c.setFont('Body', 7.5)
            c.setFillColor(C['arrow'])
            c.drawCentredString(cx, y - 4 * mm, '▼ continued on next page')
            c.showPage()
            title(c, name, cont=True)
            y = H - MARGIN_TOP - 9 * mm
        h = draw_node(c, node, y)
        if node.get('type') == 'decision' and node.get('no'):
            mid = y - h / 2
            arrow(c, MAIN_X + MAIN_W, mid, SIDE_X, mid)
            label(c, 'No', MAIN_X + MAIN_W + 2 * mm, mid + 1.5 * mm)
            draw_side(c, node['no'], mid)
        if i < len(nodes) - 1:
            arrow(c, cx, y - h, cx, y - h - GAP)
            if node.get('type') == 'decision':
                label(c, node.get('yes') or 'Yes', cx + 2 * mm, y - h - GAP / 2 - 1 * mm)
        y -= h + GAP
    c.showPage()


def main():
    flows, missing = [], []
    for lid in ORDER:
        p = os.path.join(FLOW_DIR, f'{lid}.json')
        if os.path.exists(p):
            with open(p, encoding='utf-8') as fh:
                f = json.load(fh)
            if f.get('flowchart'):
                flows.append(f)
                continue
        missing.append(lid)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    c = canvas.Canvas(OUT, pagesize=A4)
    c.setTitle('Bank Eligibility Flowcharts')
    for f in flows:
        draw_lender(c, f)
    if not flows:
        c.drawString(MAIN_X, H / 2, 'No flowcharts yet.')
        c.showPage()
    c.save()
    print(f'Wrote {OUT} ({len(flows)} lenders)' + (f'; missing: {", ".join(missing)}' if missing else ''))


if __name__ == '__main__':
    main()

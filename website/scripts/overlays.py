"""Build compact static Stadt Wien OGD transit and city-context overlays (CC BY 4.0)."""

from collections import defaultdict
import json
import math
from pathlib import Path
import re
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
WFS_BASE = (
    "https://data.wien.gv.at/daten/geo?service=WFS&request=GetFeature"
    "&version=1.1.0&srsName=EPSG:4326&outputFormat=json&typeName=ogdwien:"
)
CLIP = (16.155, 48.10, 16.595, 48.33)
WORLD = 2**25
OX = 18300000
OY = 11630000


def project(lon, lat):
    """Project WGS84 lon/lat to Vienna Web Mercator pixels (zoom 17, translated)."""
    x = round(WORLD * (0.5 + lon / 360.0)) - OX
    y = (
        round(WORLD * (0.5 - math.asinh(math.tan(math.radians(lat))) / (2 * math.pi)))
        - OY
    )
    return (x, y)


def in_clip(lon, lat):
    return CLIP[0] <= lon <= CLIP[2] and CLIP[1] <= lat <= CLIP[3]


def _perp_dist_sq(p, a, b):
    dx = b[0] - a[0]
    dy = b[1] - a[1]
    if dx == 0 and dy == 0:
        return (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2
    t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)
    if t < 0.0:
        cx, cy = a
    elif t > 1.0:
        cx, cy = b
    else:
        cx, cy = a[0] + t * dx, a[1] + t * dy
    return (p[0] - cx) ** 2 + (p[1] - cy) ** 2


def simplify_pts(pts, eps):
    """Iterative Douglas-Peucker simplification on [(x, y), ...] tuples."""
    if len(pts) <= 2 or eps <= 0:
        return pts
    eps_sq = eps * eps
    keep = [False] * len(pts)
    keep[0] = True
    keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        lo, hi = stack.pop()
        if hi - lo <= 1:
            continue
        a, b = pts[lo], pts[hi]
        best_i = -1
        best_d = -1.0
        for i in range(lo + 1, hi):
            d = _perp_dist_sq(pts[i], a, b)
            if d > best_d:
                best_d = d
                best_i = i
        if best_d > eps_sq and best_i > 0:
            keep[best_i] = True
            stack.append((lo, best_i))
            stack.append((best_i, hi))
    return [p for p, k in zip(pts, keep) if k]


def flatten_pts(pts):
    out = []
    prev = None
    for p in pts:
        if p != prev:
            out.append(p[0])
            out.append(p[1])
            prev = p
    return out


def stitch_polylines(polylines):
    """Join polylines that share an exact endpoint to reduce segment count."""
    if not polylines:
        return []
    adj = defaultdict(list)
    alive = [True] * len(polylines)
    for idx, line in enumerate(polylines):
        if len(line) < 2:
            alive[idx] = False
            continue
        adj[line[0]].append(idx)
        adj[line[-1]].append(idx)

    merged = []
    for idx in range(len(polylines)):
        if not alive[idx]:
            continue
        alive[idx] = False
        chain = list(polylines[idx])
        # Extend at tail and head while degree-2 or matching endpoint exists
        for at_tail in (True, False):
            while True:
                end = chain[-1] if at_tail else chain[0]
                nxt = None
                for cand in adj[end]:
                    if alive[cand]:
                        nxt = cand
                        break
                if nxt is None:
                    break
                alive[nxt] = False
                seg = polylines[nxt]
                if at_tail:
                    if seg[0] == end:
                        chain.extend(seg[1:])
                    elif seg[-1] == end:
                        chain.extend(reversed(seg[:-1]))
                    else:
                        break
                else:
                    if seg[-1] == end:
                        chain = list(seg[:-1]) + chain
                    elif seg[0] == end:
                        chain = list(reversed(seg[1:])) + chain
                    else:
                        break
        merged.append(chain)
    return merged


def ring_area_centroid(pts):
    """Signed area and centroid of a closed 2D ring [(x, y), ...]."""
    if len(pts) < 3:
        return 0.0, (pts[0] if pts else (0, 0))
    area2 = 0.0
    cx = 0.0
    cy = 0.0
    n = len(pts)
    for i in range(n):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % n]
        cross = x0 * y1 - x1 * y0
        area2 += cross
        cx += (x0 + x1) * cross
        cy += (y0 + y1) * cross
    if abs(area2) < 1e-6:
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        return 0.0, (round(sum(xs) / len(xs)), round(sum(ys) / len(ys)))
    return abs(area2) * 0.5, (round(cx / (3.0 * area2)), round(cy / (3.0 * area2)))


def fetch_wfs(layer):
    url = WFS_BASE + layer
    req = urllib.request.Request(
        url, headers={"User-Agent": "real-estate-vienna-map/1.0"}
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        return json.loads(resp.read().decode("utf-8"))["features"]


def extract_lines(geom):
    if not geom:
        return []
    gtype = geom.get("type")
    coords = geom.get("coordinates") or []
    if gtype == "LineString":
        return [coords]
    if gtype == "MultiLineString":
        return list(coords)
    return []


def extract_polygons(geom):
    if not geom:
        return []
    gtype = geom.get("type")
    coords = geom.get("coordinates") or []
    if gtype == "Polygon":
        return [coords]
    if gtype == "MultiPolygon":
        return list(coords)
    return []


def project_simplify_rings(geom, eps, min_area=12.0):
    rings_out = []
    best_area = -1.0
    best_center = (0, 0)
    for poly in extract_polygons(geom):
        for r_idx, ring in enumerate(poly):
            pts = [project(c[0], c[1]) for c in ring]
            if len(pts) < 4:
                continue
            closed = pts[0] == pts[-1]
            core = pts[:-1] if closed else pts
            area, center = ring_area_centroid(core)
            if r_idx == 0 and area < min_area:
                break
            if r_idx == 0 and area > best_area:
                best_area = area
                best_center = center
            simp = simplify_pts(pts, eps)
            if len(simp) < 4:
                simp = pts[:4] if len(pts) >= 4 else pts
            if simp[0] != simp[-1]:
                simp.append(simp[0])
            flat = flatten_pts(simp)
            if len(flat) >= 6:
                rings_out.append(flat)
    return rings_out, best_center


def filter_line_tokens(raw_lines, mode):
    """Extract clean, relevant line labels from HLINIEN for a transit mode."""
    tokens = [t.strip() for t in re.split(r"[,;/]+", raw_lines or "") if t.strip()]
    if mode == "sbahn":
        keep = [
            t
            for t in tokens
            if re.fullmatch(r"(S\d+|REX\d*|R\d+|CJX\d*|CAT|WLB)", t, re.IGNORECASE)
        ]
        return keep or tokens[:4]
    if mode == "tram":
        keep = [t for t in tokens if re.fullmatch(r"([0-9]{1,2}|D|O|WLB|VRT)", t)]
        return keep or tokens[:4]
    if mode == "bus":
        keep = [t for t in tokens if re.fullmatch(r"[0-9]{1,3}[AB]", t)]
        return keep or tokens[:4]
    return tokens


def dedupe_stops(raw_stops, mode, max_dist=260):
    """Merge opposite-direction stops with the same name within max_dist world px."""
    by_name = defaultdict(list)
    for x, y, name, lines_str in raw_stops:
        if not name:
            continue
        norm_name = name.strip()
        toks = set(filter_line_tokens(lines_str, mode))
        merged = False
        for cluster in by_name[norm_name]:
            cx = cluster["sx"] / cluster["n"]
            cy = cluster["sy"] / cluster["n"]
            if math.hypot(x - cx, y - cy) <= max_dist:
                cluster["sx"] += x
                cluster["sy"] += y
                cluster["n"] += 1
                cluster["lines"].update(toks)
                merged = True
                break
        if not merged:
            by_name[norm_name].append({"sx": x, "sy": y, "n": 1, "lines": toks})

    out = []
    for name, clusters in sorted(by_name.items()):
        for c in clusters:
            lines_sorted = sorted(
                c["lines"],
                key=lambda s: (
                    0 if s.startswith("S") else 1,
                    int(m.group(1)) if (m := re.search(r"(\d+)", s)) else 999,
                    s,
                ),
            )
            out.append(
                [
                    round(c["sx"] / c["n"]),
                    round(c["sy"] / c["n"]),
                    name,
                    ", ".join(lines_sorted[:8]),
                ]
            )
    return out


def build_transit():
    print("Fetching Stadt Wien transit layers...")
    ubahn_feats = fetch_wfs("UBAHNOGD")
    ubahn_stops_feats = fetch_wfs("UBAHNHALTOGD")
    ubahn_plan_feats = fetch_wfs("PLANUNGUBAHNOGD")
    oeff_lines_feats = fetch_wfs("OEFFLINIENOGD")
    oeff_stops_feats = fetch_wfs("OEFFHALTESTOGD")

    ubahn_lines = []
    for f in ubahn_feats:
        p = f["properties"]
        linfo = int(p.get("LINFO") or 0)
        year = int(p.get("EROEFFNUNG_JAHR") or 1973)
        for line in extract_lines(f.get("geometry")):
            pts = simplify_pts([project(c[0], c[1]) for c in line], eps=4)
            flat = flatten_pts(pts)
            if len(flat) >= 4:
                ubahn_lines.append([linfo, year, flat])

    ubahn_stops = []
    for f in ubahn_stops_feats:
        p = f["properties"]
        geom = f.get("geometry")
        if not geom or geom.get("type") != "Point":
            continue
        lon, lat = geom["coordinates"][:2]
        x, y = project(lon, lat)
        linfo = int(p.get("LINFO") or 0)
        year = int(p.get("EROEFFNUNG_JAHR") or 1973)
        name = (p.get("HTXT") or "").strip()
        if name:
            ubahn_stops.append([x, y, linfo, year, name])

    ubahn_plan = []
    for f in ubahn_plan_feats:
        p = f["properties"]
        linfo = int(p.get("LINFO") or 0)
        name = (p.get("NAME") or f"U{linfo}").strip()
        phase = (p.get("KOMMENTAR") or "").strip()
        for line in extract_lines(f.get("geometry")):
            pts = simplify_pts([project(c[0], c[1]) for c in line], eps=6)
            flat = flatten_pts(pts)
            if len(flat) >= 4:
                ubahn_plan.append([linfo, name, phase, flat])

    sbahn_raw = []
    tram_raw = defaultdict(list)
    bus_raw = []
    for f in oeff_lines_feats:
        ltyp = str(f["properties"].get("LTYP") or "")
        if ltyp not in ("1", "2", "5", "6"):
            continue
        for line in extract_lines(f.get("geometry")):
            if not any(in_clip(c[0], c[1]) for c in line):
                continue
            pts = [project(c[0], c[1]) for c in line]
            if len(pts) < 2:
                continue
            if ltyp == "5":
                sbahn_raw.append(pts)
            elif ltyp in ("1", "6"):
                tram_raw[int(ltyp)].append(pts)
            elif ltyp == "2":
                bus_raw.append(pts)

    sbahn_lines = [
        flat
        for seg in stitch_polylines(sbahn_raw)
        if len(flat := flatten_pts(simplify_pts(seg, eps=8))) >= 4
    ]
    tram_lines = []
    for kind in (1, 6):
        for seg in stitch_polylines(tram_raw[kind]):
            flat = flatten_pts(simplify_pts(seg, eps=5))
            if len(flat) >= 4:
                tram_lines.append([kind, flat])
    bus_lines = [
        flat
        for seg in stitch_polylines(bus_raw)
        if len(flat := flatten_pts(simplify_pts(seg, eps=7))) >= 4
    ]

    sbahn_stop_raw = []
    tram_stop_raw = []
    bus_stop_raw = []
    for f in oeff_stops_feats:
        p = f["properties"]
        ltyp = p.get("LTYP")
        if ltyp not in (1, 2, 5):
            continue
        geom = f.get("geometry")
        if not geom or geom.get("type") != "Point":
            continue
        lon, lat = geom["coordinates"][:2]
        if not in_clip(lon, lat):
            continue
        x, y = project(lon, lat)
        rec = (x, y, p.get("HTXT") or "", p.get("HLINIEN") or "")
        if ltyp == 5:
            sbahn_stop_raw.append(rec)
        elif ltyp == 1:
            tram_stop_raw.append(rec)
        elif ltyp == 2:
            bus_stop_raw.append(rec)

    return {
        "ubahnLines": ubahn_lines,
        "ubahnStops": ubahn_stops,
        "ubahnPlan": ubahn_plan,
        "sbahnLines": sbahn_lines,
        "sbahnStops": dedupe_stops(sbahn_stop_raw, "sbahn", max_dist=350),
        "tramLines": tram_lines,
        "tramStops": dedupe_stops(tram_stop_raw, "tram", max_dist=240),
        "busLines": bus_lines,
        "busStops": dedupe_stops(bus_stop_raw, "bus", max_dist=240),
    }


def build_context():
    print("Fetching Stadt Wien city-context layers...")
    bez_feats = fetch_wfs("BEZIRKSGRENZEOGD")
    schutz_feats = fetch_wfs("SCHUTZZONEOGD")
    gem_feats = fetch_wfs("GEMBAUTENFLOGD")
    rad_feats = fetch_wfs("RADNETZOGD")
    school_feats = fetch_wfs("SCHULEOGD")
    uni_feats = fetch_wfs("UNIVERSITAETOGD")
    hosp_feats = fetch_wfs("KRANKENHAUSOGD")
    market_feats = fetch_wfs("MARKTOGD")

    districts = []
    for f in sorted(bez_feats, key=lambda x: int(x["properties"].get("BEZNR") or 0)):
        p = f["properties"]
        nr = int(p.get("BEZNR") or 0)
        name = (p.get("NAMEK") or "").strip()
        rings, center = project_simplify_rings(f.get("geometry"), eps=14, min_area=50.0)
        if rings:
            districts.append([nr, name, center[0], center[1], rings])

    protected = []
    for f in schutz_feats:
        name = (f["properties"].get("SLANG") or "").strip()
        rings, _ = project_simplify_rings(f.get("geometry"), eps=8, min_area=20.0)
        if rings:
            protected.append([name, rings])

    municipal = []
    for f in gem_feats:
        p = f["properties"]
        name = (p.get("HOFNAME") or p.get("ADRESSE") or "").strip()
        # Convert ALL-CAPS Hofname nicely if needed while keeping acronyms clean
        if name.isupper() and len(name) > 4:
            name = name.title()
        year = (p.get("BAUJAHR") or "").strip()
        units = int(p.get("WOHNUNGSANZAHL") or 0)
        rings, _ = project_simplify_rings(f.get("geometry"), eps=8, min_area=12.0)
        if rings:
            municipal.append([name, year, units, rings])

    bike_raw = defaultdict(list)
    for f in rad_feats:
        rang = 1 if (f["properties"].get("RANG") == "H") else 0
        for line in extract_lines(f.get("geometry")):
            pts = [project(c[0], c[1]) for c in line]
            if len(pts) >= 2:
                bike_raw[rang].append(pts)

    bike = []
    for kind in (1, 0):
        for seg in stitch_polylines(bike_raw[kind]):
            flat = flatten_pts(simplify_pts(seg, eps=9))
            if len(flat) >= 4:
                bike.append([kind, flat])

    def build_points(feats, name_fn, sub_fn):
        out = []
        for f in feats:
            geom = f.get("geometry")
            if not geom or geom.get("type") != "Point":
                continue
            lon, lat = geom["coordinates"][:2]
            if not in_clip(lon, lat):
                continue
            x, y = project(lon, lat)
            p = f["properties"]
            name = (name_fn(p) or "").strip()
            sub = (sub_fn(p) or "").strip()
            if name:
                out.append([x, y, name, sub])
        return out

    pois = {
        "school": build_points(
            school_feats,
            lambda p: p.get("NAME"),
            lambda p: p.get("ART_TXT") or p.get("ADRESSE"),
        ),
        "uni": build_points(
            uni_feats,
            lambda p: p.get("NAME"),
            lambda p: p.get("BEZEICHNUNG") or p.get("ADRESSE"),
        ),
        "hospital": build_points(
            hosp_feats,
            lambda p: (p.get("BEZEICHNUNG") or "").split(",")[0],
            lambda p: p.get("ADRESSE") or p.get("LANGTEXT"),
        ),
        "market": build_points(
            market_feats,
            lambda p: p.get("MARKT_TXT"),
            lambda p: p.get("ART_TXT"),
        ),
    }

    return {
        "districts": districts,
        "protected": protected,
        "municipal": municipal,
        "bike": bike,
        "pois": pois,
    }


def write_js(filename, var_name, data):
    path = DIST / filename
    text = (
        "/* © Stadt Wien – data.wien.gv.at, CC BY 4.0 */\n"
        f"window.{var_name}="
        + json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    path.write_text(text, encoding="utf-8")
    print(f"Wrote {path} ({len(text) / 1024:.1f} KB)")


if __name__ == "__main__":
    transit = build_transit()
    write_js("transit.js", "transit", transit)
    for k, v in transit.items():
        print(f"  transit.{k}: {len(v)}")

    context = build_context()
    write_js("context.js", "contextLayers", context)
    for k, v in context.items():
        if isinstance(v, dict):
            for pk, pv in v.items():
                print(f"  context.pois.{pk}: {len(pv)}")
        else:
            print(f"  context.{k}: {len(v)}")

"""Generate stand-alone OSM data (ODbL) from osmium GeoJSON sequences."""
from collections import defaultdict
from pathlib import Path
import math
import sys
import json
from shapely.geometry import shape, box
from shapely.ops import polylabel

SOURCE = Path(sys.argv[1])
CLIP = box(16.155, 48.10, 16.595, 48.33)
ROOT = Path(__file__).resolve().parents[1]
WORLD = 2**25


def point(pos):
    lon, lat = pos
    return [
        round(WORLD * (0.5 + lon / 360)) - 18300000,
        round(WORLD * (0.5 - math.asinh(math.tan(math.radians(lat))) / (2 * math.pi)))
        - 11630000,
    ]


def paths(filename):
    with (SOURCE / filename).open() as f:
        for line in f:
            if '"type":"Point"' in line:
                continue
            obj = json.loads(line.lstrip("\x1e"))
            yield obj["properties"], obj["geometry"]


def coords(path):
    return [n for c in path.coords for n in point(c)]


def polygons(geom):
    return [p for p in getattr(geom, "geoms", [geom]) if p.geom_type == "Polygon"]


areas = {}
for tags, data in paths("bounds.jsons"):
    if tags.get("ref:at:gkz") != "90001" or "ref:at:kgnr" not in tags:
        continue
    parts = polygons(shape(data).simplify(0.000035))
    largest = max(parts, key=lambda a: a.area)
    label = polylabel(largest, tolerance=0.0001)
    areas[int(tags["ref:at:kgnr"])] = [
        tags.get("official_name", tags["name"]),
        point(label.coords[0]),
        [coords(r) for p in parts for r in (p.exterior, *p.interiors)],
    ]

layers = defaultdict(list)
streets = {}
for file in ["map.jsons", "big.jsons"]:
    for tags, data in paths(file):
        if data["type"] == "LineString":
            if file == "big.jsons" or tags.get("tunnel") == "yes":
                continue
            highway = tags.get("highway", "").split("_")[0]
            if highway:
                layer = {
                    "motorway": 5,
                    "trunk": 5,
                    "primary": 4,
                    "secondary": 3,
                    "tertiary": 2,
                }.get(highway, 1)
            elif tags.get("waterway") in ("river", "canal"):
                layer = 6
            elif tags.get("railway") == "rail":
                layer = 7
            else:
                continue
            line = shape(data)
            if not CLIP.intersects(line):
                continue
            pts = coords(line.simplify(0.000015))
            if len(pts) < 4:
                continue
            layers[layer].append(pts)
            name = tags.get("name")
            if name and highway:
                best = max(
                    (
                        (math.hypot(u - x, v - y), x, y, u, v)
                        for x, y, u, v in zip(pts[::2], pts[1::2], pts[2::2], pts[3::2])
                    )
                )
                if best[0] > streets.get(name, [0])[0]:
                    streets[name] = [round(best[0]), *best[1:], layer]
        elif data["type"] == "MultiPolygon":
            if tags.get("natural") == "water" or tags.get("waterway") == "riverbank":
                layer = 10
            elif tags.get("natural") == "wood" or tags.get("landuse") == "forest":
                layer = 9
            elif tags.get("leisure") in ("park", "garden") or tags.get("landuse") in (
                "meadow",
                "grass",
                "cemetery",
                "vineyard",
                "allotments",
            ):
                layer = 8
            else:
                continue
            geom = shape(data)
            if geom.area < 0.00000012 or not CLIP.intersects(geom):
                continue
            if not CLIP.contains(geom):
                geom = geom.intersection(CLIP)
            for poly in polygons(geom.simplify(0.000028)):
                if poly.area > 0.00000012:
                    layers[layer].append(
                        [coords(r) for r in (poly.exterior, *poly.interiors)]
                    )


def write(name, data):
    print(name, len(data))
    (ROOT / f"dist/{name}.js").write_text(
        "/* © OpenStreetMap contributors, ODbL 1.0 */\nwindow."
        + name
        + "="
        + json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        + ";\n",
        encoding="utf-8",
    )


write("areas", areas)
write("streets", streets)
write("layers", layers)

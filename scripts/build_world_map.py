#!/usr/bin/env python3
"""Build static/data/world-map.json for the statistics board on the home page.

Run this script only to make the file again. It needs a network connection.
`scripts/verify.sh` does not run it.

The output has two parts:
- `rows`: a dot grid of the land. Each string is one row from north to south.
  The character "1" is a land dot. The grid shows land only. It has no borders.
- `points`: an approximate position [longitude, latitude] for each two-letter country code.

Sources (Natural Earth, public domain, https://www.naturalearthdata.com):
- Land polygons: ne_110m_land.
- Positions: the label point columns (LABEL_X, LABEL_Y) of ne_10m_admin_0_countries.
  The script reads only these columns and the code column. It does not use country shapes.

Usage: python3 scripts/build_world_map.py
"""
import json
import os
import urllib.request

BASE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
LAND_URL = BASE + "ne_110m_land.geojson"
COUNTRIES_URL = BASE + "ne_10m_admin_0_countries.geojson"

STEP = 3.0        # grid step in degrees
LON_MIN = -180.0
LAT_MAX = 84.0    # the grid goes from 84 N to 57 S (no Antarctica)
LAT_MIN = -57.0
OUT = os.path.join(os.path.dirname(__file__), "..", "static", "data", "world-map.json")


def fetch(url):
    with urllib.request.urlopen(url, timeout=120) as response:
        return json.load(response)


def rings_of(geometry):
    """Return a list of polygons. Each polygon is a list of rings."""
    if geometry["type"] == "Polygon":
        return [geometry["coordinates"]]
    return geometry["coordinates"]


def in_ring(lon, lat, ring):
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def build_rows(land):
    polygons = []
    for feature in land["features"]:
        for polygon in rings_of(feature["geometry"]):
            outer = polygon[0]
            lons = [p[0] for p in outer]
            lats = [p[1] for p in outer]
            polygons.append((min(lons), max(lons), min(lats), max(lats), polygon))

    def is_land(lon, lat):
        for lon0, lon1, lat0, lat1, polygon in polygons:
            if lon0 <= lon <= lon1 and lat0 <= lat <= lat1 and in_ring(lon, lat, polygon[0]):
                if not any(in_ring(lon, lat, hole) for hole in polygon[1:]):
                    return True
        return False

    cols = int(360 / STEP)
    count = int((LAT_MAX - LAT_MIN) / STEP)
    rows = []
    for r in range(count):
        lat = LAT_MAX - (r + 0.5) * STEP
        rows.append("".join(
            "1" if is_land(LON_MIN + (c + 0.5) * STEP, lat) else "0" for c in range(cols)))
    return rows


def build_points(countries):
    points = {}
    for feature in countries["features"]:
        p = feature["properties"]
        code = p.get("ISO_A2_EH") or ""
        if len(code) != 2 or not code.isalpha():
            continue
        # A code can have more than one row. Keep the row with the largest population.
        pop = p.get("POP_EST") or 0
        if code in points and points[code][2] >= pop:
            continue
        points[code] = (round(p["LABEL_X"], 1), round(p["LABEL_Y"], 1), pop)
    return {code: [v[0], v[1]] for code, v in sorted(points.items())}


def main():
    rows = build_rows(fetch(LAND_URL))
    points = build_points(fetch(COUNTRIES_URL))
    data = {"step": STEP, "lonMin": LON_MIN, "latMax": LAT_MAX, "rows": rows, "points": points}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as handle:
        json.dump(data, handle, separators=(",", ":"))
        handle.write("\n")
    dots = sum(row.count("1") for row in rows)
    print(f"{OUT}: {os.path.getsize(OUT)} bytes, {len(rows)} rows, {dots} land dots, {len(points)} points")


if __name__ == "__main__":
    main()

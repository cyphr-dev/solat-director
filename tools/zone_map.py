"""Writes src/data/zone-map.json: the outline of each JAKIM zone, to tell which one a place is in.

Needs shapely 2.1 or later. Run tools/zones.mjs and tools/places.mjs first. It stops when a place that JAKIM names falls in another zone.
District outlines: github.com/mptwaktusolat/jakim.geojson (CC BY-SA 4.0), so the file written here is under that licence too.
"""
import json
import re
import urllib.request

from shapely import coverage_simplify, make_valid, unary_union
from shapely.geometry import Point, box, shape

COMMIT = '1d149b3916e48173a969c2851fae13086b60184d'
URL = f'https://raw.githubusercontent.com/mptwaktusolat/jakim.geojson/{COMMIT}/malaysia.district-jakim.geojson'
zones = json.load(open('src/data/zones.json'))['zones']
districts = json.load(urllib.request.urlopen(URL))['features']

# That map still has the Sarawak zones of 2026. These are the twelve of 2027, by district.
SARAWAK = {
    'SWK03': 'Lawas, Limbang', 'SWK04': 'Belaga', 'SWK05': 'Miri, Marudi, Subis, Beluru, Telang Usan', 'SWK06': 'Sebauh, Bintulu, Tatau',
    'SWK07': 'Bukit Mabong, Kapit, Song', 'SWK08': 'Mukah, Dalat, Selangau, Kanowit, Sibu', 'SWK09': 'Matu, Daro, Julau, Pakan, Maradong, Sarikei, Tanjung Manis',
    'SWK10': 'Kabong, Saratok, Pusa, Betong, Lubok Antu, Sri Aman', 'SWK11': 'Simunjan, Tebedu, Serian, Asajaya, Samarahan', 'SWK12': 'Bau, Kuching, Lundu',
}
sarawak = {name: code for code, names in SARAWAK.items() for name in names.split(', ')}
parts = {}
for f in districts:
    p = f['properties']
    code = sarawak[p['name']] if p['state'] == 'SWK' else p['jakim_code']
    parts.setdefault(code, []).append((p['name'], make_valid(shape(f['geometry']))))
area = {code: unary_union([g for _, g in xs]) for code, xs in parts.items()}
district = lambda code, name: next(g for n, g in parts[code] if n == name)


def take(code, piece):
    """Gives a piece of the map to a zone, out of whichever had it."""
    for other in area:
        area[other] = area[other].difference(piece)
    area[code] = area[code].union(piece) if code in area else piece


# Zones that follow no district border. JAKIM names the places and publishes no line, so these circles and cuts are this app's estimate.
km = 1 / 111
around = lambda lat, lng, r, inside=None: (c := Point(lng, lat).buffer(r * km)) and (c.intersection(area[inside]) if inside else c)
take('SWK01', around(3.735, 115.479, 25, 'SWK05'))  # Bario
take('SWK01', around(3.974, 115.618, 20).intersection(unary_union([area['SWK03'], area['SWK05'], area['SWK01']])))  # Ba'kelalan
take('SWK02', around(4.95, 115.50, 7, 'SWK03'))  # Merapok
take('SWK11', around(1.65, 111.033, 10, 'SWK10'))  # Maludam, in the district of Betong
take('SWK08', around(2.823, 111.708, 5, 'SWK09'))  # Igan, on the border of Matu
take('PHG05', around(3.345, 101.83, 7, 'PHG04'))  # Genting Sempah, Janda Baik, Bukit Tinggi
take('PHG06', around(3.423, 101.793, 4, 'PHG04'))  # Genting Highlands
take('PHG06', around(3.712, 101.737, 4, 'PHG04'))  # Bukit Fraser
take('PHG07', district('PHG02', 'Rompin').intersection(box(103.25, 0, 105, 9)).difference(area['PHG01']))  # Rompin, Endau and Pontian, east of Muadzam Shah
take('SBH01', district('SBH02', 'Kinabatangan').intersection(box(117.65, 0, 120, 9)))  # Kota Kinabatangan, Bukit Garam and Sukau, east of Kuamut
take('PRK07', around(4.862, 100.793, 2.5))  # Bukit Larut
take('KDH07', around(5.787, 100.435, 1.5))  # the top of Gunung Jerai
take('SBH06', around(6.075, 116.558, 2.5))  # the top of Gunung Kinabalu
assert sorted(area) == sorted(zones), set(area) ^ set(zones)

codes = sorted(area)
slim = dict(zip(codes, coverage_simplify([area[c] for c in codes], 0.003)))


def find(lat, lng):
    """The same search as zoneAt in src/lib/malaysia.ts: the zone around the point, or the nearest within 2 km."""
    p = Point(lng, lat)
    d, code = min((slim[c].distance(p), c) for c in codes)
    return code if d < 2 * km else None


cities = json.load(open('src/data/cities.json'))
malaysia = cities['countries'].index('Malaysia')
places = [(x[0], cities['states'][x[1]], x[3], x[4]) for x in cities['places'] if x[2] == malaysia]
key = lambda s: re.sub(r"[^a-z]", '', s.lower())
wrong, known = [], set()
for name, state, lat, lng in places:
    got = find(lat, lng)
    if not got:
        wrong.append(f'{name}, {state} ({lat}, {lng}) is in no zone')
    for code, z in zones.items():
        same = z['state'] == state or (z['state'] == 'Wilayah Persekutuan' and state in z['areas'])
        if same and key(name) in map(key, re.split(r'[,()]', z['areas'])):
            known.add((code, key(name)))
            if got != code and name != 'Mulu':  # GeoNames has a village in Betong by this name, not the one in Miri
                wrong.append(f'{name}, {state} ({lat}, {lng}) is in {got}, but JAKIM has it in {code}')
missing = [f'{code} {a.strip()}' for code, z in zones.items() for a in re.split(r'[,()]', z['areas']) if a.strip() and (code, key(a)) not in known]
print('Named by JAKIM, with no such place in the search:', '; '.join(missing))
print('\n'.join(wrong))

rings = {}
for code in codes:
    g = slim[code]
    polys = [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and not p.is_empty]
    # Whole thousandths of a degree, longitude then latitude. A hole is one more ring, since a point in it crosses two.
    rings[code] = [[round(v * 1000) for xy in r.coords[:-1] for v in xy] for p in polys for r in (p.exterior, *p.interiors) if len(r.coords) > 3]
open('src/data/zone-map.json', 'w').write('{\n' + ',\n'.join(f'"{c}":{json.dumps(r, separators=(",", ":"))}' for c, r in rings.items()) + '\n}\n')
print(len(codes), 'zones,', len(places), 'places in Malaysia,', len(wrong), 'to look at')
if wrong:
    raise SystemExit(1)

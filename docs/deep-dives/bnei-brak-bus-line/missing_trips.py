import json, sys, urllib.parse, urllib.request, collections
A="https://open-bus-stride-api.hasadna.org.il"
def get(path, **q):
    out=[]; off=0
    while True:
        q2=dict(q, limit=10000, offset=off)
        u=A+path+"?"+urllib.parse.urlencode(q2)
        d=json.load(urllib.request.urlopen(u, timeout=180))
        out+=d
        if len(d)<10000: return out
        off+=10000
days=sys.argv[1:]
res={}
for day in days:
    f=dict(gtfs_route__date_from=day, gtfs_route__date_to=day, gtfs_route__route_long_name_contains="בני ברק")
    g=get("/gtfs_rides/list", **f)
    s=get("/siri_rides/list", **f)
    done={r["gtfs_ride_id"] for r in s if r.get("gtfs_ride_id")}
    res[day]=[(r["id"], r.get("gtfs_route__agency_name") or r.get("gtfs_route__operator_ref"), r.get("gtfs_route__route_short_name"), r.get("gtfs_route__route_long_name",""), r["start_time"], r["id"] in done) for r in g]
    print(day, len(g), "planned", sum(x[-1] for x in res[day]), "seen", file=sys.stderr)
json.dump(res, open("rides.json","w"), ensure_ascii=False)

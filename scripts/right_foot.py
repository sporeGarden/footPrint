"""Join bounded sporePrint references to an existing geographic receipt. No network."""
from pathlib import Path
import hashlib
import json

INDEX = Path(__file__).with_name("right_foot.json")
HOME = "https://protokarya.github.io/sporePrint/"


def attach(result, west, south, east, north, inside):
    # The map remains usable if the optional corpus was omitted or has a bad record.
    try:
        raw = INDEX.read_bytes()
        data = json.loads(raw)
        if data["schema"] != 1:
            raise ValueError("schema")
        visible = [p for p in data["points"] if inside(p["lat"],p["lon"],west,south,east,north)]
        for p in result["left_foot"]["places"]:
            if p["id"] in data["places"]:
                visible.append(dict(id=p["id"],label=p["name"],lat=p["lat"],lon=p["lon"],
                                    docs=data["places"][p["id"]],role="Regional literature",source="places"))
        ties = {}
        for p in visible:
            for key in p["docs"]:
                ties.setdefault(key,[]).append(p)
        refs=[]
        for key, matches in ties.items():
            d=data["documents"][key]
            if not d["href"].startswith(HOME):
                raise ValueError("unexpected publication host")
            label = matches[0]["label"] if len(matches)==1 else str(len(matches))+" catalog references"
            refs.append(dict(id="sporeprint:"+key,role="publication",href=d["href"],name=d["title"],
                             kind=d["kind"],scope=d["scope"],status=d.get("status",""),
                             related=label, matches=len(matches),sha256=d["sha256"]))
        if len(refs)>16 or len(result["right_foot"])+len(refs)>128:
            raise ValueError("reference budget")
        positions = {}
        for p in visible:
            pos=positions.setdefault((p["lat"],p["lon"]),dict(lat=p["lat"],lon=p["lon"],items=[]))
            pos["items"].append(dict(id=p["id"],label=p["label"],role=p["role"],docs=p["docs"]))
        summary=dict(state="linked" if refs else "no-match",revisions=data["revisions"],
                     index_sha256=hashlib.sha256(raw).hexdigest(),
                     associations=len(visible),positions=len(positions),
                     points=list(positions.values()) if len(positions)<=12 else [])
        if len(json.dumps([summary,refs]))>14000:
            raise ValueError("corpus budget")
    except (OSError,ValueError,TypeError,KeyError,AttributeError):
        result["corpus"]={"state":"unavailable"}
        return
    result["corpus"]=summary
    result["right_foot"].extend(refs)

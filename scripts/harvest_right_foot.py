"""Build the public Right Foot projection from pinned Git blobs. Python 3.11+.
Run from FootPrint with sporePrint, airSpring and groundSpring checkout paths.
No notebook execution, network calls or private location files.
"""
import collections
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tomllib
import zipfile

PINS = dict(sporePrint="9347be57e21ffbcd7df47df8df815d400b72a0b2",
            airSpring="aae33789dbcd0d81fdd72a1d54555e9f269e5e84",
            groundSpring="cddc85580c1d0980813c3616c9b3599ade9bfce0")
ORIGIN = "https://protokarya.github.io/sporePrint/"


def harvest(spore, air, ground):
    paths = dict(zip(PINS, (spore,air,ground)))
    def git(repo,*args):
        return subprocess.check_output(["git","-C",str(paths[repo]),*args])
    def read(repo,file):
        return git(repo,"show",PINS[repo]+":"+file)
    def fixture(repo,file):
        return json.loads(read(repo,file))

    archive = zipfile.ZipFile(io.BytesIO(git("sporePrint","archive","--format=zip",PINS["sporePrint"],"content")))
    markdown = [name for name in archive.namelist() if name.endswith(".md")]
    candidates = {}
    for name in markdown:
        text = archive.read(name).decode("utf-8-sig")
        for term in ("Yellowstone","Michigan Crop Water Atlas","East Lansing","New Madrid","FAO-56","LTEE","CompChem"):
            if term.casefold() in text.casefold():
                candidates.setdefault(term,[]).append(name)
    print("Markdown:",len(markdown),"mention counts:",{k:len(v) for k,v in candidates.items()})
    docs = {}
    def doc(key,path,anchor,kind,scope):
        file = "content/"+path+".md"
        raw = read("sporePrint",file)
        text = raw.decode("utf-8-sig")
        meta = tomllib.loads(text.split("+++",2)[1])
        if meta.get("draft") or meta.get("render") is False or anchor not in text:
            raise ValueError(file)
        url = ORIGIN+path.replace("_","-")+"/"
        item = dict(title=meta["title"],href=url,kind=kind,scope=scope,
                    source=file,sha256=hashlib.sha256(raw).hexdigest())
        extra = meta.get("extra",{})
        if "spore_status" in extra:
            item["status"]=extra["spore_status"]
            if extra.get("modules_total"):
                item["modules"] = str(extra["modules_pass"])+"/"+str(extra["modules_total"])
        docs[key]=item

    lab="lab/notebooks/"
    doc("atlas",lab+"018-michigan-crop-water-atlas","benchmark_atlas.json","Notebook","Catalog coverage only. No station results or 80-year series inferred.")
    doc("gap",lab+"exp-002-observation-gap","benchmark_observation_gap.json","Notebook","ERA5 grid versus airport station. The notebook also includes synthetic fallbacks.")
    doc("thorn",lab+"021-thornthwaite-et0","East Lansing","Notebook","East Lansing example. City context only, not a point observation.")
    doc("quake",lab+"exp-005-seismic","benchmark_seismic.json","Notebook","Synthetic New Madrid scenario. No recorded event or live waveforms.")
    doc("domain",lab+"05-domain-deep-dive","Michigan Crop Water Atlas","Notebook","Background on the Michigan pipeline.")
    doc("fao",lab+"001-fao56-penman-monteith","Bangkok","Notebook","Method reference. Latitude-only examples are not plotted.")
    doc("ltee",lab+"13-ltee-anderson-fitness","LTEE","Notebook","Research model. No geographic association assigned.")
    for key,path,scope in [
        ("review","02_literature_review","Historical discussion of Yellowstone hot springs."),
        ("theory","03_theoretical_framework","Regional example in the theoretical framework."),
        ("validation","14_biological_validation","Proposal mentioning Yellowstone. No local validation inferred.")]:
        doc(key,"thesis/"+path,"Yellowstone","Thesis",scope)
    doc("results","thesis/09_results_airspring","East Lansing","Thesis","Regional airSpring results, independent of this location index.")
    doc("air","lab/spores/airspring-agricultural-meteorology","Michigan","Gallery","Package metadata, not a validation receipt.")
    doc("ground","lab/spores/groundspring-ltee-measurement","LTEE","Gallery","Package status is distinct from one synthetic module.")
    doc("chem","lab/spores/hotspring-compchem-guidestone","CompChem","Gallery","One module remains pending.")
    doc("litho","lab/lithospore","LTEE","Lab","LTEE research package. No geographic assignment.")
    doc("summary","lab/airspring-validation-summary","Michigan Crop Water Atlas","Lab","Published summary, not an execution in this view.")
    raw=read("sporePrint","static/instrument/index.html")
    if b'activate-computation' not in raw:
        raise ValueError("Check instrument activation")
    docs["instrument"]=dict(title="FAO-56 instrument",kind="Instrument",href=ORIGIN+"instrument/index.html",
        scope="Opens separately. Runs only on activation.",source="static/instrument/index.html",
        sha256=hashlib.sha256(raw).hexdigest())

    station_file="scripts/atlas_stations.json"
    stations=fixture("airSpring",station_file)["stations"]
    bench=fixture("airSpring","control/atlas/benchmark_atlas.json")["stations"]
    buckets=collections.defaultdict(list)
    for k in stations:
        buckets[k.split("_")[0]].append(k)
    print("Atlas catalog, benchmark, exact keys:",len(stations),len(bench),len(stations.keys() & bench.keys()))
    print("Prefix collisions:",{k:v for k,v in buckets.items() if len(v)>1})
    print("Benchmark spans:",collections.Counter((r["n_days"],r["n_years"]) for r in bench.values()))
    print("Same key set as prefixes:",set(bench)==set(buckets))
    points=[]
    def add(key,name,loc,links,role,src):
        lat,lon=loc["lat"],loc["lon"]
        if not (-90<=lat<=90 and -180<=lon<=180):
            raise ValueError(key)
        points.append(dict(id=key,label=name,lat=lat,lon=lon,docs=links,role=role,source=src))
    for k,row in sorted(stations.items()):
        links=["atlas","air","domain","results","summary","fao","instrument"]
        if k=="east_lansing":
            links.insert(0,"thorn")
        add("atlas:"+k,row["name"],row,links,"ERA5 atlas reference","atlas")
    obs="control/observation_gap/benchmark_observation_gap.json"
    loc=fixture("groundSpring",obs)["location"]
    add("gap:grid","East Lansing / MSU",loc["open_meteo"],["gap"],"ERA5 grid point","gap")
    station=loc["noaa_cdo"]
    add("gap:"+station["station_id"],station["name"],station,["gap"],"GHCND reference station","gap")
    seismic="control/seismic/benchmark_seismic.json"
    scenario=fixture("groundSpring",seismic)["test_scenario"]
    for row in scenario["stations"]:
        add("seismic:"+row["code"],row["code"],row,["quake"],"Synthetic scenario station","seismic")
    # The synthetic quake source is deliberately excluded.
    return dict(schema=1,revisions=PINS,documents=docs,points=points,
        sources={"atlas":"airSpring/"+station_file,"gap":"groundSpring/"+obs,"seismic":"groundSpring/"+seismic},
        places={"yellowstone":["review","theory","validation"]})


if __name__=="__main__":
    result=harvest(*sys.argv[1:])
    dest=Path(__file__).with_name("right_foot.json")
    dest.write_bytes((json.dumps(result,ensure_ascii=False,sort_keys=True,indent=2)+"\n").encode())
    print(len(result["documents"]),"resources;",len(result["points"]),"fixture and catalog associations")

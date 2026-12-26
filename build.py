from pathlib import Path
import json, sys, subprocess

root = Path(sys.argv[1])
def read(path):
    return Path(path).read_text(encoding="utf8")

def bundle(tag, sha):
    result = {}
    for name in "track engine art sound launch game".split():
        path = f"assets/{name}.js"
        result[name] = subprocess.check_output(
            ["git", "-C", str(root), "show", f"{sha}:{path}"]
        ).decode("utf8")
    return dict(tag=tag, sha=sha, files=result)

engines = [bundle("v3.0.0-beta.1","60e17f407eb30e454612c8fb1040d8a492fff907"),
           bundle("v2.5.4","b669fa2edf26fadf59e8e3c2a4ba8734b81b1145"),
           bundle("v2.5.3","d0148409f38930cbdc21676d923f447bc18d72dd")]
template = read("studio.html").replace("/*CSS*/",read("studio.css"))
data = json.dumps([engines,template,read("studio.js"),read("testdrive.js")]).replace("<",r"\u003c")
page = read("shell.html").replace("/*BOOT*/","const studioData="+data+";\n"+read("versions.js"))
Path("Trashonaut-Studio.html").write_text(page,encoding="utf8")

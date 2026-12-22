#!/usr/bin/env python3
"""Build the body of the app, Forma IV, from the MakeHuman data beside it.

    python3 tools/body/forma/build.py             # builds, checks the digest
    python3 tools/body/forma/build.py --install   # … and copies it to public/models/
    python3 tools/body/forma/build.py --record    # a deliberate change: writes the digest
    python3 tools/body/forma/build.py --from=cut # begins at a step: half, sculpt, cut, bake, pack

README.md says what each step does and what it needs. About five minutes on
four cores; everything between lies in tools/body/out/forma/, ignored by git.
"""
import hashlib, json, os, shutil, subprocess, sys, time
from pathlib import Path
HERE=Path(__file__).resolve().parent; ROOT=HERE.parents[2]; WORK=HERE.parent/'out'/'forma'; DIGEST=HERE/'digest.json'
STEPS=[('half.py','the cage, posed, fitted to the outline and refined'),('sculpt.py','the muscles'),('cut.py','face, shorts and groups'),('bake.py','light and hollows')]
def main():
    (WORK/'out').mkdir(parents=True,exist_ok=True); env=dict(os.environ,PYTHONPATH=str(HERE),PYTHONDONTWRITEBYTECODE='1',OPENBLAS_NUM_THREADS='1')
    first=next((i for i,(script,_) in enumerate(STEPS) if '--from='+script[:-3] in sys.argv),4 if '--from=pack' in sys.argv else 0)
    for script,what in STEPS[first:]:
        t=time.time(); print(f'{script:<10} {what}',flush=True); subprocess.run([sys.executable,str(HERE/script)],cwd=WORK,env=env,check=True,stdout=open(WORK/'out'/(script+'.log'),'w')); print(f'           {time.time()-t:.0f} s',flush=True)
    out=WORK/'momentum-body.glb'; subprocess.run(['node',str(HERE/'pack.mjs'),'out/raw',str(out)],cwd=WORK,check=True,stdout=open(WORK/'out'/'pack.log','w'))
    made={'bytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}; print(made)
    if '--record' in sys.argv: DIGEST.write_text(json.dumps(made,indent=2)+'\n')
    elif made!=json.loads(DIGEST.read_text()): sys.exit('not the body that digest.json records — another version of a library, or a change; --record keeps it')
    if '--install' in sys.argv: shutil.copyfile(out,ROOT/'public'/'models'/'momentum-body.glb'); print('installed')
if __name__=='__main__': main()

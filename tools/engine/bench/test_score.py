"""The gate must fail when it should: python3 test_score.py"""
import json, os, shutil, subprocess, sys, tempfile
H = os.path.dirname(os.path.abspath(__file__)); T = tempfile.mkdtemp()
for f in ('score.py', 'refs.json'): shutil.copy(os.path.join(H, f), T)
C = json.load(open(os.path.join(H, 'refs.json')))[0]['code']; fails = 0
def run(name, hide=False, cards=(), t=5000, **k):
    return dict(name=name, variant='x', family='plain', hide=hide, code=C, segments=[dict(a=0, b=20, code=C, at=100, rate=1)], list=[dict(level=l, code=c, start=s, clipA=0, clipB=20, copies=[]) for l, c, s in cards], ms=t, **k)
def go(rows, *fl):
    f = os.path.join(T, 'r.jsonl'); open(f, 'w').write('\n'.join(map(json.dumps, rows)))
    return subprocess.run([sys.executable, os.path.join(T, 'score.py'), *fl, f], capture_output=True, text=True)
def ok(c, m):
    global fails; print('PASS' if c else 'FAIL', m); fails += not c
R, W = ('confirmed', C, 100), ('confirmed', 'e:RD:zzz.mp3', 3)
base = [run('a', cards=[R]), run('b', cards=[R]), run('c'), run('a', True)]
ok(go(base, '--save').returncode == 0, 'a clean run is saved as the baseline')
ok(go(base).returncode == 0, 'the same run passes')
ok(go([run('a'), *base[1:]]).returncode == 1, 'a lost clip fails')
ok(go([base[0], base[1], run('c', cards=[R]), base[3]]).returncode == 0, 'a gained clip passes')
ok(go([*base[:3], run('a', True, [W])]).returncode == 1, 'a wrong Confirmed card with the recording hidden fails')
ok(go([*base[:3], run('a', True, [('possible',) + W[1:]])]).returncode == 1, 'an extra wrong Possible card fails')
ok(go(base[:3]).returncode == 1, 'a missing run fails')
ok(go([run('a', error='Timeout'), *base[1:]]).returncode == 1, 'a clip that could not be run fails')
ok(go([run('a', cards=[('confirmed', C, 140)]), run('b', cards=[('confirmed', C, 140)]), *base[2:]]).returncode == 1, 'wrong start times fail')
ok(go([run('a', cards=[R], t=9000), *base[1:]], '--times').returncode == 1 and go([run('a', cards=[R], t=9000), *base[1:]]).returncode == 0, 'slower fails only with --times')
shutil.rmtree(T); print('all passed' if not fails else '%d failed' % fails); sys.exit(fails > 0)

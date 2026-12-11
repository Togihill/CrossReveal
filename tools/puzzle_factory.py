#!/usr/bin/env python3
"""CrossReveal production foundation. Generate from editorially curated word/clue banks.
Run from repository root: python3 tools/puzzle_factory.py bank.json
Bank format: {"target":"...", "entries":[{"w":"WORD","cl":"Clue"}, ...], "count":10}
Outputs candidate JSON only; never modifies live schedules.
"""
import json, re, random, sys
from pathlib import Path
from collections import Counter

def validate(entries, marks=None, target=None):
    grid, owners, expected = {}, {}, set()
    words = set()
    for i,e in enumerate(entries):
        w,d,r,c = e['w'],e['d'],e['r'],e['c']
        if not re.fullmatch('[A-Z]{2,}',w) or w in words or not e['cl'].strip() or d not in ('A','D'):
            raise ValueError('Invalid entry')
        words.add(w)
        expected.add((d,r,c,w))
        for j,ch in enumerate(w):
            k=(r+(j if d=='D' else 0),c+(j if d=='A' else 0))
            if k in grid and grid[k]!=ch: raise ValueError('Crossing mismatch')
            if d in owners.get(k,{}): raise ValueError('Overlapping entries')
            grid[k]=ch
            owners.setdefault(k,{})[d]=i
    if not grid: raise ValueError('Empty grid')
    actual=set()
    for r,c in grid:
        for d,dr,dc in [('A',0,1),('D',1,0)]:
            if (r-dr,c-dc) in grid: continue
            s=''; a,b=r,c
            while (a,b) in grid:
                s+=grid[a,b]; a+=dr; b+=dc
            if len(s)>1: actual.add((d,r,c,s))
    if actual!=expected: raise ValueError('Unexpected run')
    seen=set(); todo=[next(iter(grid))]
    while todo:
        k=todo.pop()
        if k in seen or k not in grid: continue
        seen.add(k); r,c=k
        todo.extend([(r+1,c),(r-1,c),(r,c+1),(r,c-1)])
    if seen!=set(grid): raise ValueError('Disconnected grid')
    if marks is not None:
        keys=[tuple(map(int,k.split(','))) for k in marks]
        if len(set(keys))!=len(keys) or any(k not in grid for k in keys) or Counter(grid[k] for k in keys)!=Counter(target):
            raise ValueError('Invalid mystery letters')
    return grid

def signature(entries):
    return tuple(sorted(e['w'] for e in entries))

def generate(bank, attempts=300):
    target=bank['target'].upper()
    if not re.fullmatch('[A-Z]{3,}',target): raise ValueError('Invalid target')
    pool=bank['entries']; count=bank.get('count',10)
    for _ in range(attempts):
        words=random.sample(pool,len(pool))
        first=words.pop()
        placed=[dict(first,r=0,c=0,d='A')]
        while len(placed)<count:
            grid=validate(placed); options=[]
            for e in words:
                for (r,c),ch in grid.items():
                    for j,x in enumerate(e['w']):
                        if x!=ch: continue
                        for d in ('A','D'):
                            p=dict(e,r=r-(j if d=='D' else 0),c=c-(j if d=='A' else 0),d=d)
                            try: g=validate(placed+[p])
                            except ValueError: continue
                            h=max(k[0] for k in g)-min(k[0] for k in g)+1
                            w=max(k[1] for k in g)-min(k[1] for k in g)+1
                            if max(h,w)<=15: options.append((h*w+random.random()*12,p,e))
            if not options: break
            _,p,e=min(options,key=lambda x:x[0]); placed.append(p); words.remove(e)
        if len(placed)!=count: continue
        g=validate(placed); r0=min(r for r,c in g); c0=min(c for r,c in g)
        for e in placed: e['r']-=r0; e['c']-=c0
        g=validate(placed); marks=[]; available=list(g); random.shuffle(available)
        for ch in target:
            k=next((k for k in available if g[k]==ch),None)
            if k is None: break
            available.remove(k); marks.append('%d,%d'%k)
        if len(marks)!=len(target): continue
        random.shuffle(marks); validate(placed,marks,target)
        return {'entries':placed,'marks':marks,'target':target,'rows':max(r for r,c in g)+1,'cols':max(c for r,c in g)+1}
    raise RuntimeError('No valid candidate; expand curated word bank')

if __name__=='__main__':
    print(json.dumps(generate(json.loads(Path(sys.argv[1]).read_text())),indent=2))

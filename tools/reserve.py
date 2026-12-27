#!/usr/bin/env python3
"""Offline whole-repository audit and safe future-only reserve preparation."""
import ast, collections, datetime as dt, json, re, sys, random
from pathlib import Path
from zoneinfo import ZoneInfo
from puzzle_factory import validate, generate

ROOT=Path(__file__).resolve().parents[1]
def literal(s):
    try: return json.loads(s)
    except json.JSONDecodeError: return ast.literal_eval(re.sub(r'([{,])(\s*)([a-zA-Z]+):',r'\1\2"\3":',s))
def read_puzzle(p):
    s=p.read_text()
    e=literal(re.search(r'^const data=(.*);$',s,re.M).group(1))
    m,t=re.search(r'^const marks=(\[.*?\]),target=[\'"]([A-Z]+)[\'"]',s,re.M).groups()
    marks=literal(m)
    r,c=map(int,re.search(r'const actual=\[\];for\(let r=0;r<(\d+);r\+\+\)for\(let c=0;c<(\d+);',s).groups())
    return e,marks,t,r,c,s
def signatures(e,t):
    cells={}
    for x in e:
        for j,ch in enumerate(x['w']):
            cells[x['r']+(j if x['d']=='D' else 0),x['c']+(j if x['d']=='A' else 0)]=ch
    r0=min(r for r,c in cells); c0=min(c for r,c in cells)
    return (tuple(sorted((r-r0,c-c0,ch) for (r,c),ch in cells.items())),tuple(sorted(x['w'] for x in e)),t)
def level(d): return ['Easy','Easy','Medium','Medium','Medium','Hard','Hard'][d.weekday()]
def audit():
    raw=(ROOT/'daily.js').read_text()
    schedule=json.loads(re.search(r'const schedule=(\[.*?\]);',raw).group(1))
    records={}; signatures_by_file={}; errors={}
    for p in sorted(ROOT.rglob('*.html')):
        if '.git' in p.parts: continue
        e,m,t,r,c,s=read_puzzle(p)
        name=str(p.relative_to(ROOT)); signatures_by_file[name]=signatures(e,t)
        try:
            g=validate(e,m,t)
            assert all(0<=a<r and 0<=b<c for a,b in g),'out of bounds'
            assert int(re.search(r'grid-template-columns:repeat\((\d+),',s).group(1))==c,'CSS grid width'
            order=literal(re.search(r'let current=0,order=(\[.*?\])',s).group(1))
            assert sorted(order)==list(range(len(m))),'invalid rack order'
            if name.startswith('daily-'):
                date=name[6:-5]
                assert f'CRDaily.record(\'{date}\',' in s,'wrong completion date'
                assert all(re.search(r'crossreveal-daily-'+re.escape(date)+r'(?:-[a-zA-Z0-9]+)?-'+suffix+r'(?=[\'"])',s) for suffix in ('save','completed')),'wrong storage keys'
            records[name]=(e,m,t,r,c,s)
        except (ValueError,AssertionError) as exc: errors[name]=str(exc)
    return raw,schedule,records,signatures_by_file,errors

def reserve(today, schedule, sigs, errors):
    bydate={x[0]:x for x in schedule}
    valid=[]; gaps=[]
    for n in range(1,31):
        d=today+dt.timedelta(days=n); date=d.isoformat(); name=f'daily-{date}.html'
        row=bydate.get(date)
        if not row or name not in sigs: gaps.append((date,'missing')); continue
        if row[2]!=level(d): gaps.append((date,'difficulty')); continue
        if name in errors: gaps.append((date,errors[name])); continue
        if any(other!=name and any(a==b for a,b in zip(sigs[name],sig)) for other,sig in sigs.items()):
            gaps.append((date,'duplicate')); continue
        if row[1] is not None: gaps.append((date,'recycled assignment')); continue
        valid.append(date)
    return valid,gaps
def scramble_order(letters, target):
    """Generate a well-mixed initial rack, without changing the gold cells."""
    n=len(target)
    if collections.Counter(letters)!=collections.Counter(target):
        raise ValueError('Mystery letters do not match target')
    # Reject any cyclic rotation of the word or its reversal. Also require
    # at least half the positions to differ from the answer.
    forbidden={word[i:]+word[:i] for word in (target,target[::-1]) for i in range(n)}
    minimum=max(2,(n+1)//2)
    order=list(range(n))
    for _ in range(256):
        random.shuffle(order)
        scrambled=''.join(letters[i] for i in order)
        if scrambled not in forbidden and sum(a!=b for a,b in zip(scrambled,target))>=minimum:
            return order
    # Never loop forever on a very short or repetitive target. The reserve
    # preparer can try a different curated bank rather than publish it.
    raise RuntimeError('No sufficiently mixed mystery-word rack')

def render(date, difficulty, bank, candidate):
    # Keep the established game logic, storage and keyboard UI intact.
    s=(ROOT/'daily-2027-01-04.html').read_text()
    s=s.replace('2027-01-04',date).replace('Easy',difficulty)
    s=s.replace(': At the Playground','')
    s=re.sub(r'^const data=.*;$','const data='+json.dumps(candidate['entries'],ensure_ascii=False,separators=(',',':'))+';',s,flags=re.M)
    s=re.sub(r'^const marks=.*?target=[\'"][A-Z]+[\'"]',lambda _: 'const marks='+json.dumps(candidate['marks'])+",target='"+candidate['target']+"'",s,flags=re.M)
    n=len(candidate['marks'])
    grid=validate(candidate['entries'],candidate['marks'],candidate['target'])
    letters=''.join(grid[tuple(map(int,k.split(',')))] for k in candidate['marks'])
    order=scramble_order(letters,candidate['target'])
    s=re.sub(r'let current=0,order=\[.*?\]', 'let current=0,order='+json.dumps(order),s)
    s=s.replace('r<9;',f"r<{candidate['rows']};").replace('c<8;',f"c<{candidate['cols']};")
    s=s.replace('grid-template-columns:repeat(8,',f"grid-template-columns:repeat({candidate['cols']},")
    s=s.replace('0/5',f'0/{n}').replace('Collect all nine gold letters first.','Collect all gold letters first.')
    hints=['Think about the connection between the clues.',bank['hint'],'Starts with '+candidate['target'][0]+'.']
    s=re.sub(r"(?<=textContent=)\[.*?\](?=\[Math.min\(hintCount)",lambda _:json.dumps(hints,ensure_ascii=False),s)
    return s

def banks():
    for line in (ROOT/'tools/word_banks.txt').read_text().splitlines():
        if not line.strip(): continue
        difficulty,target,hint,words,theme=line.split('|',4)
        theme=theme.strip()
        if not theme or target in re.sub(r'[^A-Z]','',theme.upper()):
            raise ValueError('Missing or revealing public theme in word bank')
        entries=[dict(zip(('w','cl'),v.split(':',1))) for v in words.split(';')]
        yield {'level':difficulty,'target':target,'hint':hint,'theme':theme,'entries':entries,'count':{'Easy':8,'Medium':11,'Hard':15}[difficulty]}

def prepare(today, raw, schedule, sigs, errors, gaps):
    if not gaps: return []
    bydate={x[0]:x for x in schedule}
    staged={}
    for date,reason in gaps[:10]:
        d=dt.date.fromisoformat(date); difficulty=level(d)
        assert d>today
        name=f'daily-{date}.html'
        # Only replace explicitly recycled future assignments; never overwrite a fresh file.
        if (ROOT/name).exists() and (not bydate.get(date) or bydate[date][1] is None):
            raise RuntimeError(f'Manual review needed for existing {date}: {reason}')
        for bank in banks():
            if bank['level']!=difficulty or any(bank['target']==v[2] for v in sigs.values()): continue
            low,high={'Easy':(5,6),'Medium':(7,8),'Hard':(8,10)}[difficulty]
            if not low<=len(bank['target'])<=high: continue
            # Do not reveal the mystery word in a crossword clue or answer.
            target_pattern=r'\b'+re.escape(bank['target'])+r'\b'
            if any(x['w']==bank['target'] or re.search(target_pattern,x['cl'],re.I) for x in bank['entries']): continue
            random.seed(date+bank['target'])
            try: candidate=generate(bank,attempts=30)
            except RuntimeError: continue
            sig=signatures(candidate['entries'],candidate['target'])
            if any(any(a==b for a,b in zip(sig,v)) for v in sigs.values()): continue
            try: staged[name]=render(date,difficulty,bank,candidate)
            except RuntimeError: continue
            sigs[name]=sig; bydate[date]=[date,None,difficulty,bank['theme']]; break
        else:
            print(f'No unused curated bank for {date}; stopping in chronological order')
            break
    if not staged: return []
    # Dates already in the schedule are preserved; update only the schedule literal.
    new_schedule=sorted(bydate.values())
    updated=re.sub(r'const schedule=\[.*?\];','const schedule='+json.dumps(new_schedule,separators=(',',':'))+';',raw,count=1)
    # Local writes only: review/test then publish as one non-forced Git commit.
    for name,s in staged.items(): (ROOT/name).write_text(s)
    (ROOT/'daily.js').write_text(updated)
    _,sch,_,sig,err=audit()
    valid,remaining=reserve(today,sch,sig,err)
    assert all(name[6:-5] in valid for name in staged), 'Generated puzzle failed after rendering'
    print(f'Prepared {len(staged)} dates; reserve {len(valid)}/30; remaining {remaining}')
    return list(staged)

def verify_live(require_full=True):
    import urllib.request
    from urllib.parse import quote
    today=dt.datetime.now(ZoneInfo('America/Chicago')).date()
    _,schedule,_,sigs,errors=audit()
    valid,gaps=reserve(today,schedule,sigs,errors)
    for name in ['daily.js']+[f'daily-{d}.html' for d in valid]:
        url='https://togihill.github.io/CrossReveal/'+quote(name)+'?verify='+str(int(dt.datetime.now().timestamp()))
        with urllib.request.urlopen(url,timeout=15) as response:
            if response.read()!=(ROOT/name).read_bytes(): raise RuntimeError('Deployment mismatch: '+name)
    print(f'Deployed schedule and {len(valid)} future puzzle files byte-for-byte verified')
    if gaps and require_full: raise RuntimeError('Incomplete reserve: '+str(gaps))
    if gaps: print(f'Coverage incomplete: {len(valid)}/30 valid future dates')

if __name__=='__main__':
    today=dt.datetime.now(ZoneInfo('America/Chicago')).date()
    raw,schedule,records,sigs,errors=audit()
    valid,gaps=reserve(today,schedule,sigs,errors)
    print(f'Audited {len(sigs)} puzzle files; {len(valid)}/30 valid future dates')
    print('Structural issues:',errors)
    print('Reserve gaps:',gaps)

    if '--prepare' in sys.argv: prepare(today,raw,schedule,sigs,errors,gaps)
    if '--verify-live' in sys.argv: verify_live()
    if '--verify-live-partial' in sys.argv: verify_live(require_full=False)

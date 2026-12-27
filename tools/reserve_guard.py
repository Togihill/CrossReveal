#!/usr/bin/env python3
"""Prove that a generated update is limited to approved future puzzle dates."""
import datetime as dt
import json, re, subprocess
from zoneinfo import ZoneInfo
from pathlib import Path
from reserve import audit, reserve, level, ROOT

def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, text=True)
def unpack_schedule(raw):
    m=re.search(r'const schedule=(\[.*?\]);', raw)
    if not m: raise ValueError('Schedule not found')
    rows=json.loads(m.group(1))
    assert [r[0] for r in rows]==sorted(set(r[0] for r in rows)), 'Unsorted/duplicate schedule dates'
    return {r[0]:r for r in rows},raw[:m.start(1)]+raw[m.end(1):]
def validate_assignment(row, date, target):
    assert isinstance(row, list) and len(row)==4 and row[:3]==[date,None,level(dt.date.fromisoformat(date))], 'Invalid schedule assignment'
    theme=row[3]
    assert isinstance(theme,str) and theme.strip(), 'Missing public theme'
    assert target not in re.sub(r'[^A-Z]','',theme.upper()), 'Public theme reveals mystery word'

def check(base='HEAD'):
    today=dt.datetime.now(ZoneInfo('America/Chicago')).date()
    changes=set(git('diff','--name-only',base).splitlines())|set(git('ls-files','--others','--exclude-standard').splitlines())
    # Generated Python bytecode is not source content; it is never staged.
    changes={p for p in changes if not p.startswith('tools/__pycache__/')}
    if not changes:
        print('No reserve changes needed')
        return []
    assert 'daily.js' in changes, 'Missing schedule update'
    assert not git('diff','--diff-filter=D','--name-only',base).strip(), 'Deletion forbidden'
    changed_dates=[]
    for p in sorted(changes-{'daily.js'}):
        m=re.fullmatch(r'daily-(\d{4}-\d{2}-\d{2})\.html', p)
        assert m, f'Unapproved path: {p}'
        date=dt.date.fromisoformat(m.group(1))
        assert today<date<=today+dt.timedelta(days=30), f'Outside future reserve: {p}'
        changed_dates.append(m.group(1))
    assert 1<=len(changed_dates)<=10, 'Invalid batch size'
    before,old_logic=unpack_schedule(git('show',base+':daily.js'))
    after,new_logic=unpack_schedule((ROOT/'daily.js').read_text())
    assert old_logic==new_logic, 'Gameplay or storage logic changed'
    assert set(before)<=set(after), 'Schedule dates removed'
    assert {d for d in after if before.get(d)!=after[d]}==set(changed_dates), 'Schedule/file mismatch'
    old_files=set(git('ls-tree','-r','--name-only',base).splitlines())
    for d in changed_dates:
        if d in before:
            assert before[d][1] is not None or 'daily-'+d+'.html' not in old_files, 'Fresh date would be overwritten'
        elif 'daily-'+d+'.html' in old_files:
            raise AssertionError('Existing unscheduled file would be overwritten')
    _,schedule,_,sigs,errors=audit()
    valid,gaps=reserve(today,schedule,sigs,errors)
    assert not errors, f'Structural issues: {errors}'
    assert set(changed_dates)<=set(valid), 'New dates did not pass full-repository validation'
    for d in changed_dates:
        validate_assignment(after[d],d,sigs['daily-'+d+'.html'][2])
    # A late run must not skip an earlier unresolved date to publish a later one.
    assert not gaps or min(d for d,_ in gaps)>max(changed_dates), 'Nonchronological batch'
    print(f'Validated future-only change: {changed_dates}; reserve {len(valid)}/30')
    return changed_dates

if __name__=='__main__':
    import sys
    check(sys.argv[1] if len(sys.argv)>1 else 'HEAD')


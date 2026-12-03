"""Compare actual canvas draw-call captures with the chapter algorithms, independent of pixel size.

Run scripts/check-array-selection-visuals.py for the chapter first, then this script with the chapter number.
"""
import argparse
from collections import defaultdict
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def rows(frame):
    lines = defaultdict(list)
    for label,x,y in frame['draw']:
        lines[y].append((x,label))
    return {y:[label for _,label in sorted(items)] for y,items in lines.items()}

def tokens(frame):
    return {label for label,_,_ in frame['draw']}

def heap(data):
    a = [16,14,10,8,7,9,3,2,4,1]
    frames = data['heap-active-prefix']['steps']; m=len(a); results=[]
    def save(): results.append((m,a.copy()))
    save()
    for _ in range(2):
        a[0],a[m-1]=a[m-1],a[0]; save(); m-=1; save(); i=0
        while 2*i+1<m:
            j=2*i+1
            if j+1<m and a[j+1]>a[j]: j+=1
            if a[i]>=a[j]: break
            a[i],a[j]=a[j],a[i]; i=j; save()
    assert len(results)==len(frames)
    for (size,values),f in zip(results,frames):
        assert f'm = {size}' in tokens(f) and list(map(str,values)) in rows(f).values()
    assert {'[1]','[2]'} <= {s for s,_,_ in data['heap-active-prefix']['paused_motion']}
    frames=data['heap-increase-key']['steps']
    for f,(xkey,x,u,v) in zip(frames,[(4,9,4,2),(15,9,4,2),(15,4,9,2),(15,2,9,4),(15,2,9,4)],strict=True):
        values=rows(f).values()
        for row in [('x',xkey,x),('u',8,u),('v',14,v)]: assert list(map(str,row)) in values
        array=next(row for row in values if len(row)==10 and row[0]=='16')
        assert [int(array[k-1]) for k in (x,u,v)]==[xkey,8,14]

def three_way(data):
    frames=data['three-way-recheck']['steps']; a=[4,2,4,6,4,1,4,5]; lt,i,gt=0,1,len(a)-1; n=0
    def check():
        nonlocal n
        f=frames[n]; assert list(map(str,a)) in rows(f).values()
        assert f'lt = {lt}      i = {i}      gt = {gt}' in tokens(f); n+=1
    check()
    while i<=gt:
        if a[i]<4: a[lt],a[i]=a[i],a[lt]; lt+=1; i+=1
        elif a[i]>4: a[i],a[gt]=a[gt],a[i]; check(); gt-=1
        else: i+=1
        check()
    assert n==len(frames) and (lt,gt)==(2,5)

def counting(data):
    frames=data['counting-backfill']['steps']; records=['2','5','3a','0','2','3b','0','3c']
    final=rows(frames[-1]); by=max(y for y,row in final.items() if '3a' in row); cy=max(final)
    xs=sorted(x for _,x,y in frames[-1]['draw'] if y==by)
    c=[sum(int(s[0])<=v for s in records) for v in range(6)]; out={}
    def check(f):
        assert rows(f)[cy]==list(map(str,c))
        assert {xs.index(x)+1:s for s,x,y in f['draw'] if y==by}==out
    check(frames[0]); n=1
    for s in reversed(records):
        v=int(s[0]); out[c[v]]=s; check(frames[n]); c[v]-=1; check(frames[n+1]); n+=2
    assert n==len(frames) and [out[i] for i in (5,6,7)]==['3a','3b','3c']

def select(data):
    frames=data['select-pivot-return']['steps']; a=[3,7,2,8,1,6,5,4,10,12,9,11]; target=sorted(a)[7]
    def check_array(n): assert list(map(str,a)) in rows(frames[n]).values()
    check_array(0)
    for p in range(2):
        for j in range(p+1,12):
            if a[p]>a[j]: a[p],a[j]=a[j],a[p]
        check_array(p+1)
    a[2::2]=sorted(a[2::2]); a[3::2]=sorted(a[3::2]); check_array(3)
    outer='A[3..12]　找第 6 小'; sub='A[7..8]　找第 1 小'; pivot=min(a[6:8]); assert pivot==7
    assert {sub,outer,'x=?'}<=tokens(frames[4]); assert {outer,f'x={pivot}'}<=tokens(frames[5]) and sub not in tokens(frames[5]); check_array(5)
    k=sum(v<=pivot for v in a[2:]); assert {'q = 7',f'q=7，k={k}'}<=tokens(frames[6]); assert f'A[8..12]　找第 {6-k} 小' in tokens(frames[7]); check_array(7)
    a[7:]=sorted(a[7:]); check_array(8); assert {'x=10','q=10，k=3'}<=tokens(frames[8]); assert 'A[8..9]　找第 1 小' in tokens(frames[9]); assert f'第 8 小 = {target}' in tokens(frames[10])

if __name__=='__main__':
    checks={'06':heap,'07':three_way,'08':counting,'09':select}; p=argparse.ArgumentParser(); p.add_argument('chapter',choices=list(checks)); ch=p.parse_args().chapter
    capture=ROOT/'review'/f'clrs-{ch}'/f'{ch}-visual-checks.json'
    checks[ch](json.loads(capture.read_text())['demos']); print(f'{ch}: chapter algorithm matches real-page states')

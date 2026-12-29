import random,math,json
random.seed(7)
S=[(226,-154),(58,-150),(142,-160),(330,-156)];E=[(318,-440),(168,-446),(66,-436),(236,-448)]
bend=[(-34,.45),(26,.5),(-10,.5),(24,.45)]
def gen(n):
    (x0,y0),(x1,y1)=S[n],E[n];p=[(x0,y0)]
    for i in range(1,6):
        k=i/5;x=x0+(x1-x0)*k+bend[n][0]*math.sin(math.pi*k)+(26 if i%2 else -26)*(1 if i<5 else 0)+random.uniform(-16,16);y=y0+(y1-y0)*k+random.uniform(-13,13)
        p.append((min(360,max(30,x)),y))
    return p
def ok(p):
    for i in range(1,6):
        a,b=p[i-1],p[i]
        if not 50<math.dist(a,b)<100 or b[1]>a[1]-34: return False
        if i>1 and (b[0]-a[0])*(1 if i%2 else -1)<8: return False
    return True
tags=[(x,y+33) for x,y in S]
def cost(ps):
    c=0
    for a in range(4):
        for b in range(a+1,4):
            for p in ps[a]:
                for q in ps[b]:
                    d=math.hypot(p[0]-q[0],(p[1]-q[1])*1.25)
                    if d<60:c+=(60-d)**2
    return c
best=None
for r in range(60):
    ps=[]
    for n in range(4):
        while True:
            p=gen(n)
            if ok(p):break
        ps.append(p)
    c=cost(ps)
    for t in range(2500):
        n=random.randrange(4);q=gen(n)
        if random.random()<.8:
            q=[ps[n][0]]+[(min(362,max(28,x+random.gauss(0,8))),y+random.gauss(0,6)) for x,y in ps[n][1:]]
        if not ok(q):continue
        new=ps[:n]+[q]+ps[n+1:];cc=cost(new)
        if cc<=c:ps,c=new,cc
    if best is None or c<best[0]:best=(c,ps)
print(best[0])
ps=best[1];main=[q for p in ps for q in p]
chips=[]
used=[]
for n in range(4):
    l=[]
    tries=0
    while len(l)<4 and tries<20000:
        tries+=1;x=random.uniform(24,366);y=random.uniform(-104,-74) if len(l)<2 else random.uniform(-400,-180)
        ref=[(S[n][0]-26,0),(S[n][0]+26,0)][len(l)] if len(l)<2 else None
        if ref and abs(x-ref[0])>22:continue
        if not ref and min(math.dist((x,y),q) for q in ps[n])>95:continue
        if all(math.hypot(x-q[0],(y-q[1])*1.1)>44 for q in main) and all(abs(x-a)>42 or abs(y-b)>25 for a,b in tags) and all(math.dist((x,y),q)>32 for q in used):l.append((x,y));used.append((x,y))
    chips.append(l)
print(json.dumps([[[round(x),round(y)] for x,y in p] for p in ps]));print(json.dumps([[[round(x),round(y)] for x,y in p] for p in chips]))

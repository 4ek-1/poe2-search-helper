"""Turn an OFL TrueType font into a pixel-grid version (same shaping tables, grid-snapped outlines).
usage: python3 -I pixelize.py in.ttf out.woff CELLS_PER_EM FAMILY THRESHOLD"""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools.pens.ttGlyphPen import TTGlyphPen

class Flat(BasePen):
    def __init__(self, gs): super().__init__(gs); self.polys=[]; self.cur=[]
    def _moveTo(self,p): self.cur=[p]
    def _lineTo(self,p): self.cur.append(p)
    def _curveToOne(self,a,b,c):
        p0=self.cur[-1]
        for i in range(1,9):
            t=i/8; u=1-t
            self.cur.append(tuple(u*u*u*p0[k]+3*u*u*t*a[k]+3*u*t*t*b[k]+t*t*t*c[k] for k in (0,1)))
    def _closePath(self): self.polys.append(self.cur); self.cur=[]
    _endPath=_closePath

def raster(polys, G, thr, S=6):
    """cells covered at least thr (non-zero winding, S*S samples per cell)"""
    if not polys: return set()
    ys=[p[1] for poly in polys for p in poly]
    cov={}
    y0=int(min(ys)//G)-1; y1=int(max(ys)//G)+1
    for cy in range(y0,y1+1):
        for sy in range(S):
            y=(cy+(sy+.5)/S)*G
            xs=[]
            for poly in polys:
                for i in range(len(poly)):
                    a,b=poly[i-1],poly[i]
                    if (a[1]<=y<b[1]) or (b[1]<=y<a[1]):
                        xs.append((a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]), 1 if b[1]>a[1] else -1))
            xs.sort()
            w=0
            for i,(x,d) in enumerate(xs):
                w+=d
                if w and i+1<len(xs):
                    lo,hi=x/G*S, xs[i+1][0]/G*S
                    for k in range(int(lo-.5)+1 if lo-.5>=0 else -int(-(lo-.5)), 10**9):
                        if k+.5>=hi: break
                        if k+.5>=lo: cov[(k//S,cy)]=cov.get((k//S,cy),0)+1
    return {c for c,n in cov.items() if n>=thr*S*S}

def loops(cells):
    edges={}
    for x,y in cells:
        sq=[(x,y),(x,y+1),(x+1,y+1),(x+1,y)]
        for i in range(4):
            a,b=sq[i],sq[(i+1)%4]
            if a in edges.get(b,()): edges[b].remove(a)
            else: edges.setdefault(a,[]).append(b)
    out=[]
    while True:
        start=next((k for k,v in edges.items() if v),None)
        if start is None: return out
        loop=[start]; cur=start; prev=None
        while True:
            opts=edges[cur]
            if len(opts)>1 and prev:
                d=(cur[0]-prev[0],cur[1]-prev[1])
                right=(d[1],-d[0])
                nxt=next((o for o in opts if (o[0]-cur[0],o[1]-cur[1])==right),opts[0])
            else: nxt=opts[0]
            opts.remove(nxt)
            prev,cur=cur,nxt
            if cur==start: break
            loop.append(cur)
        n=len(loop)
        keep=[loop[i] for i in range(n) if not ((loop[i-1][0]==loop[i][0]==loop[(i+1)%n][0]) or (loop[i-1][1]==loop[i][1]==loop[(i+1)%n][1]))]
        out.append(keep)

def snap_tables(obj, G, seen):
    if id(obj) in seen: return
    seen.add(id(obj))
    if isinstance(obj,(list,tuple)):
        for o in obj: snap_tables(o,G,seen)
        return
    if isinstance(obj,dict):
        for o in obj.values(): snap_tables(o,G,seen)
        return
    d=getattr(obj,'__dict__',None)
    if d is None: return
    for k,v in d.items():
        if k in ('XCoordinate','YCoordinate','XPlacement','YPlacement','XAdvance','YAdvance') and isinstance(v,int):
            setattr(obj,k,int(round(round(v/G)*G)))
        else: snap_tables(v,G,seen)

def main(src,out,n,family,thr):
    f=TTFont(src); n=int(n); thr=float(thr); G=f['head'].unitsPerEm/n
    gs=f.getGlyphSet(); order=f.getGlyphOrder(); hmtx=f['hmtx']
    new={}; adv={}
    for name in order:
        pen=Flat(gs); gs[name].draw(pen)
        cells=raster(pen.polys,G,thr)
        if pen.polys and not cells:   # a tiny mark must not vanish
            cells=raster(pen.polys,G,0.15)
        if name.startswith('uni0E') and '.small' in name and name[3:7] in ('0E48','0E49','0E4A','0E4B','0E4C'):
            cells={(x,y+1) for x,y in cells}   # keep a clear row between the upper vowel and the tone mark
        tp=TTGlyphPen(None)
        for lp in loops(cells):
            pts=[(int(round(x*G)),int(round(y*G))) for x,y in lp]
            tp.moveTo(pts[0])
            for p in pts[1:]: tp.lineTo(p)
            tp.closePath()
        new[name]=tp.glyph()
        w=hmtx[name][0]
        adv[name]=int(round(max(1,round(w/G))*G)) if w else 0
    glyf=f['glyf']
    for name in order:
        glyf[name]=new[name]
    for name in order:
        glyf[name].recalcBounds(glyf)
        hmtx[name]=(adv[name], getattr(glyf[name],'xMin',0))
    for t in ('GPOS',):
        if t in f: snap_tables(f[t].table,G,set())
    for t in ('fpgm','prep','cvt ','gasp','DSIG'):
        if t in f: del f[t]
    nm=f['name']
    ps=family.replace(' ','')
    for rec in nm.names:
        if rec.nameID in (1,16): rec.string=family
        elif rec.nameID in (4,): rec.string=family
        elif rec.nameID==6: rec.string=ps
        elif rec.nameID==3: rec.string=ps+' pixelized'
    f.flavor='woff'
    f.save(out)

main(*sys.argv[1:])

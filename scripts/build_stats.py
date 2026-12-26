"""Rebuild data/stats.json from Exiled Exchange 2 stat data.

Usage: python3 -I scripts/build_stats.py <Exiled-Exchange-2>/renderer/public/data data/stats.json [data/mods.json]

The optional third file gets every English and Thai mod line pattern from the game client,
so pasted item text (Ctrl+C in game) can be matched to stats: see src/parse/itemText.ts.
"""
import re
import json,sys,collections
if len(sys.argv)<3: sys.exit(__doc__)
d=sys.argv[1]
def flat(path):
  out=[]
  for l in open(path,encoding='utf8'):
    s=json.loads(l)
    if 'stats' in s and 'ref' not in s: out+=s['stats']
    else: out.append(s)
  return out
en=flat(d+'/en/stats.ndjson'); th=flat(d+'/th/stats.ndjson')
thm={}
thall={}
for s in th:
  if s.get('matchers'):
    thm.setdefault((s['ref'],s.get('id')),s['matchers'][0]['string'])
    thall.setdefault((s['ref'],s.get('id')),s['matchers'])
keep=['explicit','implicit','pseudo','enchant','rune','desecrated','fractured']
code={'explicit':'x','implicit':'i','pseudo':'p','enchant':'n','rune':'r','desecrated':'d','fractured':'f'}
import collections
cnt=collections.Counter(x['ref'] for x in en if ((x.get('trade') or {}).get('ids')))
dup={k for k,v in cnt.items() if v>1}
out=[];seen=set();mixed=0
for s in en:
  ids=((s.get('trade') or {}).get('ids') or {})
  ids={k:v for k,v in ids.items() if k in keep and v}
  if not ids: continue
  if (s.get('trade') or {}).get('option'): continue  # option-type stats skipped
  suf={i.split('.',1)[1] for v in ids.values() for i in v}
  h=thm.get((s['ref'],s.get('id')),'')
  if h==s['ref']: h=''
  key=(s['ref'],tuple(sorted(suf)))
  if key in seen: continue
  seen.add(key)
  e={'r':s['ref']}
  if h: e['h']=h
  if str(s.get('id','')).startswith('local_'): e['l']=1
  if s['ref'] in dup and s.get('id'): e['e']=s['id']
  if len(suf)==1:
    e['s']=next(iter(suf)); e['k']=''.join(code[k] for k in ids)
  else:
    mixed+=1; e['i']={code[k]:v[0].split('.',1)[1] for k,v in ids.items()}
  e['_m']=list(s.get('matchers') or [])+list(thall.get((s['ref'],s.get('id')),[]))
  out.append(e)
# pseudo first
out.sort(key=lambda e:(0 if 'p' in e.get('k','') else 1))
def modkey(t):
  # must match modKey() in src/parse/itemText.ts
  t=t.lower().replace('\n',' ')
  t=re.sub(r'[+-]?\d+(?:\.\d+)?','#',t)
  t=t.replace('+#','#').replace('-#','#')
  return re.sub(r'\s+',' ',t).strip()
mods={}
for i,e in enumerate(out):
  for m in e.pop('_m'):
    k=modkey(m['string'])
    if not k: continue
    flag=('n' if m.get('negate') else '')+('v%s'%m['value'] if m.get('value') is not None else '')
    ent=mods.setdefault(k,[])
    if not any(x[0]==i for x in ent): ent.append([i,flag] if flag else [i])
json.dump(out,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
if len(sys.argv)>3:
  json.dump(mods,open(sys.argv[3],'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
  print('mods',len(mods))
print(len(out),mixed,sum('h' in e for e in out))

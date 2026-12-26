import json,sys,re
# Builds data/items.json (unique names, base types, currency, gems with Thai names) from Exiled Exchange 2 data.
# Usage: EE2_DATA=<repo>/renderer/public/data python3 -I scripts/build_items.py data/items.json
import os
D=os.environ.get('EE2_DATA','/path/to/Exiled-Exchange-2/renderer/public/data/').rstrip('/')+'/'
def load(lang):
    out=[]
    for l in open(D+lang+'/items.ndjson',encoding='utf8'):
        if l.strip():
            x=json.loads(l)
            if 'name' in x and 'refName' in x: out.append(x)
    return out
EN=load('en'); TH=load('th')
thname={}
for x in TH:
    n=re.sub(r'<[^>]*>\{?','',x['name']).rstrip('}').strip()
    if n!=x['refName']: thname[(x['namespace'],x['refName'])]=n
CAT={'Body Armour':'armour.chest','Helmet':'armour.helmet','Gloves':'armour.gloves','Boots':'armour.boots','Shield':'armour.shield','Focus':'armour.focus','Buckler':'armour.buckler','Targe':'armour.shield','Quiver':'armour.quiver','One Hand Mace':'weapon.onemace','Two Hand Mace':'weapon.twomace','Warstaff':'weapon.warstaff','Bow':'weapon.bow','Spear':'weapon.spear','Crossbow':'weapon.crossbow','Two Hand Sword':'weapon.twosword','Talisman':'weapon.talisman','Ring':'accessory.ring','Amulet':'accessory.amulet','One Hand Sword':'weapon.onesword','Dagger':'weapon.dagger','Belt':'accessory.belt','Staff':'weapon.staff','Wand':'weapon.wand','Flail':'weapon.flail','Two Hand Axe':'weapon.twoaxe','One Hand Axe':'weapon.oneaxe','Charm':'flask.charm','Sceptre':'weapon.sceptre','Jewel':'jewel','Claw':'weapon.claw'}
KIND={'Currency','Omen','SoulCore','UncutSkillGem','MapFragment','Breachstone','Relic','PinnacleKey','VaultKey','TowerAugment','Incubator','ExpeditionLogbook','MiscMapItem','Flask'}
u={}; b={}; c=[]; g=[]
for x in EN:
    ns=x['namespace']; n=x['refName']; cat=(x.get('craftable') or {}).get('category')
    if ns=='UNIQUE':
        u.setdefault(n, x['unique']['base'])
    elif ns=='ITEM' and cat in CAT: b.setdefault(n, CAT[cat])
    elif ns=='ITEM' and cat in KIND: c.append(n)
    elif ns=='GEM': g.append([n, thname.get(('GEM',n),'')])
# unique's base category
out={'u':[[n,base,b.get(base,'')] for n,base in sorted(u.items())],'b':sorted([[n,cc] for n,cc in b.items()]),'c':sorted(set(c)),'g':sorted(g)}
json.dump(out,open(sys.argv[1],'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in out.items()})

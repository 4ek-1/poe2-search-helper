/**
 * Word lists for the built-in parser. Edit these to teach the page new words.
 * Order matters: earlier rules win, and matched text is blanked out so later
 * rules can't match it again.
 */

import type { Currency, TradeStatus } from '../types';

/** [pattern, stat English text, optional preferred EE2 id / trade suffix] */
export type StatRule = readonly [RegExp, string, string?];
/** [pattern, category id] */
export type CatRule = readonly [RegExp, string];

/** Categories checked before stats (their words overlap stat words like "life"). */
export const PRE_CATEGORY: readonly CatRule[] = [
  [/(life flask|ขวดยา?เลือด|ขวดชีวิต)/, 'flask.life'],
  [/(mana flask|ขวดยา?มานา)/, 'flask.mana'],
];

export const STAT_RULES: readonly StatRule[] = [
  // specific words first: they contain words that later rules also match
  [/(vampiricsanddisk)/, 'Your Sand Disks are Vampiric'], // token made by shorthand.ts
  [/(armou?r (?:also )?(?:applies |applying )?to ele(?:mental)?(?: damage| dmg)?|เกราะ(?:กัน|ส่งผล(?:ต่อ)?|ใช้กับ)\s?(?:(?:ความเสียหาย|ดาเมจ)\s?)?(?:ธาตุ|อีเลเมนทัล))/, '#% of Armour also applies to Elemental Damage'],
  [/((?:es|energy shield) recharge(?: rate)?|รีชาร์จ\s?(?:โล่\S*|es))/, '#% increased Energy Shield Recharge Rate'],
  // penetration before the resistance words: "เจาะต้านไฟ" contains "ต้านไฟ"
  [/(fire pen\w*|เจาะ\s?(?:ค่า)?(?:ต้าน(?:ทาน)?)?\s?ไฟ(?!ฟ้า))/, 'Damage Penetrates #% Fire Resistance'],
  [/(cold pen\w*|เจาะ\s?(?:ค่า)?(?:ต้าน(?:ทาน)?)?\s?(?:น้ำแข็ง|ความเย็น|เย็น))/, 'Damage Penetrates #% Cold Resistance'],
  [/(light(?:ning)? pen\w*|เจาะ\s?(?:ค่า)?(?:ต้าน(?:ทาน)?)?\s?(?:สายฟ้า|ไฟฟ้า))/, 'Damage Penetrates #% Lightning Resistance'],
  [/(ele(?:mental)? pen\w*|เจาะ\s?(?:ค่า)?(?:ต้าน(?:ทาน)?)?\s?(?:ธาตุ|อีเลเมนทัล))/, 'Damage Penetrates #% Elemental Resistances'],
  [/(curse skills?|สกิล(?:คำสาป|เคิร์ส))/, '# to Level of all Curse Skills'],
  [/(flask charges?(?: gain\w*)?|ชาร์จ\s?ขวด(?:ยา)?)/, '#% increased Flask Charges gained'],
  [/(charm charges?(?: gain\w*)?|ชาร์จ\s?(?:ชาร์ม|ของขลัง))/, '#% increased Charm Charges gained'],
  [/(deflect(?:ion)?(?: rating)?|ปัดป้อง|ดีเฟล็?[คก]\S*)/, '#% increased Deflection Rating'],
  [/(presence(?: area(?: of effect)?)?|ระยะปรากฏ(?:กาย|ตัว)|เพรสเซ้?น[ซส]์?)/, '#% increased Presence Area of Effect'],
  [/((?:max(?:imum)? )?(?:runic )?ward\b|รูนิ[คก]\s?วอร์ด|วอร์ด(?:อักขระ)?(?:สูงสุด)?)/, '# to maximum Runic Ward'],
  [/(stun threshold|(?:ทน|ต้าน|เกณฑ์)\s?สตัน)/, '# to Stun Threshold'],
  [/(all max(?:imum)? (?:ele(?:mental)? )?res\w*|ต้าน(?:ทาน)?สูงสุดทุกธาตุ)/, '#% to all Maximum Elemental Resistances'],
  [/(max(?:imum)? fire res\w*|ต้านไฟสูงสุด)/, '#% to Maximum Fire Resistance'],
  [/(max(?:imum)? cold res\w*|ต้าน(?:น้ำแข็ง|เย็น)สูงสุด)/, '#% to Maximum Cold Resistance'],
  [/(max(?:imum)? light(?:ning)? res\w*|ต้าน(?:สายฟ้า|ไฟฟ้า)สูงสุด)/, '#% to Maximum Lightning Resistance'],
  [/(max(?:imum)? chaos res\w*|ต้านเคออสสูงสุด)/, '#% to Maximum Chaos Resistance'],
  [/(all ele(?:mental)? res\w*|all\s?res\w*|ต้าน(?:ทาน)?ทุกธาตุ|ต้าน(?:ทาน)?ธาตุทุกอย่าง)/, '#% total to all Elemental Resistances'],
  [/(minion (?:life|hp)|(?:เลือด|ชีวิต|พลังชีวิต)\s?(?:ของ)?(?:มิเนียน|สมุน))/, 'Minions have #% increased maximum Life'],
  [/(minion (?:attack |cast )?speed|ความเร็ว\s?(?:ของ)?(?:มิเนียน|สมุน))/, 'Minions have #% increased Attack and Cast Speed'],
  [/(minion (?:damage|dmg)|(?:ดาเมจ|ความเสียหาย)\s?(?:ของ)?(?:มิเนียน|สมุน))/, 'Minions deal #% increased Damage'],
  [/(life leech|leech (?:life|hp)|(?<!mana )\bleech\b|ดูด\s?(?:เลือด|ชีวิต))/, 'Leech #% of Physical Attack Damage as Life'],
  [/(mana leech|leech mana|ดูด\s?มานา)/, 'Leech #% of Physical Attack Damage as Mana'],
  [/(life (?:on|per|gain(?:ed)? on) kill|(?:เลือด|ชีวิต)\s?(?:ตอน|ต่อการ|เมื่อ)?\s?ฆ่า|ฆ่า\s?(?:แล้ว)?ได้?\s?(?:เลือด|ชีวิต))/, 'Gain # Life per enemy killed'],
  [/(mana (?:on|per|gain(?:ed)? on) kill|มานา\s?(?:ตอน|ต่อการ|เมื่อ)?\s?ฆ่า|ฆ่า\s?(?:แล้ว)?ได้?\s?มานา)/, 'Gain # Mana per enemy killed'],
  [/(life (?:on|per|gain(?:ed)? on) hit|(?:เลือด|ชีวิต)\s?(?:ตอน|ต่อการ|เมื่อ)\s?ตี)/, 'Gain # Life per Enemy Hit with Attacks'],
  [/(life regen\w*|(?:ฟื้นฟู|รีเจน)\s?(?:พลัง)?(?:ชีวิต|เลือด)|(?<!mana )\bregen(?:eration)?\b)/, '# Life Regeneration per second'],
  [/(mana regen\w*|(?:ฟื้นฟู|รีเจน)\s?มานา)/, '#% increased Mana Regeneration Rate'],
  [/(recoup\w*)/, '#% of Damage taken Recouped as Life'],
  [/(mana cost eff\w*|cost eff\w*|ประหยัดมานา)/, '#% increased Mana Cost Efficiency'],
  // added damage ("adds lightning", "flat cold", "เพิ่มดาเมจไฟ")
  [/((?:adds?|added|flat)\s(?:\d+\s(?:to|-)\s\d+\s)?phys(?:ical)?(?: damage| dmg)?|เพิ่ม\s?(?:ดาเมจ|ความเสียหาย)\s?กายภาพ)/, 'Adds # to # Physical Damage to Attacks'],
  [/((?:adds?|added|flat)\s(?:\d+\s(?:to|-)\s\d+\s)?fire(?: damage| dmg)?|เพิ่ม\s?(?:ดาเมจ|ความเสียหาย)\s?ไฟ(?!ฟ้า))/, 'Adds # to # Fire damage to Attacks'],
  [/((?:adds?|added|flat)\s(?:\d+\s(?:to|-)\s\d+\s)?cold(?: damage| dmg)?|เพิ่ม\s?(?:ดาเมจ|ความเสียหาย)\s?(?:น้ำแข็ง|ความเย็น|เย็น))/, 'Adds # to # Cold damage to Attacks'],
  [/((?:adds?|added|flat)\s(?:\d+\s(?:to|-)\s\d+\s)?light(?:ning)?(?: damage| dmg)?|เพิ่ม\s?(?:ดาเมจ|ความเสียหาย)\s?(?:สายฟ้า|ไฟฟ้า))/, 'Adds # to # Lightning damage to Attacks'],
  [/((?:adds?|added|flat)\s(?:\d+\s(?:to|-)\s\d+\s)?chaos(?: damage| dmg)?|เพิ่ม\s?(?:ดาเมจ|ความเสียหาย)\s?เคออส)/, 'Adds # to # Chaos Damage to Attacks'],
  // skill levels; "+2 spell" on its own means spell skills too
  [/(spell skills?|สกิล(?:เวท(?:มนตร์)?|สเปล)|(?<=\+\s?\d{1,2}\s?)(?:spells?|เวท|สเปล)(?!\s?(?:damage|dmg|crit|ดาเมจ))|(?<!ดาเมจ|ความเสียหาย|คริ\S{0,6})เวท(?=\s?\+\s?\d))(?:\s?ทุกสกิล)?/, '# to Level of all Spell Skills'],
  [/(minion skills?|สกิลมิเนียน|สกิลสมุน|(?<=\+\s?\d{1,2}\s?)(?:minions?|มิเนียน|สมุน)|(?<![a-z])minions?(?=\s?\+?\s?[1-9]\+?(?![\d%.])))(?:\s?ทุกสกิล)?/, '# to Level of all Minion Skills'],
  [/(projectile skills?|สกิลโพรเจกไทล์|สกิลกระสุน|(?<=\+\s?\d{1,2}\s?)(?:projectiles?|proj)(?!\s?speed)|(?<![a-z])(?:projectiles?|proj)(?=\s?\+?\s?[1-9]\+?(?![\d%.])))(?:\s?ทุกสกิล)?/, '# to Level of all Projectile Skills'],
  [/(melee skills?|สกิลประชิด|สกิลระยะประชิด|(?<=\+\s?\d{1,2}\s?)melee|(?<=(?<![\d.])[1-9]\+\s?)melee|(?<![a-z])melee(?=\s?\+?\s?[1-9]\+?(?![\d%.])))(?:\s?ทุกสกิล)?/, '# to Level of all Melee Skills'],
  [/(attack skills?|สกิลโจมตี|(?<=\+\s?\d{1,2}\s?)attacks?(?!\s?speed)|(?<![a-z])attacks?(?=\s?\+?\s?[1-9]\+?(?![\d%.])))(?:\s?ทุกสกิล)?/, '# to Level of all Attack Skills'],
  [/(all skills|ทุกสกิล|สกิลทั้งหมด)/, '# to Level of all Skills'],
  // crit for spells or attacks, before plain crit
  [/(spell crit(?:ical)?(?: hit)? (?:damage|dmg|multi\w*|bonus)|(?:ดาเมจ|ความเสียหาย)\s?คริ\S*\s?(?:ของ)?เวท)/, '#% increased Critical Spell Damage Bonus'],
  [/(spell crit(?:ical)?(?: hit)?(?: chance)?|crit(?:ical)?(?: hit)? (?:chance )?(?:for|with) spells|คริ(?:ติคอล|ติ)?\s?(?:ของ)?เวท|เวท\s?คริ\S*)/, '#% increased Critical Hit Chance for Spells'],
  [/(attack crit(?:ical)?(?: hit)? (?:damage|dmg|multi\w*|bonus))/, '#% increased Critical Damage Bonus for Attack Damage'],
  [/(attack crit(?:ical)?(?: hit)?(?: chance)?|crit(?:ical)?(?: hit)? (?:chance )?(?:for|with) attacks)/, '#% increased Critical Hit Chance for Attacks'],
  // damage types (after "adds ..."), lightning before fire: "ไฟฟ้า" starts with "ไฟ"
  [/(light(?:ning)? (?:damage|dmg)|(?:ดาเมจ|ความเสียหาย)\s?(?:สายฟ้า|ไฟฟ้า))/, '#% increased Lightning Damage'],
  [/(fire (?:damage|dmg)|(?:ดาเมจ|ความเสียหาย)\s?ไฟ(?!ฟ้า))/, '#% increased Fire Damage'],
  [/(cold (?:damage|dmg)|(?:ดาเมจ|ความเสียหาย)\s?(?:น้ำแข็ง|ความเย็น|เย็น))/, '#% increased Cold Damage'],
  [/(chaos (?:damage|dmg)|(?:ดาเมจ|ความเสียหาย)\s?เคออส)/, '#% increased Chaos Damage'],
  [/(ele(?:mental)? (?:damage|dmg)|(?:ดาเมจ|ความเสียหาย)\s?(?:ธาตุ|อีเลเมนทัล)|อีเลเมนทัล(?:\s?ดาเมจ)?)/, '#% increased Elemental Damage'],
  [/(attack (?:damage|dmg)|(?:ดาเมจ|ความเสียหาย)\s?(?:การ)?โจมตี)/, '#% increased Attack Damage'],
  [/(damage over time|\bdot\b|(?:ดาเมจ|ความเสียหาย)\s?ต่อเนื่อง)/, '#% increased Damage over Time'],
  [/(totem (?:damage|dmg)|(?:ดาเมจ|ความเสียหาย)\s?(?:ของ)?โทเท็ม)/, '#% increased Totem Damage'],
  [/(energy shield|โล่พลังงาน|\bes\b|อีเอส|เอนเนอ\S*\s?ชิลด์)/, '+# total maximum Energy Shield'],
  [/(ต้าน(?:ทาน)?ธาตุ(?:ทั้งหมด|รวม)?|ele(?:mental)?\s?res(?:ist(?:ance)?s?)?|total ele)/, '#% total Elemental Resistance'],
  [/(ต้าน(?:ทาน)?ไฟ(?!ฟ้า)|fire res(?:ist(?:ance)?)?)/, '#% total to Fire Resistance'],
  [/(ต้าน(?:ทาน)?(?:น้ำแข็ง|ความเย็น|เย็น)|cold res(?:ist(?:ance)?)?)/, '#% total to Cold Resistance'],
  [/(ต้าน(?:ทาน)?(?:สายฟ้า|ไฟฟ้า)|light(?:ning)? res(?:ist(?:ance)?)?)/, '#% total to Lightning Resistance'],
  [/(ต้าน(?:ทาน)?เคออส|chaos\s?res(?:ist(?:ance)?)?|\bc\s?res\b)/, '#% total to Chaos Resistance'],
  [/(ต้าน(?:ทาน)?(?:รวม|ทั้งหมด)?|\bres(?:ist(?:ance)?s?)?\b)/, '#% total Resistance'],
  [/(movement speed|move ?speed|\bms\b|มูฟ(?:เมนท์)?\s?(?:สปีด)?|วิ่งไว|ความเร็ว\s?(?:ใน)?(?:การ)?เคลื่อนที่|ความเร็ววิ่ง|วิ่งเร็ว)/, '#% increased Movement Speed'],
  [/(projectile speed|proj(?:ectile)? speed|ความเร็ว\s?(?:กระสุน|โพรเจกไทล์))/, '#% increased Projectile Speed'],
  [/(skill speed|ความเร็ว\s?(?:ใน)?(?:การ)?(?:ใช้)?สกิล)/, '#% increased Skill Speed'],
  [/(cooldown(?: recovery)?(?: rate| speed)?|\bcdr\b|คูลดาวน์)/, '#% increased Cooldown Recovery Rate'],
  [/(reload speed|ความเร็ว\s?(?:การ)?รีโหลด)/, '#% increased Reload speed'],
  [/((?:additional |extra )?arrows?|(?<!ซอง)ลูกธนู)/, 'Bow Attacks fire # additional Arrows'],
  [/(area of effect|\baoe\b|พื้นที่\s?(?:การ)?(?:โจมตี|ผล|สกิล)|วงกว้าง)/, '#% increased Area of Effect'],
  [/(light radius|รัศมีแสง)/, '#% increased Light Radius'],
  [/(thorns?|หนาม)/, '# to # Physical Thorns damage'],
  [/(spirit|พลังวิญญาณ|สปิริต)/, '# to Spirit', 'base_spirit_from_equipment'],
  [/(all attr(?:ibute)?s?|all stats|ทุกค่าสถานะ|ค่าสถานะทั้งหมด|ค่าคุณสมบัติ(?:ทั้งหมด)?|ทุกค่าคุณสมบัติ)/, '+# total to all Attributes'],
  [/(\bstr(?:ength)?\b|ความแข็งแกร่ง|พละกำลัง|สตร(?:ength)?|สเตร็?ง[ท]?์?)/, '+# total to Strength'],
  [/(\bdex(?:terity)?\b|ความคล่องแคล่ว|ความคล่อง|เด็?กซ์|เด็กซ)/, '+# total to Dexterity'],
  [/(\bint(?:elligence)?\b|สติปัญญา|ปัญญา|อินท์|อินเทล\S*)/, '+# total to Intelligence'],
  [/(crit(?:ical)?(?: hit)?\s?(?:damage|dmg|multi\w*|bonus)|ความเสียหายคริ\S*|ดาเมจคริ\S*|คริ(?:ติคอล|ติ)?\s?(?:ดาเมจ|มัลติ\S*|โบนัส))/, '#% increased Critical Damage Bonus'],
  [/(crit(?:ical)?(?: hit)?(?: chance)?|โอกาส\s?(?:ปะทะ)?คริ\S*|คริติคอล|คริ(?:ติ)?)/, '#% increased Critical Hit Chance', 'stat_587431675'],
  [/(attack speed|attack spd|\baspd\b|\bias\b|ความเร็ว\s?(?:ใน)?(?:การ)?โจมตี|ตีไว|ตีเร็ว|สปีดตี|แอทแท[คก]\s?สปีด|\bas\b)/, '#% increased Attack Speed', 'stat_681332047'],
  [/(cast speed|cast spd|\bcspd\b|ความเร็ว\s?(?:ใน)?(?:การ)?ร่าย(?:เวท)?|ร่ายไว|ร่ายเร็ว|แคส\s?(?:สปีด|ไว|เร็ว))/, '#% increased Cast Speed'],
  [/(item rarity|rarity of items|\biir\b|rarity|ความหายากของไอเทม|เรียริตี้|แรริตี้)/, '#% increased Rarity of Items found'],
  [/(spell\s?(?:damage|dmg)|(?:ความเสียหาย|ดาเมจ)\s?(?:เวท|สเปล)|(?:เวท|สเปล)\s?ดาเมจ)/, '#% increased Spell Damage'],
  [/(phys(?:ical)? ?(?:damage|dmg)|\bipd\b|(?:ความเสียหาย|ดาเมจ)\s?(?:กายภาพ|ฟิสิคอล)|ฟิสิคอล(?:\s?ดาเมจ)?)/, '#% increased Physical Damage'],
  [/(accuracy|ความแม่นยำ)/, '# to Accuracy Rating', 'stat_803737631'],
  [/((?:open|empty)\s?prefix|prefix\s?(?:ว่าง|open|empty)|ช่องว่าง\s?prefix)/, '# Empty Prefix Modifiers'],
  [/((?:open|empty)\s?suffix|suffix\s?(?:ว่าง|open|empty)|ช่องว่าง\s?suffix)/, '# Empty Suffix Modifiers'],
  [/(charm slots?|ช่อง(?:ของขลัง|ชาร์ม))/, '# Charm Slot'],
  [/(พลังชีวิต|ชีวิต|เลือด|ไลฟ์|\blife\b|\bhp\b)/, '+# total maximum Life'],
  [/(มานา|\bmana\b|\bmp\b|เอ็มพี)/, '+# total maximum Mana'],
];

/**
 * A stat or item property given as a percent ("ชีวิต 10%", "increased armour 80")
 * means the "% increased" mod. [flat stat or filter key, % stat, which one: 'local' on
 * armour pieces or with no item type, the plain one on others].
 */
export const PCT_SWAP: ReadonlyArray<readonly [string, string, ('local' | 'global')?]> = [
  ['+# total maximum Life', '#% increased maximum Life'],
  ['+# total maximum Mana', '#% increased maximum Mana'],
  ['# Life Regeneration per second', '#% increased Life Regeneration rate'],
  ['# to Stun Threshold', '#% increased Stun Threshold'],
  ['# to Accuracy Rating', '#% increased Accuracy Rating'],
  ['# to Spirit', '#% increased Spirit'],
  ['equipment_filters.ar', '#% increased Armour', 'local'],
  ['equipment_filters.ev', '#% increased Evasion Rating', 'local'],
  ['equipment_filters.es', '#% increased Energy Shield', 'local'],
  ['+# total maximum Energy Shield', '#% increased Energy Shield', 'local'],
  ['equipment_filters.ward', '#% increased Runic Ward', 'local'],
  ['# to maximum Runic Ward', '#% increased maximum Runic Ward'],
];
/** The global % stat for jewellery and jewels, where the local one doesn't roll. */
export const PCT_GLOBAL: Readonly<Record<string, string>> = {
  '#% increased Energy Shield': '#% increased maximum Energy Shield',
};
/** Words before a stat that mean "% increased". */
export const PCT_WORDS = /(?:increased|\binc\.?|เพิ่มขึ้น)\s*(?:max(?:imum)?\s*)?$/;

/** Stats that roll as their own "local" mod on weapons: [stat, local stat]. */
export const WEAPON_LOCAL: Readonly<Record<string, string>> = {
  '#% increased Physical Damage': '#% increased Physical Damage',
  '#% increased Attack Speed': '#% increased Attack Speed',
  '#% increased Critical Hit Chance': '#% to Critical Hit Chance',
  '# to Accuracy Rating': '# to Accuracy Rating',
  'Adds # to # Physical Damage to Attacks': 'Adds # to # Physical Damage',
  'Adds # to # Fire damage to Attacks': 'Adds # to # Fire Damage',
  'Adds # to # Cold damage to Attacks': 'Adds # to # Cold Damage',
  'Adds # to # Lightning damage to Attacks': 'Adds # to # Lightning Damage',
  'Adds # to # Chaos Damage to Attacks': 'Adds # to # Chaos damage',
  'Leech #% of Physical Attack Damage as Life': 'Leeches #% of Physical Damage as Life',
  'Leech #% of Physical Attack Damage as Mana': 'Leeches #% of Physical Damage as Mana',
};

/** Item category words, checked after stats. */
export const CATEGORY_RULES: readonly CatRule[] = [
  [/(quiver|ซอง(?:ลูก)?ธนู|กระบอกธนู|ควิเวอร์)/, 'armour.quiver'],
  [/(crossbow|\bxbow\b|หน้าไม้|ครอสโบว์?)/, 'weapon.crossbow'],
  [/(\bbows?\b|ธนู|โบว์)/, 'weapon.bow'],
  [/(body armou?r|\bchest\b|เสื้อ(?:เกราะ)?|ชุดเกราะ)/, 'armour.chest'],
  [/(\brings?\b|แหวน|(?<![ก-๙])ริง(?![ก-๙]))/, 'accessory.ring'],
  [/(amulet|ammy|ammie|สร้อย(?:คอ)?|อ[ะา]?มู?ิ?ว?เล[ตท]|แอมมี่)/, 'accessory.amulet'],
  [/(\bbelt\b|เข็มขัด|เบล[ทต]์)/, 'accessory.belt'],
  [/(helm(?:et)?|หมวก|เฮลม์|เฮลเม็?ท)/, 'armour.helmet'],
  [/(gloves?|ถุงมือ|กลัฟ|โกลฟ|กลอฟ)/, 'armour.gloves'],
  [/(boots?|รองเท้า|บู[๊้]?ท)/, 'armour.boots'],
  [/(buckler|บัคเลอร์)/, 'armour.buckler'],
  [/(\bfocus\b|โฟกัส)/, 'armour.focus'],
  [/(\bshields?\b|โล่)/, 'armour.shield'],
  [/(wands?|วานด์|วอนด์|ไม้กายสิทธิ์)/, 'weapon.wand'],
  [/(scept(?:re|er)|เซ็?ปเ[ตท]อร์|คทา)/, 'weapon.sceptre'],
  [/(quarterstaff|warstaff|\bqs\b|ไม้พลองวรยุทธ์|พลองวรยุทธ์|ควอเตอร์\s?สตาฟ\S*|วอร์สตาฟ)/, 'weapon.warstaff'],
  [/(\bstaff\b|ไม้เท้า|ไม้พลอง|สตาฟ)/, 'weapon.staff'],
  [/(spears?|หอก|สเปียร์)/, 'weapon.spear'],
  [/(daggers?|มีดสั้น)/, 'weapon.dagger'],
  [/(claws?|กรงเล็บ)/, 'weapon.claw'],
  [/(flail)/, 'weapon.flail'],
  [/(talisman|ทาลิสแ?มั?น)/, 'weapon.talisman'],
  [/(great[\s-]?maces?|(?:two[- ]hand(?:ed)?|2h|สองมือ)\s?(?:mace|กระบอง|ค้อน|เมซ)|(?:mace|กระบอง|ค้อน|เมซ)\s?(?:two[- ]hand(?:ed)?|2h|สองมือ))/, 'weapon.twomace'],
  [/(mace|กระบอง|ค้อน|เมซ)/, 'weapon.onemace'],
  [/(great[\s-]?swords?|เกรท?\s?(?:ซอร์ด|สอร์ด)|(?:two[- ]hand(?:ed)?|2h|สองมือ)\s?(?:sword|ดาบ)|(?:sword|ดาบ)\s?(?:two[- ]hand(?:ed)?|2h|สองมือ))/, 'weapon.twosword'],
  [/(sword|ดาบ)/, 'weapon.onesword'],
  [/(great[\s-]?axes?|(?:two[- ]hand(?:ed)?|2h|สองมือ)\s?(?:axe|ขวาน)|(?:axe|ขวาน)\s?(?:two[- ]hand(?:ed)?|2h|สองมือ))/, 'weapon.twoaxe'],
  [/(\baxe\b|ขวาน)/, 'weapon.oneaxe'],
  [/(jewel|จิวเวล|อัญมณี)/, 'jewel'],
  [/(charm|ชาร์ม|ของขลัง)/, 'flask.charm'],
  // endgame keys and dungeon entries (v2.5.0/2.5.1). ENDGAME_SPELLING has already turned the
  // many ways people write them into one English word each (ultimatum, sekhemas, breach ...),
  // so the dungeon named wins over the key word: "ตั๋ว ลง trial of chaos" → Ultimatum Key.
  // Specific ones first; "แมพ" stays a waystone; a bare "กุญแจ / key / ของลงดัน" is any endgame item.
  [/(sanctum relics?|\brelics?\b|เรลิ[คก]|รีลิ[คก]|เรลิ[คก]ส์)/, 'sanctum.relic'],
  [/(\btablets?\b|precursor)/, 'map.tablet'],
  [/(pinnacle(?:\s?(?:boss(?:es)?|keys?|fragments?))?|(?:boss|uber)\s?keys?|(?:กุญแจ|คีย์|ตั๋ว|ของ|ไอเทม|keys?|tickets?)\s?(?:ที่ใช้|ใช้|สำหรับ|เอาไว้)?\s?(?:เข้า|ลง|เปิด|ตี|สู้|ไป|เรียก)?\s?(?:หา|ห้อง|ดัน)?\s?บอส(?:ใหญ่|ท้าย|ยาก|เอนด์เกม|endgame)?|บอส\s?(?:คีย์|key)|ตั๋วบอส|\b(?:keys?|tickets?)\s?(?:for\s?|to\s?)?(?:the\s?)?boss(?:es)?\b)/, 'map.bosskey'],
  [/(\bultimatums?\b|\btoc\b)/, 'map.ultimatum'],
  [/(\bbarya\b|\bsekhemas\b|\bsanctum\b)/, 'map.barya'],
  [/(\bbreachstones?\b|(?:กุญแจ|คีย์|ตั๋ว|ของ|keys?|tickets?|ลง|เข้า|เปิด|ไป)\s?(?:ดัน|แมพ)?\s?breach\b|\bbreach\s?keys?\b)/, 'map.breachstone'],
  [/(\blogbooks?\b|\bexpedition\b)/, 'map.logbook'],
  [/(map fragments?|\bfragments?\b|\bcrisis\b|\bcalamity\b|แฟร?[กค]\s?เม(?:น[ทต]์?|้น)|ฟรา[กค]\s?เม(?:น[ทต]์?|้น)|เศษกุญแจ|เศษคีย์|ชิ้นส่วนกุญแจ)/, 'map.fragment'],
  [/(omens?|โอเมน|โอเม็น|โอเมนส์)/, 'currency.omen'],
  [/(soul\s?cores?|โซล\s?คอร์)/, 'currency.soulcore'],
  [/(\bidols?\b|ไอดอล)/, 'currency.idol'],
  [/(\brunes?\b(?!\s?sockets?)|รูน(?!\s?ซ็?อ[กค]เก็?ต))/, 'currency.rune'],
  [/(ของ\s?(?:ลง|เข้า|ใส่)\s?(?:ดัน|แมพ|map)|map device items?|endgame items?|(?:กุญแจ|คีย์|keys?)\s?(?:ลง|เข้า)\s?(?:แมพ|map))/, 'map'],
  [/(waystones?|เว(?:ย์|ย|ส)?\s?สโตน|เวย์โตน|เวโตน|แม[พป]|\bmaps?\b(?!\s?device))/, 'map.waystone'],
  [/(ตั๋ว|tickets?)/, 'map.barya'],
  [/(endgame items?|map device items?|\bkeys?\b|กุญแจ|กุญเเจ|กุนแจ|กุญเจ|คีย์|\b(?:delirium|ritual|abyss|irradiated|overseer)\b)/, 'map'],
  [/(support gem|หินซัพพอร์ต)/, 'gem.supportgem'],
  [/(skill gem|หินสกิล)/, 'gem.activegem'],
  [/(weapon|อาวุธ)/, 'weapon'],
  [/(armou?r piece|ชิ้นเกราะ)/, 'armour'],
];

/** Currency words after a price, matched against the whole word. */
export const CURRENCY_WORDS: ReadonlyArray<readonly [RegExp, Currency]> = [
  [/^(div|divs|divine|divines|ดิไวน์|ดิไวน|ดีไวน์|ดิฟ|ดิว|ดิ)$/, 'divine'],
  [/^(ex|exa|exalt|exalts|exalted|เอ็กซ์|เอ็ก|เอ็กซ์?ซอล\S*|เอ็กซ์?ซ่า)$/, 'exalted'],
  [/^(c|chaos|เคออส|เคออ)$/, 'chaos'],
  [/^(regal|รีกัล)$/, 'regal'],
  [/^(vaal|วาล)$/, 'vaal'],
  [/^(alch|alchemy)$/, 'alch'],
  [/^(annul|annulment|อนัล)$/, 'annul'],
  [/^(aug|augmentation)$/, 'aug'],
  [/^(transmute|transmutation)$/, 'transmute'],
  [/^(mirror|มิลเลอร์|มิเรอร์)$/, 'mirror'],
];

/** Rarity words: [pattern, rarity]. */
export const RARITY_WORDS: ReadonlyArray<readonly [RegExp, 'rare' | 'unique' | 'magic']> = [
  [/(\brare\b|แรร์|เหลือง)/, 'rare'],
  [/(unique|ยูนิค|ยูนีค)/, 'unique'],
  [/(\bmagic\b|เมจิก)/, 'magic'],
];
/** Rarity words that are blanked out so they don't look like stats. */
export const RARITY_BLANK = /(\brare\b|แรร์|unique|ยูนิค|ยูนีค|\bmagic\b|เมจิก)/g;

/** How far (in characters) a number may be from its stat words. */
export const NUMBER_REACH = 14;

/* ---------- extra filters, groups and listing words ---------- */

/** [pattern, filter key, which bound the nearby number sets]. Checked before stats. */
export type FilterNumRule = readonly [RegExp, string, 'min' | 'max'];
export const FILTER_NUM_RULES: readonly FilterNumRule[] = [
  [/(\bpdps\b|phys(?:ical)?\s?dps|ดีพีเอส\s?กายภาพ)/, 'equipment_filters.pdps', 'min'],
  [/(\bedps\b|ele(?:mental)?\s?dps|ดีพีเอส\s?ธาตุ)/, 'equipment_filters.edps', 'min'],
  [/(\bdps\b|ดีพีเอส)/, 'equipment_filters.dps', 'min'],
  [/(\baps\b|attacks? per second|ตีต่อวินาที)/, 'equipment_filters.aps', 'min'],
  [/(armou?r (?:value|rating)|ค่าเกราะ|\bar\b|(?<!body |chest )\barmou?r\b(?!\s?(?:piece|and))|(?<!ชุด|เสื้อ|ชิ้น)เกราะ(?!\s?(?:และ|กับ|กัน|ส่งผล|ใช้กับ))|อา(?:ร์)?เมอร์?)/, 'equipment_filters.ar', 'min'],
  [/(evasion(?: rating)?|ค่าหลบ(?:หลีก)?|หลบหลีก|\bevas?\b|อีวา(?:ชั่น)?|อีเวชั่?น)/, 'equipment_filters.ev', 'min'],
  [/(block(?: chance)?|โอกาสบล็อ[กค]|บล็อ[กค]|บล๊อ[กค])/, 'equipment_filters.block', 'min'],
  [/(total augment sockets?|ช่อง\s?(?:augment|อ๊?อกเมนต์)\s?รวม)/, 'equipment_filters.total_augment_sockets', 'min'],
  [/(augment(?:able)? sockets?|ช่อง\s?(?:augment|อ๊?อกเมนต์)|rune sockets?|ช่องรูน|\bsockets?\b|ซ็อกเก็ต)/, 'equipment_filters.rune_sockets', 'min'],
  [/(sacred water|น้ำศักดิ์สิทธิ์)/, 'misc_filters.sanctum_gold', 'min'],
  [/(quality|คุณภาพ|ควอลิตี้|\bq(?=\s?\d))/, 'type_filters.quality', 'min'],
  [/(gem level|เลเวล\s?(?:เจม|หิน)|(?:เจม|หิน)\s?เลเวล)/, 'misc_filters.gem_level', 'min'],
  [/(area level|monster level|เลเวล\s?(?:พื้นที่|ดัน|แมพ|โซน|มอน(?:สเตอร์)?|ด่าน|ห้อง|ไทรอัล)|(?:มอน|มอนสเตอร์)\s?เลเวล)/, 'misc_filters.area_level', 'min'],
  // a bare "level 20" is a gem's level
  [/((?:\blevel\b|\blvl\b|\blv\b|\blevels?\b|เลเวล|เลเวิล|เลเวว|เลวล|ระดับ|lvl\.)(?=\s?(?:ไม่ต่ำกว่า|อย่างน้อย|ขึ้นไป)?\s?\d))/, 'misc_filters.gem_level', 'min'],
  [/(\btier|ทีเออร์|เทียร์|\bt(?=\d{1,2}\b))/, 'map_filters.map_tier', 'min'],
  [/(pack ?size|แพ็?ค\s?ไซส์|ขนาดฝูง)/, 'map_filters.map_packsize', 'min'],
  [/(monster effectiveness|ความแรงมอน\S*)/, 'map_filters.map_magic_monsters', 'min'],
  [/(monster rarity|rare monsters?)/, 'map_filters.map_rare_monsters', 'min'],
  [/(revives?|ชุบชีวิต|ฟื้นคืนชีพ)/, 'map_filters.map_revives', 'min'],
  [/(waystone drop(?: chance)?|drop chance|โอกาสดรอป\S*)/, 'map_filters.map_bonus', 'min'],
];

/** Required level: "req lvl 60", "เลเวลใส่ไม่เกิน 65". Sets req_filters.lvl max. */
export const REQ_LEVEL = /(?:req(?:uire[sd]?)?\.?\s*(?:level|lvl|lv)|level req\w*|char(?:acter)?\.? ?(?:level|lvl|lv)|เลเวล(?:ของ)?\s?ตัวละคร(?:ที่)?|เลเวลที่(?:ต้อง)?(?:ใช้|การ)|เลเวล(?:ที่)?\s?(?:ต้อง)?ใส่(?:ได้)?|ใส่ได้(?:ที่)?\s*(?:เลเวล|lvl|lv))\s*(?:ไม่เกิน|<=?|ต่ำกว่า|under|max|สูงสุด)?\s*(\d+)/;

/** Item state words: [pattern, misc filter id, option]. Negative forms come first. */
const NO = '(?:ไม่\\s?(?:เอา|ใช่)?\\s?|\\bno\\s|\\bnot\\s|non[- ]?)';
const neg = (word: string) => new RegExp(`(${NO}(?:${word})|un(?:${word}))`);
/**
 * Seller mode asked for in words → the trade site's status. "Instant Buyout" is `securable`,
 * "In Person" is `online`, both is `available` (checked on the site, Dec 2026). First match wins.
 */
const INSTANT = '(?:ซื้อ(?:ได้)?(?:แบบ)?ทันที|เทรด(?:แบบ)?ทันที|ซื้อขาดทันที|อินส(?:แตนท์|แตน)\\s?(?:บาย|เทรด)|instant\\s?(?:buy(?:\\s?-?out|ing)?|trade|purchase))';
const IN_PERSON = '(?:เทรดกับคน|ซื้อกับคน|เทรด(?:แบบ)?(?:ปกติ|ธรรมดา)|แบบทักคนขาย|in[\\s-]?person)';
export const STATUS_RULES: ReadonlyArray<readonly [RegExp, TradeStatus]> = [
  [new RegExp(`${INSTANT}\\s?(?:และ|กับ|หรือ|\\+|and|or)\\s?${IN_PERSON}|${IN_PERSON}\\s?(?:และ|กับ|หรือ|\\+|and|or)\\s?${INSTANT}|ทั้งสองแบบ`), 'available'],
  [new RegExp(`(?:ไม่เอา|ไม่ต้อง|no)\\s?(?:แบบ)?${INSTANT}`), 'online'],
  [new RegExp(`(?:ไม่เอา|ไม่ต้อง|no)\\s?(?:แบบ)?${IN_PERSON}`), 'securable'],
  [new RegExp(`${INSTANT}(?:เท่านั้น|อย่างเดียว)?`), 'securable'],
  [new RegExp(`${IN_PERSON}(?:เท่านั้น|อย่างเดียว)?`), 'online'],
  [/(ออฟไลน์(?:ก็ได้|ด้วย)|รวม(?:คน)?ออฟไลน์|ผู้ขายทั้งหมด|include offline)/, 'any'],
];

/**
 * "Sale type" filter. Only words that ask for it set it: "price with note" finds almost
 * nothing, so it must never be a guess (v2.7.0). The first rule is the negative form.
 */
export const SALE_RULES: ReadonlyArray<readonly [RegExp, '' | 'priced_with_info' | 'unpriced']> = [
  [/(?:ไม่(?:เอา|ต้อง(?:การ|มี)?|มี)|no|without)\s?(?:ราคาพร้อม)?\s?(?:โน้?[ตทด]|หมายเหตุ|notes?\b)/, ''],
  [/((?:มี|ขอ|เอา)(?:ราคา)?(?:พร้อม|ติด)?\s?(?:โน้[ตทด]|หมายเหตุ)|price(?:d)? with (?:a )?note|with (?:a )?note)/, 'priced_with_info'],
  [/(ไม่(?:ได้)?ตั้งราคา|unpriced|no listed price)/, 'unpriced'],
];

export const OPTION_RULES: ReadonlyArray<readonly [RegExp, string, string]> = [
  [/((?:twice|double)[- ]?corrupt\w*|คอ\S?รัป\S*\s?(?:สอง|2)\s?ครั้ง|corrupt\w*\s?(?:สอง|2)\s?ครั้ง)/, 'twice_corrupted', 'true'],
  [/(cultivated)/, 'mutated', 'true'],
  [/(unrevealed|\bveiled\b|ม็อดยังไม่เปิด|ยังไม่เปิดม็อด)/, 'veiled', 'true'],
  [/(foreseeing)/, 'foreseeing', 'true'],
  [neg('คอ\\S?รัป\\S*|corrupt\\w*'), 'corrupted', 'false'],
  [/(คอ\S?รัป\S*|corrupt\w*)/, 'corrupted', 'true'],
  [/(unid\w*|ยังไม่\s?ไอดี|ไม่\s?ได้?\s?ไอดี)/, 'identified', 'false'],
  [/(\bidentified\b|ไอดีแล้ว)/, 'identified', 'true'],
  [neg('fractur\\w*|แฟรคเจอร์\\S*'), 'fractured_item', 'false'],
  [/(fractured item|แฟรคเจอร์\S*)/, 'fractured_item', 'true'],
  [neg('mirror\\w*|มิเรอร์'), 'mirrored', 'false'],
  [/(mirrored|มิเรอร์)/, 'mirrored', 'true'],
  [neg('desecrat\\w*'), 'desecrated', 'false'],
  [/(desecrated item)/, 'desecrated', 'true'],
  [neg('sanctif\\w*'), 'sanctified', 'false'],
  [/(sanctified)/, 'sanctified', 'true'],
];

/** "listed within 3 days", "ลงขายใน 1 วัน", "ภายใน 12 ชม". Number is optional (= 1). */
export const LISTED = /(?:(?:ลง(?:ขาย)?|โพสต์|listed|posted|indexed)\s*(?:ภายใน|ใน|within|in(?: the last)?|ไม่เกิน|ล่าสุด)?|ภายใน|within|in the last)\s*(\d+)?\s*(ชั่วโมง|ชม\.?|hours?|hrs?|h\b|วัน|days?|d\b|สัปดาห์|อาทิตย์|weeks?|w\b|เดือน|months?)/;
/** Hours for each unit word in LISTED. */
export const LISTED_UNITS: ReadonlyArray<readonly [RegExp, number]> = [
  [/^(ชั่วโมง|ชม|hours?|hrs?|h)/, 1], [/^(วัน|days?|d)/, 24],
  [/^(สัปดาห์|อาทิตย์|weeks?|w)/, 168], [/^(เดือน|months?)/, 720],
];
/** Trade site "listed" options, in hours. */
export const INDEXED_OPTIONS: ReadonlyArray<readonly [number, string]> = [
  [1, '1hour'], [3, '3hours'], [12, '12hours'], [24, '1day'], [72, '3days'],
  [168, '1week'], [336, '2weeks'], [720, '1month'], [1440, '2months'],
];
export const LISTED_TODAY = /(วันนี้|today)/;

/** One item per seller. */
export const COLLAPSE = /(คนละคน|ผู้ขายละ\s?(?:1|หนึ่ง)\s?(?:ชิ้น)?|คนขายละ\s?(?:1|หนึ่ง)|one per (?:seller|account)|collapse|ไม่ซ้ำ(?:คน|ผู้)ขาย)/;

/** Weighted-sum words. The nearest number becomes the group's minimum. */
export const SUM_MARKER = /(ผลรวม|รวมกัน(?:ได้)?|คะแนนรวม|รวมค่า|\bsum\b|weighted|ถ่วงน้ำหนัก)/;
/** Bare "รวม" counts as a sum word only at the start of a word ("รวมต้านกับเลือด", not "ชีวิตรวม"). */
export const SUM_BARE = /(?:^|\s)(รวม)/;

/** Count forms: "3 ใน 4", "3 of 4", "นับ 3 อย่าง", "อย่างน้อย 3 อย่าง", "any 3". Group 1 is N. */
export const COUNT_MARKERS: readonly RegExp[] = [
  /(\d+)\s*(?:ใน|จาก|of|\/)\s*(\d+)(?:\s*(?:อย่าง(?!ละ)|ตัว(?!ละ)|ค่า(?!ละ)|stats?|mods?))?/,
  /(?:นับ|count)\s*(\d+)\s*(?:อย่าง(?!ละ)|ตัว(?!ละ)|ค่า(?!ละ)|ชนิด|stats?|mods?)?/,
  /(?:อย่างน้อย|at least|ขั้นต่ำ|any)\s*(\d+)\s*(?:อย่าง(?!ละ)|ตัว(?!ละ)|ค่า|ชนิด|stats?|mods?|of (?:these|them|the following))/,
  /(\d+)\s*(?:อย่าง|ชนิด)(?!ละ|น้อย)/,
];
/** "อย่างละ 20", "each 20": default minimum for each stat in a count group. */
export const EACH_MIN = /(?:อย่างละ|ตัวละ|ค่าละ|each|apiece)\s*(\d+(?:\.\d+)?)/;

/** Words that put the stats right after them into a "not" group. */
export const NEGATION = /(ไม่เอา|ไม่มี|ห้ามมี|ไม่ต้องการ|ไม่อยากได้|without|exclude|\bno\b|\bnot\b)/;
/** Joiners that carry a negation on to the next stat ("ไม่เอา ต้านไฟ หรือ ต้านเย็น"). */
export const NEG_JOIN = /^[\s,]*(?:หรือ|หรือว่า|or|และ|and|กับ|\/)?[\s,]*$/;

/**
 * Pasted items: stats worth switching on even without a tier (most wanted first).
 * Other mods are still added, switched off. Life, resistances and the item's own
 * Armour/ES/DPS are handled separately (see parse/itemText.ts).
 */
export const IMPORTANT_REFS: readonly string[] = [
  '# to Level of all Skills', '# to Level of all Spell Skills', '# to Level of all Minion Skills',
  '# to Level of all Projectile Skills', '# to Level of all Melee Skills', '# to Level of all Attack Skills',
  '# to Level of all Lightning Spell Skills', '# to Level of all Fire Spell Skills', '# to Level of all Cold Spell Skills',
  '# to Level of all Chaos Spell Skills', '# to Level of all Physical Spell Skills',
  '#% increased Movement Speed', '# to Spirit', '#% to all Maximum Elemental Resistances',
  'Bow Attacks fire # additional Arrows', '#% increased Spell Damage', '#% increased Cast Speed', '#% increased Attack Speed',
  '#% increased Critical Hit Chance for Spells', '#% increased Critical Spell Damage Bonus',
  '#% increased Critical Hit Chance', '#% increased Critical Damage Bonus',
  '#% increased maximum Energy Shield', '#% increased maximum Life', '#% increased Energy Shield',
  '#% increased Armour', '#% increased Evasion Rating', '#% increased Armour and Evasion',
  '#% increased Armour and Energy Shield', '#% increased Evasion and Energy Shield',
  'Minions deal #% increased Damage', 'Minions have #% increased maximum Life', 'Minions have #% increased Attack and Cast Speed',
  '#% increased Physical Damage', '#% increased Elemental Damage', '#% increased Elemental Damage with Attacks',
  '#% increased Lightning Damage', '#% increased Fire Damage', '#% increased Cold Damage', '#% increased Chaos Damage',
  'Gain #% of Damage as Extra Lightning Damage', 'Gain #% of Damage as Extra Fire Damage',
  'Gain #% of Damage as Extra Cold Damage', 'Gain #% of Damage as Extra Chaos Damage',
  '#% increased Rarity of Items found', '# Charm Slot', '#% increased Skill Speed',
];

/* ---------- best value and priorities ---------- */

/** "Best value / highest total": turns the named stats into one weighted sum. */
export const BEST_VALUE = /(คุ้มค่าที่สุด|คุ้มที่สุด|คุ้มสุดๆ?|คุ้มๆ|ความคุ้มค่า|คุ้มค่า|(?:ผลรวม|รวมกัน|รวม)(?:ได้)?(?:ที่)?(?:ดี|มาก|สูง|เยอะ)(?:ที่)?สุด|ได้(?:มาก|เยอะ)(?:ที่)?สุด|(?:ดี|มาก|เยอะ|สูง)ที่สุด|best\s?value|best (?:sum|total|overall|stats?|rolls?)|highest (?:total|sum|stats?)|max(?:imum|imize|imise)? (?:sum|total|stats?)|most (?:stats?|value)|bang for (?:the |your )?buck|value for money|\bbis\b|best in slot|god\s?roll|ก็อด\s?โรล|โรลดีสุด|(?:เยอะ|ดี)สุด|(?:ค่า|เปอร์เซ็?น?ต?์?|เปอร์|%)\s?(?:ที่)?(?:สูง|เยอะ|มาก|ดี)(?:ที่)?สุด|สูงๆ\s?หน่อย|max(?:imum)? (?:percent|roll|%)|highest (?:percent|roll|%))/;
/** "In this order": the stats' order is their priority. */
export const IN_ORDER = /(ตามลำดับ(?:ความสำคัญ)?|เรียง(?:ตาม)?(?:ความ)?สำคัญ|เรียงลำดับ|in (?:that |this )?order|by priority|ordered by|priority order)/;
/** "อันดับ 1", "priority 2", "p3", "อันดับแรก". Group 1 is the rank. */
export const RANK_MARK = /(?:อันดับ(?:ที่)?|ลำดับ(?:ที่)?|ความสำคัญ(?:อันดับ)?|priority|prio|rank|\bp(?=\d)|#)\s?(\d|หนึ่ง|แรก|สอง|สาม|สี่|ห้า|one|two|three|four|five|first|second|third)/;
/** "1. ชีวิต 2. ต้าน" list numbers. Group 1 is the rank. */
export const RANK_LIST = /(?:^|\s|,)([1-6])\s?[.)](?=\s)/;
export const RANK_WORDS: Readonly<Record<string, number>> = {
  'หนึ่ง': 1, 'แรก': 1, 'สอง': 2, 'สาม': 3, 'สี่': 4, 'ห้า': 5,
  one: 1, first: 1, two: 2, second: 2, three: 3, third: 3, four: 4, five: 5,
};
/** "เน้นชีวิต", "focus life": the next stat(s) come first. */
export const FOCUS_BEFORE = /(เน้น(?:ที่|ไปที่)?|focus(?:ing)? on|prioriti[sz]e|อยากได้\S{0,4}ที่สุด(?:คือ)?|สำคัญสุดคือ|หลักๆ(?:คือ)?)/;
/** "ชีวิตสำคัญสุด": the stat just before comes first. */
export const FOCUS_AFTER = /(สำคัญ(?:ที่)?สุด|มาก่อน|เป็นหลัก|ต้องมาก่อน|ก่อนอื่น|is (?:the )?(?:most important|priority|top priority)|first priority|main stat)/;
/** "life > res > ms": a chain, first highest. */
export const CHAIN = /\s?(?:>+|→|=>|->)\s?/;

/**
 * A good roll for each stat, used to put stats on one scale in a best-value sum
 * when the request gives no number: each stat at this value scores 100 points.
 * Rough PoE2 values for one item; edit freely.
 */
export const TYPICAL: Readonly<Record<string, number>> = {
  '+# total maximum Life': 100, '+# total maximum Mana': 90, '+# total maximum Energy Shield': 80,
  '#% total Elemental Resistance': 80, '#% total Resistance': 90, '#% total to all Elemental Resistances': 15,
  '#% total to Fire Resistance': 35, '#% total to Cold Resistance': 35, '#% total to Lightning Resistance': 35,
  '#% total to Chaos Resistance': 25, '#% increased Movement Speed': 30, '# to Spirit': 40,
  '+# total to Strength': 30, '+# total to Dexterity': 30, '+# total to Intelligence': 30, '+# total to all Attributes': 15,
  '#% increased Spell Damage': 80, '#% increased Cast Speed': 20, '#% increased Attack Speed': 15,
  '#% increased Critical Hit Chance': 30, '#% increased Critical Damage Bonus': 30,
  '#% increased Critical Hit Chance for Attacks': 30, '#% increased Critical Damage Bonus for Attack Damage': 30,
  '#% increased Spirit': 40,
  '#% increased Critical Hit Chance for Spells': 60, '#% increased Critical Spell Damage Bonus': 60,
  '# to Level of all Spell Skills': 3, '# to Level of all Minion Skills': 3, '# to Level of all Projectile Skills': 3,
  '# to Level of all Melee Skills': 3, '# to Level of all Attack Skills': 3, '# to Level of all Skills': 1,
  '#% increased Rarity of Items found': 20, '#% increased Elemental Damage': 40, '#% increased Physical Damage': 100,
  '#% increased Lightning Damage': 50, '#% increased Fire Damage': 50, '#% increased Cold Damage': 50, '#% increased Chaos Damage': 50,
  '#% increased maximum Life': 8, '#% increased maximum Mana': 10, '#% increased maximum Energy Shield': 15,
  '#% increased Energy Shield': 80, '#% increased Armour': 80, '#% increased Evasion Rating': 80,
  '# Life Regeneration per second': 20, '#% increased Mana Regeneration Rate': 40, '# to Accuracy Rating': 300,
  'Minions deal #% increased Damage': 40, 'Minions have #% increased maximum Life': 25,
  '#% increased Area of Effect': 15, '#% increased Projectile Speed': 30, '#% increased Skill Speed': 10,
  'Bow Attacks fire # additional Arrows': 1, '# to Stun Threshold': 150,
  '#% of Armour also applies to Elemental Damage': 25,
};

/**
 * Endgame keys and dungeon names, turned into one English word each before parsing (v2.5.1),
 * so the item aliases and CATEGORY_RULES only need that word. Players mix Thai and English
 * and misspell freely: "ตั๋ว ลง Trials of chaos", "กุญแจลง ไทรอัลเคออส", "ตั๋วเซเคมา", "Seikemat".
 * A bare "เคออส / chaos" is left alone: it is also chaos resistance.
 */
const KEYW = '(?:กุญแจ|กุญเเจ|กุนแจ|กุญเจ|คีย์|ตั๋ว|ตั้ว|keys?|tickets?)';
const GOW = '(?:ที่)?(?:ใช้|เอาไว้|สำหรับ)?\\s?(?:ลง|เข้า|เปิด|ไป|ตี|เล่น)?';
const TRIALW = '(?:ไท?ร(?:อั|เอิ|ยั|ี|อะ)?ล|ไทรอัล|ไตร(?:อั|เอิ)?ล|ทราย(?:อั|แอ|เอิ)ล|เทร(?:ีย|ีอั|ี|ย)?ล|ทดสอบ|การทดสอบ|ทดลอง|ห้อง|ด่าน|ดัน)';
const CHAOS_TH = '(?:เค(?:ออ|อ|โอ|า)[สซทศ]|คาออส|เคออส)';
export const ENDGAME_SPELLING: ReadonlyArray<readonly [RegExp, string]> = [
  // Trial of Chaos / Inscribed Ultimatum
  [/\btrials?\s?(?:of\s?)?(?:the\s?)?c?h?a?os\b|\bchaos\s?trials?\b|\btrial\s?master\b|\bultimat(?:um|am|om|ium)s?\b/g, ' ultimatum '],
  [new RegExp(`${TRIALW}\\s?(?:ของ|แห่ง|ออฟ|of)?\\s?(?:เดอะ|the)?\\s?(?:${CHAOS_TH}|chaos)`, 'g'), ' ultimatum '],
  [/ตัว(?=\s?(?:ลง\s?|เข้า\s?)?เคออส)/g, 'ตั๋ว'],
  [new RegExp(`${KEYW}\\s?${GOW}\\s?(?:${CHAOS_TH}|chaos)(?!\\s?(?:ต้าน|res|dmg|ดาเมจ|damage|\\d))`, 'g'), ' ultimatum '],
  [new RegExp(`${KEYW}\\s?${GOW}\\s?(?:อัล|อุล)(?:ติ|ทิ)(?![ก-๙])`, 'g'), ' ultimatum '],
  [/(?:อัล|อุล|อัลท|อั้ล)(?:ติ|ทิ|ตี|ทิ)\s?(?:เม|เมท|เมต|เมด)(?:ทั่?้?ม|ตั้?่?ม|ทัม|ตัม|เทิม|ทั่ม|ตั้ม|ท|ต)?|ไทรอัลมาสเตอร์|ไทรอัล\s?มาสเตอร์/g, ' ultimatum '],
  // Trial of the Sekhemas / Barya
  [/\bs[ae]i?k+h?[ae]?m[ae]?[ts]?h?s?\b|\bsanctums?\b|\bzarokh?\b/g, ' sekhemas '],
  [/(?:เซ|ไซ|เซ็)\s?(?:ก?เค|ก?คี|ค|เคห์|ค์|เข|เคะ|กเ)\s?(?:ม่า|มา|มัส|มาส|มัท|มัต|เมท|เม็ท|เมต|มะ|เมส|มัด|เมด|หมัด)|ซ[ัา]ง\s?ตั[ม้]|แซ[งน]ค?์?\s?[ตท][ัิ]ม|ซาน\s?ตั[มน]|ซาร็อ[คก]/g, ' sekhemas '],
  [/บาร์\s?ย่าร?์?|บาร์ยา|บา\s?เรีย|บาร์เรีย|บาย่า|บารย่า|บาร์ยะ|บาร์เยีย|\bbaryas?\b/g, ' barya '],
  // Breach
  [/(?:เศษ|สปลิ?น?เตอร์|ชิ้นส่วน)\s?(?=บรีช|บรีซ|บรีส|breach|ซิมู|simu)/g, ' splinter '],
  [/บรีช|บรีซ|บรีส|บรี้ช/g, ' breach '],
  [/\bbreach\s*(?:stones?\b|สโตน)|\bxesht\b|เซ[ชส]ท์|เซสต์/g, ' breachstone '],
  // Delirium / Simulacrum
  [/ซิ?มู\s?ลา?\s?คร?[ัะ]?ม|ซิมูล่า|ซิมู(?![ก-๙])/g, ' simulacrum '],
  [/\bsimu\b/g, ' simulacrum '],
  [/เดลิ\s?เรียม|ดีลิ\s?เรียม|เดลิ\s?เลียม|ดิลิ\s?เรียม|เดลิ(?![ก-๙])/g, ' delirium '],
  [new RegExp(`${KEYW}\\s?${GOW}\\s?(?:ดัน|แมพ)?\\s?delirium(?!\\s?tablet)`, 'g'), ' simulacrum '],
  // Expedition and the other tablet mechanics
  [/เอ็?[กค]ซ?์?\s?(?:เพ|เป|ปิ|สเป|สเพ|ซ์เพ)\s?(?:ดิ|ดี)\s?ชั่?น|เอ็กซ์เพ(?![ก-๙])|เอ็กเป(?![ก-๙])/g, ' expedition '],
  [/ล็?อ[กค]\s?บุ[๊้]?[กค]|ล๊อ[กค]\s?บุ[๊้]?[กค]/g, ' logbook '],
  [/ริ[ทช]?\s?ชวล|ริจวล|ริทัวล|ริชชวล|ริทวล|ริชวล/g, ' ritual '],
  [/อะ?บิ[สซ]|แอบ?บิ[สซ]|อเบส|อบิส/g, ' abyss '],
  [/อิร?์?เรดิเอ[ทต]|อิเรดิเอ[ทต]|ฉายรังสี/g, ' irradiated '],
  [/โอเวอร์\s?เซียร์|โอเวอร์\s?ซีเออร์/g, ' overseer '],
  [/เทม\s?เพิล|เทม\s?เปิ้ล|วิหาร/g, ' temple '],
  [/แท็?[บป]\s?เล็?[ตทด]์?|แทบเล็ต|แท็บเล็ท/g, ' tablet '],
  [/\s{2,}/g, ' '],
];

/**
 * Spellings fixed before parsing, so the rules above stay short: Thai transliterations
 * and common typos → one form. Also splits a number glued to a word ("ms30", "ชีวิต80").
 */
export const SPELLING: ReadonlyArray<readonly [RegExp, string]> = [
  [/ดาเม[ทดต]|แดเม[จท]|ดาเมจจ/g, 'ดาเมจ'],
  [/(?:ค่า)?(?:รี|เร)ซิ[สซ](?:แตนซ์|แทนซ์|ต์|ท์)?|รีซีส/g, 'ต้าน'],
  [/ฟิสิคั?ล|ฟิสิค[อั]ล/g, 'ฟิสิคอล'],
  [/มิ?น?เนี[่้]?ยน/g, 'มิเนียน'],
  [/ไลฟ(?!์)/g, 'ไลฟ์'],
  [/คริติ?คอล|คริติคัล/g, 'คริติคอล'],
  [/(\d)\s?(?:เปอร์\s?เซ็?นต์?|เปอร์เซ็น|percent)/g, '$1%'],
  [/เอ๊ก(?:ซ์)?/g, 'เอ็กซ์'],
  [/(?:สกิล\s?)?(?:เมลี่?(?!ย)|เมรี่?(?!ย)|เมเล่|เมเลย์)(?:\s?สกิล)?/g, ' melee skill '],
  [/(\d)บวก/g, '$1+'],
  [/([a-z]{2,})(\d)/g, '$1 $2'],
  [/(\d)([a-z]{2,})/g, '$1 $2'],
  [/([ก-ฮะ-์])(\d)/g, '$1 $2'],
  [/(\d%?)([ก-ฮเ-ไ])/g, '$1 $2'],
];

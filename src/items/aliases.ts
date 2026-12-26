/**
 * Thai (and short English) names players type for endgame keys and entry items,
 * each pointing to the item's exact English type on the trade site (v2.5.0).
 * Category words ("บาร์ย่า", "กุญแจบอส" ...) live in parse/rules.ts CATEGORY_RULES;
 * these are for one exact item. Spaced and unspaced spellings are both listed.
 */
export const ITEM_ALIASES: ReadonlyArray<readonly [string, string]> = [
  // Trial of the Sekhemas
  ['จินน์ barya', 'Djinn Barya'], ['จิน barya', 'Djinn Barya'], ['จินส์ barya', 'Djinn Barya'], ['djin barya', 'Djinn Barya'], ['ตั๋วจินน์', 'Djinn Barya'], ['ตั๋วจิน', 'Djinn Barya'], ['barya จินน์', 'Djinn Barya'], ['barya จิน', 'Djinn Barya'],
  ['barya เวลา', 'Test of Time Barya'], ['barya time', 'Test of Time Barya'], ['time barya', 'Test of Time Barya'],
  ['barya พละกำลัง', 'Test of Strength Barya'], ['barya str', 'Test of Strength Barya'], ['strength barya', 'Test of Strength Barya'],
  ['barya ความตั้งใจ', 'Test of Will Barya'], ['will barya', 'Test of Will Barya'],
  ['barya ไหวพริบ', 'Test of Cunning Barya'], ['cunning barya', 'Test of Cunning Barya'],
  // Trial of Chaos
  ['อินสคริปต์ ultimatum', 'Inscribed Ultimatum'], ['อินสคริป ultimatum', 'Inscribed Ultimatum'], ['inscribed ultimatums', 'Inscribed Ultimatum'],
  ['cowardly fate', 'Cowardly Fate'], ['deadly fate', 'Deadly Fate'], ['victorious fate', 'Victorious Fate'],
  ['เฟทขี้ขลาด', 'Cowardly Fate'], ['เฟทมรณะ', 'Deadly Fate'], ['เฟทชัยชนะ', 'Victorious Fate'],
  // Breach / Delirium
  ['breach สปลินเตอร์', 'Breach Splinter'], ['breach splinters', 'Breach Splinter'],
  
  
  ['breachlord sac', 'Breachlord Sac'], ['ถุง breach ลอร์ด', 'Breachlord Sac'], ['breach ลอร์ด', 'Breachlord Sac'],
  // pinnacle keys
  ['คูเลแมค', "Kulemak's Invitation"], ['คูเลมัค', "Kulemak's Invitation"], ['บัตรเชิญคูเลแมค', "Kulemak's Invitation"], ['kulemak', "Kulemak's Invitation"],
  ['origin core', 'Origin Core'], ['ออริจินคอร์', 'Origin Core'], ['origin spark', 'Origin Spark'], ['ออริจินสปาร์ค', 'Origin Spark'],
  ['origin cradle', 'Origin Cradle'], ['ออริจินเครเดิล', 'Origin Cradle'],
  ['raven reflection', "Raven's Reflection"], ['เงาสะท้อนเรเวน', "Raven's Reflection"],
  ['triskelion', 'The Triskelion Reforged'], ['ทริสเคเลียน', 'The Triskelion Reforged'],
  ['หัวราชา', 'Head of the King'], ['head of the king', 'Head of the King'],
  ['audience with the king', 'An Audience with the King'],
  ['call of the shadows', 'Call of the Shadows'],
  // precursor tablets: Thai names become English before this (rules.ts ENDGAME_SPELLING), so
  // "แท็บเล็ตบรีช" arrives as "tablet breach"; "Breach Tablet" itself is in items.json
  ...['breach', 'abyss', 'delirium', 'expedition', 'ritual', 'temple', 'overseer', 'irradiated'].map(
    (m) => [`tablet ${m}`, `${m[0].toUpperCase()}${m.slice(1)} Tablet`] as const),
  ['tablet บอส', 'Overseer Tablet'],
  // splinters and other reversed word orders
  ['splinter breach', 'Breach Splinter'], ['splinter simulacrum', 'Simulacrum Splinter'], ['simulacrum splinters', 'Simulacrum Splinter'],
  ['simulacrum', 'Simulacrum'], ['breachlord', 'Breachlord Sac'],
  ['logbook expedition', 'Expedition Logbook'],
];

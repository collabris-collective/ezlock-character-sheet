const subclassExtraSpells = {
  Alchemist: 'Healing Word, Ray of Sickness|Flaming Sphere, Melf’s Acid Arrow|Gaseous Form, Mass Healing Word|Blight, Death Ward|Cloudkill, Raise Dead',
  Armorer: 'Magic Missile, Thunderwave|Mirror Image, Shatter|Hypnotic Pattern, Lightning Bolt|Fire Shield, Greater Invisibility|Passwall, Wall of Force',
  Artillerist: 'Shield, Thunderwave|Scorching Ray, Shatter|Fireball, Wind Wall|Ice Storm, Wall of Fire|Cone of Cold, Wall of Force',
  'Battle Smith': 'Heroism, Shield|Branding Smite, Warding Bond|Aura of Vitality, Conjure Barrage|Aura of Purity, Fire Shield|Banishing Smite, Mass Cure Wounds'
};
const landCircleSpells = [
  ['Arctic', 'Hold Person, Spike Growth', 'Sleet Storm, Slow', 'Freedom of Movement, Ice Storm', 'Commune with Nature, Cone of Cold'],
  ['Coast', 'Mirror Image, Misty Step', 'Water Breathing, Water Walk', 'Control Water, Freedom of Movement', 'Conjure Elemental, Scrying'],
  ['Desert', 'Blur, Silence', 'Create Food and Water, Protection from Energy', 'Blight, Hallucinatory Terrain', 'Insect Plague, Wall of Stone'],
  ['Forest', 'Barkskin, Spider Climb', 'Call Lightning, Plant Growth', 'Divination, Freedom of Movement', 'Commune with Nature, Tree Stride'],
  ['Grassland', 'Invisibility, Pass without Trace', 'Daylight, Haste', 'Divination, Freedom of Movement', 'Dream, Insect Plague'],
  ['Mountain', 'Spider Climb, Spike Growth', 'Lightning Bolt, Meld into Stone', 'Stone Shape, Stoneskin', 'Passwall, Wall of Stone'],
  ['Swamp', 'Darkness, Melf’s Acid Arrow', 'Water Walk, Stinking Cloud', 'Freedom of Movement, Locate Creature', 'Insect Plague, Scrying'],
  ['Underdark', 'Spider Climb, Web', 'Gaseous Form, Stinking Cloud', 'Greater Invisibility, Stone Shape', 'Cloudkill, Insect Plague']
];

function subclassReferenceTable(name, classKey, formatSpellName) {
  if (name === 'Eldritch Knight' || name === 'Order of the Profane Soul') {
    const knight = name === 'Eldritch Knight';
    const known = knight ? [3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13] :
      [2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,11];
    return {
      caption: knight ? 'Eldritch Knight Spellcasting' : 'Profane Soul Pact Magic',
      heads: [knight ? 'Fighter level' : 'Blood Hunter level', 'Cantrips', 'Spells known',
        ...(knight ? ['1st slots', '2nd slots', '3rd slots', '4th slots'] : ['Slots', 'Slot level'])],
      rows: known.map((spells, index) => {
        const level = index + 3;
        const rank = level >= 19 ? 4 : level >= 13 ? 3 : level >= 7 ? 2 : 1;
        const slots = knight ? [level === 3 ? 2 : level < 7 ? 3 : 4, level < 7 ? '—' : level < 10 ? 2 : 3,
          level < 13 ? '—' : level < 16 ? 2 : 3, level < 19 ? '—' : 1] : [level < 6 ? 1 : 2, rank];
        return [level, level < 10 ? 2 : 3, spells, ...slots];
      }),
      note: knight ? 'Use Intelligence for wizard spell attacks and saves. At level 3 choose two wizard cantrips and three 1st-level spells, two from abjuration or evocation. Later leveled spells use those schools except at fighter levels 8, 14, and 20. When you gain a fighter level, you can replace one spell, respecting the original school restriction. Slots return on a long rest.' :
        'You can learn or replace a warlock spell of an eligible level when you gain a Blood Hunter level. All your Pact Magic slots are the same level. Slots return on a short or long rest.'
    };
  }
  if (name === 'Circle of the Land') return {
    caption: 'Circle Spells by Terrain',
    heads: ['Terrain', 'Druid 3', 'Druid 5', 'Druid 7', 'Druid 9'],
    rows: landCircleSpells, note: 'Select a terrain. These spells are always prepared and do not count against your preparation limit.'
  };
  if (name === 'Lunar Sorcery') return {
    caption: 'Lunar Spells',
    heads: ['Sorcerer level', 'Full Moon', 'New Moon', 'Crescent Moon'],
    rows: [[1,'Shield','Ray of Sickness','Color Spray'],[3,'Lesser Restoration','Blindness/Deafness','Alter Self'],
      [5,'Dispel Magic','Vampiric Touch','Phantom Steed'],[7,'Death Ward','Confusion','Hallucinatory Terrain'],
      [9,'Rary’s Telepathic Bond','Hold Monster','Mislead']],
    note: 'You learn the spells from all three columns as you reach the listed levels. These do not count against your spells known.'
  };
  if (name === 'The Genie') return {
    caption: 'Genie Expanded Spells',
    heads: ['Spell level','All patrons','Dao','Djinni','Efreeti','Marid'],
    rows: [[1,'Detect Evil and Good','Sanctuary','Thunderwave','Burning Hands','Fog Cloud'],
      [2,'Phantasmal Force','Spike Growth','Gust of Wind','Scorching Ray','Blur'],
      [3,'Create Food and Water','Meld into Stone','Wind Wall','Fireball','Sleet Storm'],
      [4,'Phantasmal Killer','Stone Shape','Greater Invisibility','Fire Shield','Control Water'],
      [5,'Creation','Wall of Stone','Seeming','Flame Strike','Cone of Cold'],[9,'Wish','—','—','—','—']],
    note: 'Use the shared list and your patron’s column. These are added to your warlock spell options and are not automatically learned.'
  };
  const extra = subclassExtraSpells[name];
  const spells = [...(subclassSpellLists.get(name) ?? [])].map(formatSpellName);
  let levels;
  let groups;
  let note;
  if (extra) {
    levels = [3,5,9,13,17];
    groups = extra.split('|');
    note = 'Always prepared. These spells do not count against your artificer preparation limit.';
  } else if ((classKey === 'cleric' || classKey === 'paladin' || classKey === 'warlock') && spells.length === 10) {
    levels = classKey === 'cleric' ? [1,3,5,7,9] : classKey === 'paladin' ? [3,5,9,13,17] : [1,2,3,4,5];
    groups = levels.map((_, index) => spells.slice(index * 2, index * 2 + 2).join(', '));
    note = classKey === 'warlock' ? 'These are added to your warlock spell options and are not automatically learned.' :
      'Always prepared. These spells do not count against your preparation limit.';
  } else if (classKey === 'ranger' && spells.length >= 5) {
    levels = [3,5,9,13,17];
    groups = spells.slice(-5).map((spell, index) => index === 0 && spells.length === 6 ? spells[0] + ', ' + spell : spell);
    note = 'You learn these spells without using your normal ranger spells-known allowance.';
  } else if (['Circle of Wildfire', 'Circle of Spores', 'Aberrant Mind', 'Clockwork Soul'].includes(name)) {
    levels = classKey === 'druid' ? [2,3,5,7,9] : [1,3,5,7,9];
    const initial = spells.length - 8;
    groups = levels.map((_, index) => index ? spells.slice(initial + (index - 1) * 2, initial + index * 2).join(', ') :
      spells.slice(0, initial).join(', '));
    note = classKey === 'druid' ? 'The cantrip, if listed, is learned. The leveled spells are always prepared.' :
      'You learn these spells in addition to your normal sorcerer spells. Eligible replacement spells must follow the subclass’s school and class-list restrictions.';
  }
  if (!levels) return;
  return {
    caption: name + ' Spells',
    heads: [classKey === 'warlock' ? 'Spell level' : 'Class level', 'Spells'],
    rows: levels.map((level, index) => [level, groups[index]]), note
  };
}

// Read damage from the description without changing the saved spell or its manual override.
function spellDamageAtLevel(spell, castLevel, characterLevel, abilityModifier = 0) {
  const baseLevel = Number(spell.level);
  const text = String(spell.notes ?? '').replace(/\b(\d+)dl0\b/gi, '$1d10');
  const rank = Math.max(0, Number(castLevel) - baseLevel);
  const name = (spell.name ?? '').trim().toLowerCase();
  const types = 'acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder';
  const dice = '(\\d+)\\s*d\\s*(\\d+)';
  const modifier = '(?:\\s*([+-])\\s*(\\d+|your spellcasting ability modifier))?';
  const typed = new RegExp(dice + modifier + '\\s+(?:extra\\s+)?(' + types + ')\\s+damage', 'gi');
  const reversed = new RegExp('(' + types + ')\\s+damage\\s+equal\\s+to\\s+' + dice + modifier, 'gi');
  const baseText = text.split(/\bat higher levels\b|\b(?:when|if) you (?:cast this spell using|use) a spell slot|\b(?:this spell['’]s|the spell['’]s) damage increases/i)[0];
  const options = [];
  for (const sentence of baseText.split(/(?<=[.!?])\s+|\n+/)) {
    const terms = [];
    for (const [, amount, sides, sign, bonus, type] of sentence.matchAll(typed)) {
      terms.push({amount: Number(amount), sides: Number(sides), sign, bonus, type: type.toLowerCase()});
    }
    for (const [, type, amount, sides, sign, bonus] of sentence.matchAll(reversed)) {
      terms.push({amount: Number(amount), sides: Number(sides), sign, bonus, type: type.toLowerCase()});
    }
    if (name === 'acid arrow' && terms.length > 1) {
      options.push(...terms.map(term => [term]));
    } else if (terms.length) options.push(terms);
  }

  const steps = [
    ...text.matchAll(new RegExp('(?:(?:(' + types + ')\\s+)?damage(?:\\s*\\([^)]*\\))?)\\s+increases?\\s+by\\s+' +
      dice + '\\s+for\\s+(?:each|every)\\s+(?:(two|three|2|3)\\s+)?slot levels? above\\s+(?:the\\s+)?(\\d+)', 'gi'))
  ];
  for (const [, increase, die, damageType, from] of text.matchAll(new RegExp(
    'deals? an additional ' + dice + ' (' + types + ') damage for each (?:spell )?slot level above (\\d+)', 'gi'))) {
    steps.push([null, damageType, increase, die, undefined, from]);
  }
  const tier = [5, 11, 17].filter(level => Number(characterLevel) >= level).length;
  const cantripStep = baseLevel === 0 && text.match(/damage increases by\s+(\d+)\s*d\s*(\d+)\s+when you reach 5th level/i);
  const count = name === 'magic missile' || name === 'scorching ray' ? 3 + rank :
    name === 'eldritch blast' ? 1 + tier : 1;
  const unit = {'magic missile': 'dart', 'scorching ray': 'ray', 'eldritch blast': 'beam'}[name];

  function format(terms, extraType, effectIndex) {
    return terms.map(({amount, sides, sign, bonus, type}) => {
      let total = amount;
      const step = steps.find(([, damageType, , die]) => Number(die) === sides &&
        (!damageType || damageType.toLowerCase() === type));
      if (name === 'searing smite' && effectIndex === 0) total += rank;
      if (step && name !== 'searing smite' && name !== 'flame strike' && name !== 'wall of ice' && name !== 'wall of thorns') {
        const [, , increase, , interval, from] = step;
        const spacing = interval === 'two' ? 2 : interval === 'three' ? 3 : Number(interval || 1);
        total += Number(increase) * Math.floor(Math.max(0, Number(castLevel) - Number(from)) / spacing);
      }
      if (cantripStep && Number(cantripStep[2]) === sides) total += Number(cantripStep[1]) * tier;
      if (name === 'flame strike' && extraType === type) total += rank;
      if (name === 'wall of ice' && type === 'cold') total += rank * (amount === 10 ? 2 : 1);
      if (name === 'wall of thorns') total += rank;
      const adjustment = bonus === 'your spellcasting ability modifier' ? abilityModifier : Number(bonus || 0);
      const flat = (sign === '-' ? -1 : 1) * adjustment;
      return total + 'd' + sides + ' ' + type + (flat ? (flat < 0 ? ' - ' : ' + ') + Math.abs(flat) : '');
    }).join(' + ');
  }

  if (spell.damage?.trim()) {
    return [{formula: spell.damage.trim(), damageType: spell.damageType, count, unit}];
  }

  const results = options.flatMap((terms, index) => {
    if (name === 'flame strike' && rank > 0) {
      return ['fire', 'radiant'].map(type => ({formula: format(terms, type), detail: 'extra ' + type, count, unit}));
    }
    const detail = name === 'acid arrow' ? ['initial hit', 'end of target’s next turn'][index] :
      name === 'searing smite' ? ['initial melee weapon hit', 'start of target’s turn · failed Constitution save'][index] :
      options.length > 1 ? 'effect ' + (index + 1) : '';
    return [{formula: format(terms, undefined, index), detail, count, unit}];
  });
  return results.filter((option, index) => results.findIndex(other => other.formula === option.formula &&
    (name !== 'searing smite' || other.detail === option.detail)) === index);
}

// Preserve conditions and durations from the spell while omitting damage already shown by the roll.
function spellAttackEffects(spell, detail = '') {
  const text = String(spell.notes ?? '').replace(/[*_`]/g, '').trim();
  const namedEffects = text.match(/^\s*(?:additional effects?|on-hit effects?)\s*[:·]\s*(.+)$/gim) ?? [];
  const effects = namedEffects.map(line => line.replace(/^\s*[^:·]+[:·]\s*/, '').trim());
  const rules = text.split(/\bat higher levels\b|\bwhen you cast this spell using a spell slot\b/i)[0];
  const effect = /\b(?:advantage|disadvantage|ignit\w*|catch(?:es)? fire|(?:walking )?speed (?:is |becomes |increases |decreases )|(?:can(?:not|'t)|unable to) (?:regain|take|move|speak|benefit)|(?:regain|restore|gains?)\b[^.!?]{0,36}\bhit points|(?:push|pull|knock|drag)\w*|saving throws?|(?:is|becomes|become|falls?|left)\s+(?:(?:also|immediately)\s+)?(?:blinded|burning|charmed|deafened|frightened|grappled|incapacitated|invisible|paralyzed|petrified|poisoned|prone|restrained|stunned|unconscious)|(?:can|may)\s+(?:teleport|move|repeat the attack))\b/i;
  let hitSeen = false;
  for (const sentence of rules.split(/(?<=[.!?])\s+|\n+/)) {
    const hit = /\b(?:on (?:a|the) hit|(?:if|when)\b[^.!?]*\bhit\b|(?:creature|target|object) hit by this spell)\b/i.test(sentence);
    if (hit) hitSeen = true;
    if ((!hit && !hitSeen) || /^\s*(?:additional effects?|on-hit effects?)\s*[:·]/i.test(sentence) ||
        /\b(?:on a miss|damage increases|make an? (?:ranged |melee )?spell attack)\b/i.test(sentence)) continue;
    if (!effect.test(sentence)) continue;
    const extra = sentence.replace(/^\s*On (?:a|the) hit,?\s+[^.!?]*?\bdamage,?\s+and\s+/i, '');
    effects.push(/^must\b/i.test(extra) ? 'The target ' + extra : extra.charAt(0).toUpperCase() + extra.slice(1));
  }
  if (!detail.includes('end of target') && /\b(?:melf['’]s )?acid arrow\b/i.test(spell.name ?? '') &&
      /\bdamage at the end of its next turn\b/i.test(rules)) {
    effects.push('On a hit, the target also takes delayed acid damage at the end of its next turn.');
  }
  return [...new Set(effects)].join(' ');
}

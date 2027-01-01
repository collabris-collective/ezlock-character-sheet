const allFeatureSkills = 'Acrobatics|Animal Handling|Arcana|Athletics|Deception|History|Insight|Intimidation|Investigation|Medicine|Nature|Perception|Performance|Persuasion|Religion|Sleight of Hand|Stealth|Survival'.split('|');
const classSkillChoices = {
  artificer: [2, 'Arcana|History|Investigation|Medicine|Nature|Perception|Sleight of Hand'],
  barbarian: [2, 'Animal Handling|Athletics|Intimidation|Nature|Perception|Survival'],
  bard: [3],
  cleric: [2, 'History|Insight|Medicine|Persuasion|Religion'],
  druid: [2, 'Arcana|Animal Handling|Insight|Medicine|Nature|Perception|Religion|Survival'],
  fighter: [2, 'Acrobatics|Animal Handling|Athletics|History|Insight|Intimidation|Perception|Survival'],
  monk: [2, 'Acrobatics|Athletics|History|Insight|Religion|Stealth'],
  paladin: [2, 'Athletics|Insight|Intimidation|Medicine|Persuasion|Religion'],
  ranger: [3, 'Animal Handling|Athletics|Insight|Investigation|Nature|Perception|Stealth|Survival'],
  rogue: [4, 'Acrobatics|Athletics|Deception|Insight|Intimidation|Investigation|Perception|Performance|Persuasion|Sleight of Hand|Stealth'],
  sorcerer: [2, 'Arcana|Deception|Insight|Intimidation|Persuasion|Religion'],
  warlock: [2, 'Arcana|Deception|History|Intimidation|Investigation|Nature|Religion'],
  wizard: [2, 'Arcana|History|Insight|Investigation|Medicine|Religion']
};
const backgroundSkills = {
  acolyte: 'Insight|Religion', 'astral drifter': 'Insight|Religion', archaeologist: 'History|Survival', charlatan: 'Deception|Sleight of Hand',
  criminal: 'Deception|Stealth', spy: 'Deception|Stealth', entertainer: 'Acrobatics|Performance',
  'folk hero': 'Animal Handling|Survival', 'guild artisan': 'Insight|Persuasion',
  hermit: 'Medicine|Religion', noble: 'History|Persuasion', outlander: 'Athletics|Survival',
  sage: 'Arcana|History', sailor: 'Athletics|Perception', pirate: 'Athletics|Perception',
  soldier: 'Athletics|Intimidation', urchin: 'Sleight of Hand|Stealth'
};
const ancestryFixedSkills = {
  'elf (high)': 'Perception', 'elf (wood)': 'Perception', 'elf (drow)': 'Perception',
  'half-orc': 'Intimidation', bugbear: 'Stealth', eladrin: 'Perception', harengon: 'Perception', grung: 'Perception',
  owlin: 'Stealth', satyr: 'Performance|Persuasion', 'sea elf': 'Perception',
  'shadar-kai': 'Perception', tabaxi: 'Perception|Stealth'
};
const ancestrySkillChoices = {
  'half-elf': [2], changeling: [2, 'Deception|Insight|Intimidation|Performance|Persuasion'],
  centaur: [1, 'Animal Handling|Medicine|Nature|Survival'], kenku: [2],
  leonin: [1, 'Athletics|Intimidation|Perception|Survival'],
  lizardfolk: [2, 'Animal Handling|Nature|Perception|Stealth|Survival'],
  minotaur: [1, 'Intimidation|Persuasion'], shifter: [1, 'Acrobatics|Athletics|Intimidation|Survival'],
  vedalken: [1, 'Arcana|History|Investigation|Medicine|Performance|Sleight of Hand'],
  warforged: [1], 'custom lineage': [1]
};

function featureSkillSources() {
  const sources = [];
  const add = (id, tone, fixed, choice) => sources.push({
    id, tone, fixed: fixed?.split('|') ?? [], count: choice?.[0] ?? 0,
    options: choice?.[1]?.split('|') ?? allFeatureSkills
  });
  const ancestry = (sheet.fields.ancestry ?? '').trim().toLowerCase();
  const background = (sheet.fields.background ?? '').trim().toLowerCase();
  if (ancestry) add('ancestry:' + ancestry, 0, ancestryFixedSkills[ancestry], ancestrySkillChoices[ancestry]);
  if (background) add('background:' + background, 1, backgroundSkills[background],
    Object.hasOwn(backgroundSkills, background) ? undefined : [2]);
  for (const [index, row] of characterClasses(sheet.fields).entries()) {
    const name = row.name.trim().toLowerCase();
    const rule = classSkillChoices[name];
    if (!rule) continue;
    if (!index) add('class:first:' + name, index + 2, undefined, rule);
    else if (['bard', 'ranger', 'rogue'].includes(name)) add('class:added:' + name, index + 2, undefined, [1, rule[1]]);
  }
  return sources;
}

function selectedFeatureSkills(source) {
  const saved = sheet.featureSkillChoices?.[source.id];
  return [...new Set(Array.isArray(saved) ? saved.filter(skill => source.options.includes(skill)) : [])].slice(0, source.count);
}

function grantingSkillFeature(name) {
  return featureSkillSources().find(source => source.fixed.includes(name) || selectedFeatureSkills(source).includes(name));
}

function hasSkillProficiency(name) {
  return sheet.skillProficiencies?.[name] === true || Boolean(grantingSkillFeature(name));
}

function labelSkillOptions(select) {
  select.dataset.skillOptions = '';
  for (const option of select.options) {
    const skill = option.value;
    if (!allFeatureSkills.includes(skill)) continue;
    option.textContent = skill + (hasSkillProficiency(skill) ? ' · Already proficient' : '');
  }
}

function featureTitleColor(tone) {
  const hue = tone % 2 ? 'var(--feature-secondary-hue)' : 'var(--feature-primary-hue)';
  const offset = tone ? (tone % 5 - 2) * 12 : 0;
  const lightness = [85, 76, 73, 88, 80][tone % 5];
  return 'hsl(calc(' + hue + ' + ' + offset + ') 58% ' + lightness + '%)';
}

function mountFeatureSkills(container, heading, title, id, bonusLabels = []) {
  const source = featureSkillSources().find(item => item.id === id);
  const panel = document.createElement('div');
  panel.className = 'feature-skill-choices';
  container.querySelector(':scope > .feature-skill-choices')?.remove();
  heading.textContent = title;
  const selected = source ? selectedFeatureSkills(source) : [];
  function updateHeading() {
    const choices = source ? [...source.fixed, ...selected.filter(Boolean), ...bonusLabels] : bonusLabels;
    heading.textContent = title + (choices.length ? ' (' + choices.join(', ') + ')' : '');
  }
  updateHeading();
  if (!source || !source.count && !source.fixed.length) return;
  const designation = document.createElement('p');
  panel.append(designation);
  const controls = document.createElement('div');
  const prompt = document.createElement('p');
  prompt.textContent = 'Choose ' + source.count + ' skill ' +
    (source.count === 1 ? 'proficiency' : 'proficiencies');
  if (source.count) {
    controls.append(prompt);
    panel.append(controls);
  }

  function updateDisplay() {
    const proficiencies = [...source.fixed, ...selected.filter(Boolean)];
    designation.hidden = !proficiencies.length;
    designation.textContent = 'Skill proficiencies · ' + proficiencies.join(', ');
    controls.classList.toggle('feature-edit-controls',
      source.count > 0 && selected.filter(Boolean).length === source.count);
    updateHeading();
  }
  const picks = [];
  function updateOptions() {
    for (const [index, select] of picks.entries()) {
      for (const option of select.options) {
        option.disabled = Boolean(option.value && selected.some((value, other) => other !== index && value === option.value));
      }
      select.value = selected[index] ?? '';
    }
  }
  for (let index = 0; index < source.count; index++) {
    const label = document.createElement('label');
    label.textContent = 'Skill proficiency ' + (index + 1);
    const select = document.createElement('select');
    select.add(new Option('Choose a skill', ''));
    for (const option of source.options) select.add(new Option(option, option));
    labelSkillOptions(select);
    select.addEventListener('change', () => {
      const previous = sheet.featureSkillChoices;
      const old = [...selected];
      selected[index] = select.value;
      sheet.featureSkillChoices = {...previous, [id]: selected.filter(Boolean)};
      if (!save({requireCurrent: true})) {
        sheet.featureSkillChoices = previous;
        selected.splice(0, selected.length, ...old);
      }
      updateOptions();
      updateDisplay();
      document.dispatchEvent(new Event('feature-skills-change'));
    });
    label.append(select);
    picks.push(select);
    controls.append(label);
  }
  updateOptions();
  updateDisplay();
  container.append(panel);
}

const expertiseMilestones = {rogue: [1, 6], bard: [3, 10]};

function earnedExpertiseChoices(exclude) {
  const choices = new Set();
  for (const row of characterClasses(sheet.fields)) {
    const key = row.name.trim().toLowerCase();
    for (const rank of expertiseMilestones[key] ?? []) {
      const id = key + ':' + rank;
      if (rank > row.level || id === exclude) continue;
      for (const choice of sheet.fields.expertiseChoices?.[id] ?? []) choices.add(choice);
    }
  }
  return choices;
}

function mountExpertiseChoices(container, heading, key, rank) {
  if (!(expertiseMilestones[key] ?? []).includes(rank)) return;
  const id = key + ':' + rank;
  const title = heading.textContent;
  const panel = document.createElement('div');
  panel.className = 'feature-skill-choices';
  const readout = document.createElement('p');
  const controls = document.createElement('div');
  const prompt = document.createElement('p');
  prompt.textContent = 'Choose two proficiencies for Expertise.';
  controls.append(prompt);
  const picks = [1, 2].map(index => {
    const label = document.createElement('label');
    label.textContent = 'Expertise ' + index;
    const select = document.createElement('select');
    label.append(select);
    controls.append(label);
    return select;
  });
  let selected = [];
  function refresh() {
    const otherChoices = earnedExpertiseChoices(id);
    const options = allFeatureSkills.filter(hasSkillProficiency);
    if (key === 'rogue') options.push('Thieves’ tools');
    const available = options.filter(skill => !otherChoices.has(skill));
    selected = [...new Set((sheet.fields.expertiseChoices?.[id] ?? []).filter(skill => available.includes(skill)))].slice(0, 2);
    for (const [index, select] of picks.entries()) {
      select.replaceChildren(new Option('Choose a proficiency', ''),
        ...available.filter(skill => selected[index === 0 ? 1 : 0] !== skill).map(skill => new Option(skill, skill)));
      labelSkillOptions(select);
      select.value = selected[index] ?? '';
    }
    readout.hidden = !selected.length;
    readout.textContent = 'Expertise · ' + selected.join(', ');
    heading.textContent = title + (selected.length ? ' (' + selected.join(', ') + ')' : '');
    controls.classList.toggle('feature-edit-controls', selected.length === 2);
  }
  for (const [index, select] of picks.entries()) {
    select.addEventListener('change', () => {
      const choices = [...selected];
      choices[index] = select.value;
      const previous = sheet.fields;
      sheet.fields = {...previous, expertiseChoices: {...previous.expertiseChoices, [id]: choices.filter(Boolean)}};
      if (!save({requireCurrent: true})) sheet.fields = previous;
      document.dispatchEvent(new Event('feature-skills-change'));
    });
  }
  panel.setAttribute('data-expertise-choices', '');
  panel.addEventListener('refresh-expertise', refresh);
  panel.append(readout, controls);
  container.append(panel);
  refresh();
}

document.addEventListener('feature-skills-change', () => {
  for (const panel of document.querySelectorAll('[data-expertise-choices]')) {
    panel.dispatchEvent(new Event('refresh-expertise'));
  }
  for (const select of document.querySelectorAll('select[data-skill-options]')) labelSkillOptions(select);
});

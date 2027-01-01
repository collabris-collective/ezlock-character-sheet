const titleCaseReference = text => text.replace(/\b\w+/g, word => word[0].toUpperCase() + word.slice(1));
const referenceSpellLevels = Object.fromEntries(Array.from({length: 10}, (_, level) =>
  [String(level), level ? 'Level ' + level : 'Cantrip']));
const referenceSpellCatalog = featSpellCatalog.map(spell => {
  const classes = [...spell.classes];
  if (artificerFeatSpells.has(spell.name) && !classes.includes('artificer')) classes.push('artificer');
  return {
    name: spell.name, level: spell.level, source: spell.source, groups: classes.map(titleCaseReference),
    subtitle: referenceSpellLevels[spell.level] + ' · ' + spell.school,
    text: [
      [spell.castingTime, spell.range, spell.components, spell.duration].filter(Boolean).join(' · '),
      spell.material && 'Materials: ' + spell.material,
      spell.source && 'Source: ' + spell.source +
        (spell.source === "Xanathar's Guide to Everything" ? ', chapter 3' : ''),
      classes.length && 'Classes: ' + classes.map(name => titleCaseReference(name) + (spell.optionalClasses?.includes(name) ? ' (Optional)' : '')).sort().join(', '),
      spell.notes
    ].filter(Boolean).join('\n\n')
  };
});

const spellNameKey = name => name.toLowerCase().replaceAll('’', "'");
const spellReferenceEntries = new Map(referenceSpellCatalog.map(entry => [spellNameKey(entry.name), entry]));
const spellReferenceAliases = {
  "leomund's secret chest": 'secret chest',
  "nystul's magic aura": "arcanist's magic aura",
  "melf's acid arrow": 'acid arrow',
  "otiluke's resilient sphere": 'resilient sphere',
  "tenser's floating disk": 'floating disk'
};

function spellReferenceEntry(name) {
  const key = spellNameKey(name);
  return spellReferenceEntries.get(key) ?? spellReferenceEntries.get(spellReferenceAliases[key]);
}

function openSpellPopover(entry, trigger) {
  const dialog = document.createElement('dialog');
  dialog.className = 'panel feat-feature-dialog';
  const heading = document.createElement('h2');
  heading.id = 'spell-reference-heading';
  heading.textContent = trigger.textContent;
  dialog.setAttribute('aria-labelledby', heading.id);

  const metadata = document.createElement('p');
  metadata.textContent = entry.subtitle;
  const description = document.createElement('p');
  description.className = 'profile-entry-text';
  description.textContent = entry.text;

  const form = document.createElement('form');
  form.method = 'dialog';
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.autofocus = true;
  form.append(close);
  dialog.append(heading, metadata, description, form);
  dialog.addEventListener('close', () => {
    dialog.remove();
    trigger.focus();
  }, {once: true});
  document.body.append(dialog);
  dialog.showModal();
}

function makeSpellReferenceButton(label, entry) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'feat-feature-link';
  button.textContent = label;
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => openSpellPopover(entry, button));
  return button;
}

function appendSpellList(container, text) {
  const segments = text.split(/(,\s*|;\s*|\s+\+\s+)/);
  for (const segment of segments) {
    const name = segment.trim();
    const entry = spellReferenceEntry(name);
    container.append(entry ? makeSpellReferenceButton(name, entry) : segment);
  }
}

const spellNamesInProse = new RegExp(
  '\\b(?:' + [...spellReferenceEntries.values()]
    .map(entry => entry.name)
    .filter(name => name.includes(' '))
    .sort((left, right) => right.length - left.length)
    .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]"))
    .join('|') + ')\\b',
  'g'
);

function linkSpellNamesInProse(text) {
  const content = text.textContent;
  const matches = [...content.matchAll(spellNamesInProse)];
  if (!matches.length) return;
  const replacement = document.createDocumentFragment();
  let end = 0;
  for (const match of matches) {
    replacement.append(content.slice(end, match.index));
    replacement.append(makeSpellReferenceButton(match[0], spellReferenceEntry(match[0])));
    end = match.index + match[0].length;
  }
  replacement.append(content.slice(end));
  text.replaceWith(replacement);
}

function addSpellPopovers(card) {
  for (const link of card.querySelectorAll('a[href]')) {
    const url = new URL(link.href);
    const name = url.searchParams.get('entry');
    if (url.origin !== location.origin || url.searchParams.get('category') !== 'Spells' || !name) continue;
    const entry = spellReferenceEntry(name);
    if (entry) link.replaceWith(makeSpellReferenceButton(link.textContent, entry));
  }

  for (const table of card.querySelectorAll('table')) {
    const headings = [...(table.tHead?.rows[0]?.cells ?? [])];
    const spellColumns = headings.flatMap((cell, index) => /^(?:(?:Always-prepared )?Spells|Cantrips known)$/i.test(cell.textContent.trim()) ? [index] : []);
    for (const body of table.tBodies) {
      for (const row of body.rows) {
        for (const column of spellColumns) {
          const cell = row.cells[column];
          if (!cell || cell.children.length) continue;
          const text = cell.textContent;
          cell.replaceChildren();
          appendSpellList(cell, text);
        }
      }
    }
  }

  for (const paragraph of card.querySelectorAll('p')) {
    for (const text of [...paragraph.childNodes]) {
      if (text.nodeType !== Node.TEXT_NODE) continue;
      const list = text.textContent.match(/^(.*?)(Subclass spell list: |^\s*·\s*)([^\n]+?)(\.?)(\n[\s\S]*)?$/);
      if (!list || (list[2].trim() === '·' && !/^(Revealed|Unsealed) Arcana/.test(paragraph.firstElementChild?.textContent ?? ''))) {
        linkSpellNamesInProse(text);
        continue;
      }
      const replacement = document.createDocumentFragment();
      replacement.append(list[1], list[2]);
      appendSpellList(replacement, list[3]);
      replacement.append(list[4], list[5] ?? '');
      text.replaceWith(replacement);
    }
  }
}

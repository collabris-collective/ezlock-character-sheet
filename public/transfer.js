const transferFormat = 'wayfarer-folio-character';
const transferStatus = byId('transfer-status');

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateCharacterFile(file) {
  if (!isRecord(file) || file.format !== transferFormat || file.version !== 1) return false;
  const character = file.character;
  if (!isRecord(character) || !isRecord(character.fields) || !Array.isArray(character.references)) return false;
  const {fields} = character;
  for (const [key, value] of Object.entries(fields)) {
    if (key === 'classes') {
      if (!Array.isArray(value) || !value.length ||
          value.some(row => !isRecord(row) || typeof row.name !== 'string' || !row.name.trim() ||
            !Number.isInteger(row.level) || row.level < 1) ||
          value.reduce((total, row) => total + row.level, 0) > 20) return false;
    } else if (key === 'hitDiceSpent' || key === 'createdSpellSlots') {
      if (!isRecord(value) || Object.values(value).some(count => !Number.isSafeInteger(count) || count < 0)) return false;
    } else if (['knownInfusions', 'activeInfusions', 'metamagicSelections'].includes(key)) {
      if (!Array.isArray(value) || value.some(item => item !== null && typeof item !== 'string')) return false;
    } else if (key === 'activeSpells') {
      if (!Array.isArray(value) || value.some(item => !isRecord(item) ||
          typeof item.name !== 'string' || typeof item.duration !== 'string')) return false;
    } else if (key === 'activeWildShape') {
      if (value !== null && (!isRecord(value) || typeof value.name !== 'string' ||
          (value.stats != null && !Array.isArray(value.stats)))) return false;
    } else if (['classFeatureNotes', 'spellGrantChoices'].includes(key)) {
      if (!isRecord(value) || Object.values(value).some(note => typeof note !== 'string')) return false;
    } else if (key === 'classFeatureEntries') {
      if (!isRecord(value) || Object.values(value).some(entries => !Array.isArray(entries) ||
          entries.some(entry => !isRecord(entry) || typeof entry.title !== 'string' ||
            typeof entry.body !== 'string'))) return false;
    } else if (value !== null && !['string', 'number', 'boolean'].includes(typeof value)) {
      return false;
    }
  }
  for (const key of ['name', 'class', 'background', 'ancestry', 'backgroundDetails', 'ancestryDetails', 'castingAbility']) {
    if (fields[key] != null && typeof fields[key] !== 'string') return false;
  }

  const sections = Object.keys(character).filter(key => key.endsWith('References') || key.endsWith('Features'));
  for (const key of ['references', 'spellbook', 'features', 'restResources', ...sections]) {
    const entries = character[key];
    if (entries === undefined) continue;
    if (!Array.isArray(entries)) return false;
    for (const entry of entries) {
      if (!isRecord(entry)) return false;
      if (key === 'references' && (typeof entry.title !== 'string' || typeof entry.body !== 'string')) return false;
      for (const field of ['title', 'body', 'name', 'notes', 'url', 'castingTime', 'range', 'components', 'duration', 'material', 'catalogItem', 'bonus', 'damage']) {
        if (entry[field] != null && typeof entry[field] !== 'string') return false;
      }
      if (entry.url) webUrl(entry.url);
      if (entry.weaponAttack != null && (!isRecord(entry.weaponAttack) ||
          ['bonus', 'damage'].some(key => entry.weaponAttack[key] != null && typeof entry.weaponAttack[key] !== 'string'))) return false;
    }
  }

  if (character.images !== undefined) {
    if (!Array.isArray(character.images)) return false;
    for (const image of character.images) {
      if (!isRecord(image) || typeof image.caption !== 'string' || typeof image.src !== 'string') return false;
      if (!/^data:image\/(?:png|jpeg|webp);base64,[a-z\d+/]+=*$/i.test(image.src)) webUrl(image.src);
    }
  }
  for (const key of ['token', 'skillProficiencies', 'saveProficiencies']) {
    if (character[key] != null && !isRecord(character[key])) return false;
  }
  return true;
}

byId('export-character').addEventListener('click', () => {
  try {
    const character = JSON.parse(localStorage.getItem(storageKey)) ?? sheet;
    const exportedAt = new Date().toISOString();
    const backup = {format: transferFormat, version: 1, exportedAt, character};
    const file = new Blob([JSON.stringify(backup)], {type: 'application/json'});
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    const name = (character.fields.name ?? '').trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '');
    link.href = url;
    link.download = (name.slice(0, 80) || 'character') + '-' + exportedAt.replace(/:/g, '-') + '.folio.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    transferStatus.textContent = 'Character export prepared.';
  } catch {
    transferStatus.textContent = 'Could not export the character.';
  }
});

byId('import-character').addEventListener('submit', async event => {
  event.preventDefault();
  const input = byId('character-file');
  const file = input.files[0];
  if (!file) return;
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  try {
    let source;
    try {
      source = await file.text();
    } catch {
      transferStatus.textContent = 'Could not read this file. Try downloading the character export again.';
      return;
    }
    let backup;
    try {
      backup = JSON.parse(source);
      if (!validateCharacterFile(backup)) throw new Error('Invalid character file');
    } catch {
      transferStatus.textContent = 'This file is not a valid Folio character export. Choose a .folio.json file from Export current character.';
      return;
    }
    try {
      const record = {
        id: crypto.randomUUID(),
        name: backup.character.fields.name?.trim() || 'Unnamed character',
        snapshot: JSON.stringify(backup.character),
        updatedAt: Date.now()
      };
      await characterStore('readwrite', store => store.add(record));
      await refreshCharacterList(record.id);
      updateCharacterActions();
      const exportedAt = typeof backup.exportedAt === 'string' ? Date.parse(backup.exportedAt) : NaN;
      const dateLabel = Number.isFinite(exportedAt) ? ' (exported ' + new Date(exportedAt).toLocaleString() + ')' : '';
      transferStatus.textContent = record.name + dateLabel + ' imported. Select Open to use this character.';
    } catch (error) {
      transferStatus.textContent = error.message || 'Could not import the character.';
    }
  } finally {
    button.disabled = false;
    input.value = '';
  }
});

function alignmentEditor() {
  const grid = document.createElement('div');
  grid.className = 'alignment-grid';
  grid.setAttribute('role', 'radiogroup');
  const options = [
    ['LG', 'Lawful Good'], ['NG', 'Neutral Good'], ['CG', 'Chaotic Good'],
    ['LN', 'Lawful Neutral'], ['N', 'True Neutral'], ['CN', 'Chaotic Neutral'],
    ['LE', 'Lawful Evil'], ['NE', 'Neutral Evil'], ['CE', 'Chaotic Evil']
  ].map(([abbreviation, name]) => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'profile-alignment';
    radio.value = name;
    const caption = document.createElement('span');
    caption.textContent = name;
    label.append(radio, caption);
    grid.append(label);
    return {radio, abbreviation};
  });

  let savedValue = '';
  Object.defineProperty(grid, 'value', {
    get() {
      return options.find(({radio}) => radio.checked)?.radio.value ?? savedValue;
    },
    set(value) {
      savedValue = value;
      const key = value.trim().toLowerCase();
      for (const {radio, abbreviation} of options) {
        radio.checked = [radio.value.toLowerCase(), abbreviation.toLowerCase()].includes(key) ||
          (radio.value === 'True Neutral' && ['neutral', 'tn'].includes(key));
      }
    }
  });
  return grid;
}

const pronounOptions = ['She/her', 'He/him', 'They/them', 'She/they', 'He/they', 'Any pronouns', 'Use name only'];

const personalityFields = [];
for (const [title, key] of [
  ['Alignment', 'alignment'], ['Pronouns', 'pronouns'], ['Motivation', 'motivation'],
  ['Bonds', 'bonds'], ['Personality Traits', 'traits'], ['Ideals', 'ideals'],
  ['Flaws', 'flaws'], ['Backstory', 'backstory']
]) {
  const section = document.createElement('section');
  section.id = 'profile-' + key;
  section.className = 'profile-topic';
  const heading = document.createElement('h3');
  heading.textContent = title;
  section.append(heading);
  const text = document.createElement('p');
  text.className = 'profile-entry-text';
  text.textContent = sheet.fields[key] ?? '';
  text.hidden = !text.textContent;
  let editor;
  if (key === 'alignment') {
    editor = alignmentEditor();
  } else if (key === 'pronouns') {
    editor = document.createElement('select');
  } else {
    editor = document.createElement('textarea');
    editor.rows = key === 'backstory' ? 5 : 2;
  }
  editor.setAttribute('aria-label', title);
  editor.hidden = true;
  section.append(text, editor);
  byId('personality').append(section);
  personalityFields.push({key, text, editor});
}

const editPersonality = byId('edit-personality');
editPersonality.addEventListener('click', () => {
  const opening = editPersonality.getAttribute('aria-expanded') === 'false';
  if (!opening) {
    const previous = {...sheet.fields};
    for (const {key, editor} of personalityFields) {
      if (editor.value !== (sheet.fields[key] ?? '')) sheet.fields[key] = editor.value;
    }
    if (!save()) {
      sheet.fields = previous;
      return;
    }
  }

  for (const {key, text, editor} of personalityFields) {
    const value = sheet.fields[key] ?? '';
    if (key === 'pronouns') {
      const options = value && !pronounOptions.includes(value) ? [...pronounOptions, value] : pronounOptions;
      editor.replaceChildren(new Option('Unspecified', ''), ...options.map(option => new Option(option, option)));
    }
    editor.value = value;
    editor.hidden = !opening;
    text.textContent = value;
    text.hidden = opening || !value;
  }
  editPersonality.setAttribute('aria-expanded', String(opening));
  editPersonality.textContent = opening ? 'Done' : '⚙︎';
  editPersonality.title = opening ? 'Save personality and backstory' : 'Edit personality and backstory';
  editPersonality.setAttribute('aria-label', editPersonality.title);
  if (opening) {
    const grid = personalityFields[0].editor;
    (grid.querySelector('input:checked') ?? grid.querySelector('input'))?.focus();
  }
});

const imageStatus = byId('image-status');
const gallerySelect = byId('gallery-image');
function galleryImageName(entry, index) {
  return entry.caption.trim() || 'Character image ' + (index + 1);
}

function renderImages() {
  const selected = gallerySelect.value;
  byId('gallery-empty').hidden = sheet.images.length !== 0;
  byId('gallery-picker').hidden = sheet.images.length === 0;
  gallerySelect.replaceChildren(new Option('No preview', ''), ...sheet.images.map((entry, index) =>
    new Option(galleryImageName(entry, index), entry.id)
  ));
  gallerySelect.value = sheet.images.some(entry => entry.id === selected) ? selected : '';
  renderGalleryPreview();
}

function renderGalleryPreview() {
  const gallery = byId('gallery');
  gallery.replaceChildren();
  const index = sheet.images.findIndex(entry => entry.id === gallerySelect.value);
  if (index === -1) return;
  const entry = sheet.images[index];
  const card = document.createElement('article');
  card.className = 'reference';
  const image = document.createElement('img');
  image.alt = galleryImageName(entry, index);
  image.referrerPolicy = 'no-referrer';
  const error = document.createElement('p');
  error.hidden = true;
  error.textContent = 'Image unavailable. Check the source or upload a local copy.';
  image.addEventListener('error', () => {
    image.hidden = true;
    error.hidden = false;
  });
  image.src = entry.src;
  const label = document.createElement('label');
  label.textContent = 'Image caption';
  const caption = document.createElement('input');
  caption.value = entry.caption;
  caption.addEventListener('input', () => {
    entry.caption = caption.value;
    image.alt = galleryImageName(entry, index);
    gallerySelect.selectedOptions[0].textContent = image.alt;
    renderToken();
    save();
  });
  label.append(caption);
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'quiet';
  remove.textContent = 'Remove image';
  remove.onclick = () => {
    sheet.images.splice(index, 1);
    if (token.imageId === entry.id) Object.assign(token, defaultFraming);
    renderToken();
    save();
    renderImages();
    (sheet.images.length ? gallerySelect : byId('image-url')).focus();
  };
  card.append(image, error, label, remove);
  gallery.append(card);
}
gallerySelect.addEventListener('change', renderGalleryPreview);

function addImage(src) {
  sheet.images.unshift({id: crypto.randomUUID(), src, caption: ''});
  if (!save()) {
    sheet.images.shift();
    imageStatus.textContent = 'The image could not be saved. Try a smaller image or a direct link.';
    return false;
  }
  imageStatus.textContent = 'Image added.';
  renderImages();
  renderToken();
  return true;
}

byId('image-link').onsubmit = event => {
  event.preventDefault();
  const input = byId('image-url');
  try {
    const url = webUrl(input.value);
    if (url.protocol !== 'https:') throw new Error('HTTPS required');
    if (addImage(url.href)) input.value = '';
  } catch {
    imageStatus.textContent = 'Enter a direct HTTPS link to an image.';
  }
};

byId('image-file').onchange = async event => {
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  input.disabled = true;
  try {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 25_000_000) {
      throw new Error('Unsupported file');
    }
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      addImage(canvas.toDataURL('image/webp', 0.82));
    } finally {
      bitmap.close();
    }
  } catch {
    imageStatus.textContent = 'Choose a readable PNG, JPEG, or WebP image up to 25 MB.';
  } finally {
    input.value = '';
    input.disabled = false;
  }
};

renderImages();

sheet.images ??= [];
const tokenSettings = byId('token-settings');
if (tokenSettings) {
  for (const entry of sheet.images) entry.id ??= crypto.randomUUID();
}

const defaultFraming = {zoom: 100, x: 0, y: 0};
sheet.token ??= {imageId: null, ...defaultFraming};

const token = sheet.token;
const tokenImage = byId('token-image');
const tokenMark = byId('token-mark');
const tokenSource = byId('token-source');
const tokenMessage = byId('token-message');

const tokenDownload = byId('token-download');
const tokenDownloadStatus = byId('token-download-status');
let exportingToken = false;

function tokenBounds(aspect, framing) {
  const scale = framing.zoom / 100;
  const width = Math.max(1, aspect) * scale;
  const height = Math.max(1, 1 / aspect) * scale;
  return {
    width, height,
    x: 0.5 + (width - 1) * framing.x / 200,
    y: 0.5 + (height - 1) * framing.y / 200
  };
}

const paletteSwatches = byId('token-palette-swatches');
const presetSwatches = byId('preset-palette-swatches');
if (presetSwatches) {
  for (const [id, {name, hue}] of Object.entries(wheelPalettes)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'palette-swatch';
    button.dataset.palette = id;
    button.style.backgroundColor = 'hsl(' + hue + ' 65% 55%)';
    button.setAttribute('aria-label', name + ' preset palette');
    button.title = name;
    presetSwatches.append(button);
  }
}
const hueNames = ['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Mint', 'Cyan', 'Sky', 'Blue', 'Violet', 'Purple', 'Rose'];
let paletteSource = '';
let imageColors = null;

function resetTokenTheme() {
  paletteSource = '';
  imageColors = null;
  renderPaletteSwatches();
  updateTokenTheme();
}

function sampleImagePalette(image) {
  const colors = readImagePalette(image);
  if (!colors) return;
  imageColors = colors;
  renderPaletteSwatches();
  updateTokenTheme();
}

function renderPaletteSwatches() {
  if (!paletteSwatches) return;
  paletteSwatches.replaceChildren();
  for (const {hue, rgb} of imageColors ?? []) {
    const button = document.createElement('button');
    const name = hue === null ? 'Neutral' : hueNames[Math.round(hue / 30) % 12];
    button.type = 'button';
    button.className = 'palette-swatch';
    button.dataset.palette = String(hue ?? 'neutral');
    button.style.backgroundColor = 'rgb(' + rgb.join(', ') + ')';
    button.setAttribute('aria-label', name + ' palette');
    button.title = name;
    paletteSwatches.append(button);
  }
}

const paletteControls = [
  {id: 'palette-primary', key: 'primaryHue'},
  {id: 'palette-secondary', key: 'secondaryHue'}
];
function updateHuePreview(id, value) {
  const preview = byId(id + '-preview');
  const color = 'hsl(' + value + ' 65% 55%)';
  preview.textContent = value + '°';
  preview.style.setProperty('--palette-preview', color);
  const marker = byId(id + '-marker');
  marker.style.setProperty('--hue-position', (value / 359 * 100) + '%');
  marker.style.setProperty('--palette-preview', color);
}

function updateTokenTheme() {
  const palette = resolveTokenPalette(token, imageColors);
  const {choice, custom, primary, secondary} = palette;
  for (const [index, {id}] of paletteControls.entries()) {
    const input = byId(id);
    if (!input) continue;
    const value = index ? secondary : primary;
    input.value = String(value);
    updateHuePreview(id, value);
  }
  if (paletteSwatches) {
    for (const button of paletteSwatches.closest('fieldset').querySelectorAll('[data-palette]')) {
      button.setAttribute('aria-pressed', String(!custom && button.dataset.palette === choice));
    }
  }
  applyTokenPalette(palette);
}

if (paletteSwatches) {
  paletteSwatches.closest('fieldset').addEventListener('click', event => {
    const button = event.target.closest('button[data-palette]');
    if (!button) return;
    const previous = token.palette;
    const hues = Object.fromEntries(paletteControls.map(({key}) => [key, token[key]]));
    token.palette = button.dataset.palette;
    for (const {key} of paletteControls) delete token[key];
    if (!save({requireCurrent: true})) {
      if (previous === undefined) delete token.palette;
      else token.palette = previous;
      for (const [key, value] of Object.entries(hues)) {
        if (value !== undefined) token[key] = value;
      }
    }
    updateTokenTheme();
  });
}
for (const {id, key} of paletteControls) {
  const input = byId(id);
  input?.addEventListener('input', () => {
    const value = Number(input.value);
    updateHuePreview(id, value);
    applyTokenPalette(resolveTokenPalette({...token, [key]: value}, imageColors));
  });
  input?.addEventListener('change', event => {
    const previous = token[key];
    token[key] = Number(event.target.value);
    if (!save({requireCurrent: true})) {
      if (previous === undefined) delete token[key];
      else token[key] = previous;
    }
    updateTokenTheme();
  });
}


updateTokenTheme();

function loadTokenTheme() {
  const src = tokenImage.src;
  if (paletteSource === src) return;
  paletteSource = src;
  if (src.startsWith('data:')) {
    sampleImagePalette(tokenImage);
    return;
  }
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.referrerPolicy = 'no-referrer';
  image.onload = () => {
    if (paletteSource === src) sampleImagePalette(image);
  };
  image.src = src;
}

function frameToken() {
  const bounds = tokenBounds(tokenImage.naturalWidth / tokenImage.naturalHeight || 1, token);
  tokenImage.style.width = bounds.width * 100 + '%';
  tokenImage.style.height = bounds.height * 100 + '%';
  tokenImage.style.left = bounds.x * 100 + '%';
  tokenImage.style.top = bounds.y * 100 + '%';
  if (tokenSettings) byId('token-zoom-value').textContent = token.zoom + '%';
}

async function downloadToken() {
  if (exportingToken || tokenImage.hidden) return;
  const src = tokenImage.src;
  const framing = {...token};
  const frameStyle = getComputedStyle(tokenImage.parentElement);
  const border = frameStyle.borderTopColor || '#d6b98f';
  const recess = frameStyle.backgroundColor || '#1c1c22';
  exportingToken = true;
  tokenDownload.disabled = true;
  tokenDownloadStatus.textContent = 'Preparing PNG…';
  let bitmap;
  try {
    const response = await fetch(src, {
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new Error('Image unavailable');
    bitmap = await createImageBitmap(await response.blob());
    const size = 512;
    const ring = Math.round(size * 3 / 148);
    const inner = size - 2 * ring;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    context.beginPath();
    context.arc(size / 2, size / 2, size / 2, 0, 2 * Math.PI);
    context.fillStyle = border;
    context.fill();
    context.beginPath();
    context.arc(size / 2, size / 2, inner / 2, 0, 2 * Math.PI);
    context.clip();
    context.fillStyle = recess;
    context.fillRect(0, 0, size, size);
    const {width, height, x, y} = tokenBounds(bitmap.width / bitmap.height, framing);
    context.drawImage(bitmap, ring + (x - width / 2) * inner, ring + (y - height / 2) * inner, width * inner, height * inner);
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    const name = sheet.fields.name?.trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    link.download = (name || 'character') + '-token.png';
    link.click();
    tokenDownloadStatus.textContent = '';
  } catch {
    tokenDownloadStatus.textContent = src.startsWith('https:')
      ? 'This linked image could not be exported. Upload a local copy to download it as a token.'
      : 'The token PNG could not be created. Try uploading the image again.';
  } finally {
    bitmap?.close();
    exportingToken = false;
    tokenDownload.disabled = false;
  }
}

if (tokenDownload) tokenDownload.onclick = downloadToken;

function renderToken() {
  const entry = sheet.images.find(image => image.id === token.imageId) ?? sheet.images[0];
  if (tokenSettings) {
    tokenSource.replaceChildren(...sheet.images.map((image, index) =>
      new Option(image.caption.trim() || 'Character image ' + (index + 1), image.id)
    ));
    tokenSource.disabled = !entry;
    byId('token-framing').hidden = !entry;
    for (const key of ['zoom', 'x', 'y']) byId('token-' + key).value = token[key];
  }
  if (!entry) {
    token.imageId = null;
    resetTokenTheme();
    tokenImage.removeAttribute('src');
    if (tokenDownload) {
      tokenDownload.hidden = true;
      tokenDownloadStatus.textContent = '';
    }
    tokenImage.hidden = true;
    tokenMark.hidden = false;
    tokenMessage.textContent = 'Add an image to the gallery to create a token.';
    return;
  }
  token.imageId = entry.id;
  if (tokenSource) tokenSource.value = entry.id;
  tokenImage.alt = entry.caption.trim() ? entry.caption + ' token' : 'Character token';
  if (tokenImage.getAttribute('src') !== entry.src) {
    resetTokenTheme();
    if (tokenDownload) {
      tokenDownload.hidden = true;
      tokenDownloadStatus.textContent = '';
    }
    tokenImage.hidden = true;
    tokenMark.hidden = false;
    tokenMessage.textContent = 'Loading token image…';
    tokenImage.src = entry.src;
  }
  frameToken();
}

tokenImage.onload = () => {
  frameToken();
  loadTokenTheme();
  tokenImage.hidden = false;
  if (tokenDownload) tokenDownload.hidden = false;
  tokenMark.hidden = true;
  tokenMessage.textContent = '';
};
tokenImage.onerror = () => {
  resetTokenTheme();
  if (tokenDownload) tokenDownload.hidden = true;
  tokenImage.hidden = true;
  tokenMark.hidden = false;
  tokenMessage.textContent = 'This image could not be loaded.';
};

if (tokenSettings) {
  tokenSource.onchange = () => {
    token.imageId = tokenSource.value;
    Object.assign(token, defaultFraming);
    renderToken();
    save();
  };
  for (const key of ['zoom', 'x', 'y']) {
    byId('token-' + key).addEventListener('input', event => {
      token[key] = Number(event.target.value);
      frameToken();
      save();
    });
  }
  byId('token-reset').onclick = () => {
    Object.assign(token, defaultFraming);
    renderToken();
    save();
  };
}

renderToken();

const wheelPalettes = {
  red: {name: 'Red', hue: 0, secondary: 30},
  orange: {name: 'Orange', hue: 30, secondary: 60},
  yellow: {name: 'Yellow', hue: 60, secondary: 120},
  green: {name: 'Green', hue: 120, secondary: 180},
  blue: {name: 'Blue', hue: 240, secondary: 270},
  violet: {name: 'Violet', hue: 270, secondary: 315}
};
const presetPalettes = {
  ...wheelPalettes,
  crimson: {name: 'Crimson', hue: 350, secondary: 20},
  forest: {name: 'Forest', hue: 135, secondary: 70},
  ocean: {name: 'Ocean', hue: 210, secondary: 175},
  amethyst: {name: 'Amethyst', hue: 270, secondary: 315},
  amber: {name: 'Amber', hue: 37, secondary: 15},
  teal: {name: 'Teal', hue: 175, secondary: 215},
  sapphire: {name: 'Sapphire', hue: 230, secondary: 275},
  rose: {name: 'Rose', hue: 327, secondary: 355},
  copper: {name: 'Copper', hue: 20, secondary: 45},
  jade: {name: 'Jade', hue: 153, secondary: 185},
  olive: {name: 'Olive', hue: 75, secondary: 43},
  twilight: {name: 'Twilight', hue: 254, secondary: 35}
};

function customPaletteHue(token, key) {
  const value = token[key];
  return Number.isInteger(value) && value >= 0 && value <= 359 ? value : undefined;
}

function resolveTokenPalette(token, imageColors = null) {
  const colorChoices = imageColors ?? [];
  const preference = token.palette ?? 'auto';
  const selected = colorChoices.find(({hue}) => String(hue ?? 'neutral') === preference);
  const preset = Object.hasOwn(presetPalettes, preference) ? presetPalettes[preference] : null;
  const choice = preset || selected || preference === 'default' ? preference : 'auto';
  const unthemed = choice === 'default' || (!preset && imageColors === null);
  const hue = unthemed ? undefined : (preset ?? selected ?? colorChoices[0])?.hue;
  const primaryOverride = customPaletteHue(token, 'primaryHue');
  const secondaryOverride = customPaletteHue(token, 'secondaryHue');
  const custom = primaryOverride !== undefined || secondaryOverride !== undefined;
  const basePrimary = hue ?? (unthemed ? 17 : 0);
  const baseSecondary = unthemed ? 33 : preset?.secondary ??
    colorChoices.find(color => color.hue !== hue)?.hue ?? basePrimary;
  const primary = primaryOverride ?? basePrimary;
  const secondary = secondaryOverride ?? baseSecondary;
  return {choice, custom, primary, secondary, unthemed, colorful: custom || hue != null};
}

function applyTokenPalette({unthemed, custom, primary, secondary, colorful}) {
  const root = document.documentElement;
  if (unthemed && !custom) {
    delete root.dataset.tokenTheme;
    return;
  }
  root.style.setProperty('--token-hue', primary);
  root.style.setProperty('--token-secondary', secondary);
  root.style.setProperty('--token-surface', colorful ? '20%' : '0%');
  root.style.setProperty('--token-accent', colorful ? '53%' : '0%');
  root.dataset.tokenTheme = '';
}

function readImagePalette(image) {
  const scale = 64 / Math.max(image.naturalWidth, image.naturalHeight);
  if (!Number.isFinite(scale)) return;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d', {willReadFrequently: true});
  if (!context) return;

  let pixels;
  try {
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  } catch {
    return;
  }

  const buckets = Array.from({length: 24}, (_, index) => ({hue: index * 15, weight: 0, chroma: 0, rgb: null}));
  let neutral;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    const max = Math.max(r, g, b);
    const chroma = max - Math.min(r, g, b);
    if (chroma < 16) {
      neutral ??= {hue: null, rgb: [r, g, b]};
      continue;
    }
    const sector = max === r ? (g - b) / chroma : max === g ? 2 + (b - r) / chroma : 4 + (r - g) / chroma;
    const bucket = buckets[Math.round(sector * 4 + 24) % 24];
    bucket.weight += chroma;
    if (chroma > bucket.chroma) {
      bucket.chroma = chroma;
      bucket.rgb = [r, g, b];
    }
  }

  const ranked = buckets.filter(({weight}) => weight > 0)
    .sort((left, right) => right.weight - left.weight);
  if (!ranked.length && !neutral) return;
  const imageColors = [];
  for (const color of ranked) {
    if (imageColors.length === 3) break;
    if (imageColors.every(({hue}) => {
      const distance = Math.abs(color.hue - hue);
      return Math.min(distance, 360 - distance) >= 30;
    })) imageColors.push(color);
  }
  if (!imageColors.length && neutral) imageColors.push(neutral);
  return imageColors;
}


let paletteRequest = 0;

function applyBookPalette() {
  const request = ++paletteRequest;
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem('wayfarer-folio-v1'));
  } catch {
    saved = null;
  }
  const token = saved?.token ?? {};
  applyTokenPalette(resolveTokenPalette(token));
  if (token.palette === 'default' || Object.hasOwn(presetPalettes, token.palette)) return;
  const images = Array.isArray(saved?.images) ? saved.images : [];
  const entry = images.find(candidate => candidate.id === token.imageId) ?? images[0];
  if (!entry?.src) return;
  const image = new Image();
  if (!entry.src.startsWith('data:')) image.crossOrigin = 'anonymous';
  image.referrerPolicy = 'no-referrer';
  image.onload = () => {
    if (request !== paletteRequest) return;
    const colors = readImagePalette(image);
    if (colors) applyTokenPalette(resolveTokenPalette(token, colors));
  };
  image.src = entry.src;
}

applyBookPalette();
window.addEventListener('pageshow', event => {
  if (event.persisted) applyBookPalette();
});
window.addEventListener('storage', event => {
  if (event.key === 'wayfarer-folio-v1' || event.key === null) applyBookPalette();
});

const book = document.getElementById('spellbook');
const cover = document.getElementById('book-cover');
const contents = document.getElementById('book-contents');
const openBook = document.getElementById('open-book');
const closeBook = document.getElementById('close-book');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let turning = false;

const startOnContents = new URLSearchParams(location.search).get('contents') === '1';
cover.hidden = startOnContents;
contents.hidden = !startOnContents;
closeBook.hidden = false;

openBook.onclick = () => {
  if (!contents.hidden || turning) return;
  contents.hidden = false;
  cover.inert = true;
  if (!reducedMotion.matches) {
    book.classList.add('is-opening');
    cover.addEventListener('animationend', finishOpening, {once: true});
  } else finishOpening();
};

function finishOpening() {
  cover.hidden = true;
  book.classList.remove('is-opening');
  document.getElementById('book-index-heading').focus();
}

closeBook.onclick = () => {
  if (!cover.hidden || contents.hidden || turning) return;
  cover.hidden = false;
  if (reducedMotion.matches) finishClosing();
  else {
    cover.inert = true;
    book.classList.add('is-closing');
    cover.addEventListener('animationend', finishClosing, {once: true});
  }
};

function finishClosing() {
  book.classList.remove('is-closing');
  contents.hidden = true;
  cover.inert = false;
  openBook.focus();
}

contents.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || reducedMotion.matches) return;
  event.preventDefault();
  turnTo(link);
});

function turnTo(link) {
  if (turning || !cover.hidden) return;
  if (reducedMotion.matches) {
    window.location.assign(link.href);
    return;
  }
  turning = true;

  const page = document.createElement('div');
  page.className = 'book-turn';
  page.setAttribute('aria-hidden', 'true');
  page.textContent = link.textContent.trim();
  book.querySelector('.book-page').append(page);

  const navigate = () => {
    clearTimeout(fallback);
    window.location.assign(link.href);
  };
  const fallback = setTimeout(navigate, 550);
  page.addEventListener('animationend', navigate, {once: true});
}

onPageSwipe(direction => {
  if (turning) return;
  if (contents.hidden) {
    if (direction === 1) openBook.click();
  } else if (cover.hidden) {
    if (direction === -1) closeBook.click();
    else turnTo(contents.querySelector('.book-tabs a[href="index.html"]'));
  }
});

window.addEventListener('pageshow', () => {
  turning = false;
  book.querySelector('.book-turn')?.remove();
});

/* Local illustration only. The existing daily practice controls own all state. */
(() => {
  'use strict';
  const base = document.currentScript?.src || new URL('./sanctuary/garden.js', document.baseURI);
  const stages = [
    'A lily sprouts in a terracotta pot at dawn.',
    'The young lily has unfurled its first leaves.',
    'A leafy green stem reaches toward the light.',
    'Four pale lily buds are forming.',
    'Three white lilies have opened in the morning sun.'
  ];

  function mount() {
    const garden = document.getElementById('prayerGarden');
    if (!garden || garden.querySelector('.lily-scene')) return;

    const scene = document.createElement('div');
    scene.className = 'lily-scene';
    scene.setAttribute('aria-hidden', 'true');
    const verse = document.createElement('span');
    verse.className = 'lily-verse';
    verse.id = 'lilyVerse';
    const citation = document.createElement('cite');
    citation.textContent = 'Matthew 6:28';
    verse.append('Consider the lilies of the field.', citation);
    const description = document.createElement('span');
    description.id = 'lilyDescription';
    description.hidden = true;
    garden.setAttribute('role', 'img');
    garden.append(scene, verse, description);

    const frames = stages.map(() => {
      const image = new Image(1088, 612);
      image.alt = '';
      image.decoding = 'async';
      image.draggable = false;
      image.addEventListener('load', update);
      scene.append(image);
      return image;
    });

    let current;
    function update() {
      const stage = Number(garden.dataset.growth);
      const next = frames[stage];
      // Keep the original botanical illustration when a frame is unavailable.
      if (!next?.naturalWidth) {
        garden.classList.remove('lily-ready');
        garden.removeAttribute('aria-describedby');
        return;
      }
      if (current !== next) {
        scene.querySelector('.lily-previous')?.classList.remove('lily-previous');
        current?.classList.replace('lily-current', 'lily-previous');
        next.classList.add('lily-current');
        current = next;
        scene.querySelector('.lily-light')?.remove();
        const light = document.createElement('span');
        light.className = 'lily-light';
        scene.append(light);
        description.textContent = stages[stage];
      }
      garden.setAttribute('aria-describedby', 'lilyDescription lilyVerse');
      garden.classList.add('lily-ready');
    }

    function load() {
      // Always request the same set, in the same order, regardless of progress.
      frames.forEach((image, i) => { image.src = new URL('garden-' + i + '.webp', base); });
      new MutationObserver(update).observe(garden, { attributes: true, attributeFilter: ['data-growth'] });
    }
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        load();
      }, { rootMargin: '360px 0px' });
      observer.observe(garden);
    } else {
      load();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();

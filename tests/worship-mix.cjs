// Offline regression suite. No player downloads, timers, wallet or real playback.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const script = fs.readFileSync(path.resolve(__dirname, '../js/jcs-worship.js'), 'utf8');
const storeKey = 'jcs.sacredMedia.v3';

function load(settings, { blocked = false, device = false, minimal = false } = {}) {
  let storage = typeof settings === 'string' ? settings : JSON.stringify(settings);
  const ids = ['audioStartAll', 'audioStatus', 'audioResetMix'];
  const suffixes = minimal ? ['Audio', 'Volume', 'Now'] : ['Audio', 'Volume', 'Level', 'Mute', 'Now', 'Next', 'Start', 'Stop', 'Pick'];
  for (const channel of ['music', 'reading']) for (const suffix of suffixes) ids.push(channel + suffix);
  const calls = [], timers = new Map();
  const elements = Object.fromEntries(ids.map(id => [id, Object.assign(new EventTarget(), {
    id, dataset: {}, attributes: {}, value: '', disabled: false, volume: 1, paused: true,
    replaceChildren(...options) { this.options = options; },
    setAttribute(k, v) { this.attributes[k] = String(v); },
    removeAttribute(k) { delete this.attributes[k]; },
    play() {
      calls.push(id);
      this.paused = false;
      this.dispatchEvent(new Event('play'));
      return Promise.resolve();
    },
    pause() { this.paused = true; },
    load() {},
    click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
  })]));
  if (device) {
    for (const id of ['musicAudio', 'readingAudio']) {
      Object.defineProperty(elements[id], 'volume', {
        get: () => 1, set: () => { if (id === 'readingAudio') throw Error('system volume'); }
      });
    }
  }
  const document = Object.assign(new EventTarget(), {
    hidden: false, body: { classList: { contains: name => name === 'quiet-mode' && document.quiet } },
    createElement: tagName => ({tagName}),
    getElementById: id => elements[id] || null
  });
  let token = 0;
  const window = Object.assign(new EventTarget(), {
    setInterval() {}, setTimeout(fn) { timers.set(++token, fn); return token; },
    clearTimeout(id) { timers.delete(id); },
    __jcsStartFilm(options) {
      calls.push('film');
      assert.equal(options.group, 'all');
      assert.equal(options.muted, true);
      window.__jcsFilmPlaying = true;
      document.dispatchEvent(new CustomEvent('jcs:film-start', { detail: options }));
    },
    __jcsPauseFilm() {
      window.__jcsFilmPlaying = false;
      document.dispatchEvent(new CustomEvent('jcs:film-state', { detail: { filmPlaying: false } }));
    }
  });
  document.addEventListener('jcs:pause-media', window.__jcsPauseFilm);
  const localStorage = {
    getItem(key) { assert.equal(key, storeKey); if (blocked) throw Error('blocked'); return storage; },
    setItem(key, value) { assert.equal(key, storeKey); if (blocked) throw Error('blocked'); storage = value; }
  };
  vm.runInNewContext(script, { window, document, localStorage, CustomEvent });
  return {
    ...elements, window, document, calls, timers, saved: () => JSON.parse(storage),
    pick(name,index) {
      const pick=elements[name+'Pick'];
      pick.selectedIndex=index;
      pick.value=String(index);
      pick.dispatchEvent(new Event('change'));
    },
    adjust(name, value) {
      const slider = elements[name + 'Volume'];
      slider.value = String(value);
      slider.dispatchEvent(new Event('input'));
    }
  };
}
const flush = () => new Promise(resolve => setImmediate(resolve));
const mix = c => [c.musicAudio.volume, c.readingAudio.volume];

test('music-forward defaults, explicit controls and no preloading', () => {
  const c = load();
  assert.deepEqual(mix(c), [.85,.35]);
  assert.deepEqual(c.calls, []);
  assert.equal(c.musicAudio.preload, 'none');
  assert.equal(c.readingAudio.autoplay, false);
  assert.equal(c.musicAudio.src, undefined);
  assert.equal(c.musicLevel.textContent, '85%');
  assert.equal(c.readingVolume.attributes['aria-valuetext'], '35%');
  assert.equal(c.musicMute.attributes['aria-label'], 'Mute music');
  assert.equal(c.readingNext.attributes['aria-label'], 'Next Scripture reading');
});
test('only the exact unversioned legacy mix migrates, exactly once', () => {
  const c = load({musicVolume: .35, readingVolume: .85});
  assert.deepEqual(mix(c), [.85,.35]);
  assert.equal(c.saved().mixVersion, 1);
  c.adjust('music',.35);
  c.adjust('reading',.85);
  assert.deepEqual(mix(load(c.saved())), [.35,.85]);
  for (const [a,b] of [[.35,.8],[0,.85],[.35,0],[.63,.76],[0,0]]) {
    assert.deepEqual(mix(load({musicVolume:a,readingVolume:b})), [a,b]);
  }
});
test('mute, restore previous gain after reload, and reset without play', () => {
  let c=load();
  c.adjust('reading',.67);
  c.readingMute.click();
  assert.equal(c.readingAudio.muted,true);
  assert.equal(c.readingLevel.textContent,'Muted');
  assert.equal(c.readingMute.attributes['aria-label'],'Unmute Scripture');
  assert.equal(c.musicAudio.volume,.85);
  c=load(c.saved());
  c.readingMute.click();
  assert.equal(c.readingAudio.muted,false);
  assert.equal(c.readingAudio.volume,.67);
  c.adjust('music',0);
  assert.equal(c.musicAudio.muted,true);
  c.audioResetMix.click();
  assert.deepEqual(mix(c),[.85,.35]);
  assert.deepEqual(c.calls,[]);
});
test('unsupported media volume and inaccessible storage do not break direct mute', () => {
  const c=load(undefined,{device:true,blocked:true});
  assert.match(c.audioStatus.textContent,/device volume/);
  c.musicMute.click();
  c.readingMute.click();
  assert.equal(c.musicAudio.muted,true);
  assert.equal(c.readingAudio.muted,true);
  c.musicMute.click();
  assert.equal(c.musicAudio.muted,false);
  assert.deepEqual(mix(load('invalid json')),[.85,.35]);
  assert.deepEqual(mix(load({musicVolume:2,readingVolume:-1})),[1,0]);
});
test('group starts in the same click, never ducks, Next and ended leave film intact', async () => {
  const c=load();
  c.audioStartAll.click();
  assert.deepEqual(c.calls,['musicAudio','readingAudio','film']);
  assert.equal(c.musicAudio.src,'./sanctuary/first-light.mp3');
  assert.equal(c.readingAudio.src,'./sanctuary/psalm-23.mp3');
  await flush();
  assert.deepEqual(mix(c),[.85,.35]);
  c.musicNext.click();
  await flush();
  assert.match(c.musicNow.textContent,/Still Waters/);
  assert.equal(c.musicAudio.src,'./sanctuary/still-waters.mp3');
  assert.equal(c.musicPick.value,'1');
  assert.equal(c.readingAudio.paused,false);
  c.readingAudio.dispatchEvent(new Event('ended'));
  await flush();
  assert.match(c.readingNow.textContent,/Psalm 121/);
  assert.equal(c.readingAudio.src,'./sanctuary/psalm-121.mp3');
  assert.equal(c.readingPick.value,'1');
  assert.deepEqual(c.calls,['musicAudio','readingAudio','film','musicAudio','readingAudio']);
  assert.equal(c.window.__jcsFilmPlaying,true);
  c.readingStop.click();
  assert.equal(c.musicAudio.paused,false);
  c.readingStart.click();
  await flush();
  assert.equal(c.window.__jcsFilmPlaying,true);
  c.audioStartAll.click();
  assert.equal(c.window.__jcsFilmPlaying,false);
  assert.equal(c.musicAudio.paused,true);
  assert.equal(c.readingAudio.paused,true);
});
test('paused Next selects without fetching, changing one channel leaves the other paused', async () => {
  const c=load();
  c.musicNext.click();
  assert.deepEqual(c.calls,[]);
  assert.equal(c.musicAudio.src,undefined);
  c.musicStart.click();
  await flush();
  assert.match(c.musicNow.textContent,/Still Waters/);
  assert.deepEqual(c.calls,['musicAudio']);
  c.document.dispatchEvent(new CustomEvent('jcs:film-start',{detail:{group:'jesus'}}));
  assert.equal(c.musicAudio.paused,true);
});
test('full track selectors change independently, maintain mute, and wrap',async () => {
  const c=load();
  assert.equal(c.musicPick.options.length,6);
  assert.equal(c.readingPick.options.length,18);
  assert.equal(c.musicPick.options[0].textContent,'First Light · JCS');
  assert.equal(c.readingPick.options[0].textContent,'Psalm 23 · KJV');
  assert.equal(c.musicPick.value,'0');
  assert.equal(c.readingPick.value,'0');
  c.pick('reading',2);
  c.pick('music',5);
  assert.deepEqual(c.calls,[]);
  assert.equal(c.readingAudio.src,undefined);
  c.audioStartAll.click();
  await flush();
  assert.match(c.musicNow.textContent,/Track 6/);
  assert.match(c.readingAudio.src,/psalms_01_kjv\.mp3$/);
  c.musicAudio.dispatchEvent(new Event('ended'));
  c.readingMute.click();
  c.pick('reading',17);
  await flush();
  assert.equal(c.musicPick.value,'0');
  assert.match(c.musicNow.textContent,/First Light/);
  assert.match(c.readingNow.textContent,/139–150/);
  assert.equal(c.readingAudio.muted,true);
  assert.equal(c.window.__jcsFilmPlaying,true);
  c.readingNext.click();
  await flush();
  assert.equal(c.readingPick.value,'0');
  assert.equal(c.readingAudio.muted,true);
  assert.equal(c.musicAudio.paused,false);
});
test('quiet, hidden and pagehide stop audio, visibility does not resume', async () => {
  const c=load();
  c.document.quiet=true;
  c.audioStartAll.click();
  c.musicStart.click();
  assert.deepEqual(c.calls,[]);
  c.document.quiet=false;
  c.musicStart.click();
  c.document.hidden=true;
  c.document.dispatchEvent(new Event('visibilitychange'));
  await flush();
  assert.equal(c.musicAudio.paused,true);
  c.document.hidden=false;
  c.document.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(c.calls,['musicAudio']);
  c.readingStart.click();
  c.window.dispatchEvent(new Event('pagehide'));
  await flush();
  assert.equal(c.readingAudio.paused,true);
});
test('expired or rejected requests leave independent retry controls and ignore late completion', async () => {
  const c=load();
  let resolve;
  c.musicAudio.play=()=>new Promise(r=>{resolve=r;});
  c.musicStart.click();
  const expire=[...c.timers.values()][0];
  expire();
  resolve();
  await flush();
  assert.match(c.musicNow.textContent,/too long/);
  assert.equal(c.musicStart.disabled,false);
  c.readingAudio.play=()=>Promise.reject(new Error('blocked'));
  c.readingStart.click();
  await flush();
  assert.equal(c.readingStart.disabled,false);
  assert.equal(c.timers.size,0);
});
test('original minimal markup supports the shared toggle and slider mute', async () => {
  const c=load(undefined,{minimal:true});
  c.adjust('reading',0);
  c.audioStartAll.click();
  await flush();
  assert.equal(c.readingAudio.muted,true);
  assert.deepEqual(mix(c),[.85,0]);
  c.audioStartAll.click();
  assert.equal(c.musicAudio.paused,true);
});

test('device-locked players receive softer readings and local playback stays local', async () => {
  const c=load(undefined,{device:true});
  c.audioStartAll.click();
  await flush();
  for(const id of ['readingAudio','musicAudio']) {
    c[id].dispatchEvent(new Event('ended'));
    await flush();
  }
  assert.equal(c.readingAudio.src,'./sanctuary/psalm-121-soft.mp3');
  assert.equal(c.musicAudio.src,'./sanctuary/still-waters.mp3');
  for(const id of ['readingAudio','musicAudio']) {
    c[id].dispatchEvent(new Event('ended'));
    await flush();
  }
  assert.equal(c.readingAudio.src,'./sanctuary/psalm-23-soft.mp3');
  assert.equal(c.musicAudio.src,'./sanctuary/first-light.mp3');
});

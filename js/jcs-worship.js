(function(){
  'use strict';

  const ROTATION_MS = 60000;
  // Canonical, public-domain World English Bible selections. Full-chapter
  // links retain context; Christian classics are clearly separate in the page.
  const PASSAGES = [
    { group: 'Still waters', ref: 'Psalm 23:2–3a', text: 'He makes me lie down in green pastures. He leads me beside still waters. He restores my soul.', url: 'https://ebible.org/engwebp/PSA023.htm', reflection: 'Where could you make room for rest and kindness today?' },
    { group: 'Trust', ref: 'Proverbs 3:5–6', text: 'Trust in the LORD with all your heart, and don’t lean on your own understanding. In all your ways acknowledge him, and he will make your paths straight.', url: 'https://ebible.org/engwebp/PRO03.htm', reflection: 'What uncertainty could you bring honestly to God in prayer?' },
    { group: 'Kindness and truth', ref: 'Proverbs 3:3', text: 'Don’t let kindness and truth forsake you. Bind them around your neck. Write them on the tablet of your heart.', url: 'https://ebible.org/engwebp/PRO03.htm', reflection: 'What would kindness and truth look like in one conversation today?' },
    { group: 'Care for a neighbor', ref: 'Proverbs 3:27', text: 'Don’t withhold good from those to whom it is due, when it is in the power of your hand to do it.', url: 'https://ebible.org/engwebp/PRO03.htm', reflection: 'Who could receive one practical act of care from you today?' }
  ];
  const JESUS_WORDS = [
    { ref: 'Matthew 11:28', text: 'Come to me, all you who labor and are heavily burdened, and I will give you rest.', url: 'https://ebible.org/engwebp/MAT11.htm' },
    { ref: 'Matthew 5:9', text: 'Blessed are the peacemakers, for they shall be called children of God.', url: 'https://ebible.org/engwebp/MAT05.htm' },
    { ref: 'Matthew 5:7', text: 'Blessed are the merciful, for they shall obtain mercy.', url: 'https://ebible.org/engwebp/MAT05.htm' },
    { ref: 'John 15:12', text: 'This is my commandment, that you love one another, even as I have loved you.', url: 'https://ebible.org/engwebp/JHN15.htm' },
    { ref: 'John 14:27', text: 'Peace I leave with you. My peace I give to you; not as the world gives, I give to you. Don’t let your heart be troubled, neither let it be fearful.', url: 'https://ebible.org/engwebp/JHN14.htm' }
  ];

  const $ = id => document.getElementById(id);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function deterministicIndex(length, offset=0) {
    if (!length) return 0;
    const manualOffset = Number(window.__jcsScriptureOffset || 0);
    return (Math.floor(Date.now() / ROTATION_MS) + offset + manualOffset) % length;
  }

  let lastPassageIndex = -1;
  let lastJesusIndex = -1;

  function renderScriptureStreams(force = false) {
    if (!force && (window.__jcsScripturePaused || document.hidden)) return;
    const passageIndex = deterministicIndex(PASSAGES.length);
    const jesusIndex = deterministicIndex(JESUS_WORDS.length, 7);

    if (passageIndex !== lastPassageIndex) {
      lastPassageIndex = passageIndex;
      const item = PASSAGES[passageIndex];
      if ($('scriptureKicker')) $('scriptureKicker').textContent = item.group + ' · World English Bible';
      if ($('scriptureText')) $('scriptureText').textContent = '“' + item.text + '”';
      if ($('scriptureSource')) $('scriptureSource').textContent = item.ref + ' · World English Bible';
      if ($('scriptureContext')) $('scriptureContext').href = item.url;
      if ($('reflectionPrompt')) $('reflectionPrompt').textContent = item.reflection;
    }

    if (jesusIndex !== lastJesusIndex) {
      lastJesusIndex = jesusIndex;
      const item = JESUS_WORDS[jesusIndex];
      if ($('jesusWords')) $('jesusWords').textContent = '“' + item.text + '”';
      if ($('jesusWordsSource')) $('jesusWordsSource').textContent = item.ref + ' · World English Bible';
      if ($('jesusWordsContext')) $('jesusWordsContext').href = item.url;
    }
  }

  $('reflectJournalLink')?.addEventListener('click', () => {
    // Preserve existing writing and its explicit Save control.
    $('privatePrayerJournal')?.focus({ preventScroll: true });
  });

  window.__jcsRenderScriptureStreams = () => renderScriptureStreams(true);
  renderScriptureStreams(true);
  window.setInterval(() => renderScriptureStreams(false), ROTATION_MS);


  const fallbackMusic = [
    { title: 'First Light · JCS', url: './sanctuary/first-light.mp3' },
    { title: 'Still Waters · JCS', url: './sanctuary/still-waters.mp3' },
    {
      title:'Gregorian Chant Mass · Track 2',
      url:'https://archive.org/download/GregorianChantMass/02Track2_64kb.mp3',
    },
    {
      title:'Gregorian Chant Mass · Track 4',
      url:'https://archive.org/download/GregorianChantMass/04Track4_64kb.mp3',
    },
    {
      title:'Gregorian Chant Mass · Track 5',
      url:'https://archive.org/download/GregorianChantMass/05Track5_64kb.mp3',
    },
    {
      title:'Gregorian Chant Mass · Track 6',
      url:'https://archive.org/download/GregorianChantMass/06Track6_64kb.mp3',
    }
  ];

  const psalmRanges = ['1–11', '12–21', '22–31', '32–37', '38–45', '46–55', '56–66', '67–72', '73–78', '79–88', '89–96', '97–105', '106–115', '116–119', '120–138', '139–150'];
  const fallbackReadings = [
    { title: 'Psalm 23 · KJV', url: './sanctuary/psalm-23.mp3' },
    { title: 'Psalm 121 · KJV', url: './sanctuary/psalm-121.mp3' },
    ...psalmRanges.map((range, index) => ({
      title: 'Psalms ' + range + ' · KJV · LibriVox',
      url: 'https://archive.org/download/psalms_kjv_1202_librivox/psalms_' + String(index + 1).padStart(2, '0') + '_kjv.mp3'
    }))
  ];


  const MEDIA_STORAGE = 'jcs.sacredMedia.v3';
  const DEFAULT_MIX = { music: 0.85, reading: 0.35 };
  let companionPlaying = false;
  const channels = Object.fromEntries(['music', 'reading'].map(name => [name, {
    name,
    label: name === 'music' ? 'music' : 'Scripture',
    audio: $(name + 'Audio'),
    start: $(name + 'Start'),
    stop: $(name + 'Stop') || $(name + 'Pause'),
    next: $(name + 'Next'),
    pick: $(name + 'Pick'),
    mute: $(name + 'Mute'),
    output: $(name + 'Level'),
    volume: $(name + 'Volume'),
    gain: DEFAULT_MIX[name],
    restore: DEFAULT_MIX[name],
    deviceLevel: false,
    now: $(name + 'Now'),
    playlist: name === 'music' ? fallbackMusic : fallbackReadings,
    index: 0,
    wanted: false,
    loading: false,
    timeout: null,
    request: 0
  }]));

  function status(message) {
    const deviceNote = Object.values(channels).some(c => c.deviceLevel)
      ? ' Use your device volume and the individual mute controls.' : '';
    if ($('audioStatus')) $('audioStatus').textContent = message + deviceNote;
  }

  function isQuiet() {
    return document.hidden || document.body.classList.contains('quiet-mode');
  }

  let holyPulseTimer = null;

  function updateHolyVisual(active) {
    const root = $('audio');
    if (!root) return;
    root.classList.toggle('is-playing', active);
    root.dataset.mediaState = active ? 'playing' : 'paused';
    if (active && !holyPulseTimer && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const tick = () => {
        const symbols = [...root.querySelectorAll('.listening-symbol, .listen-disc')];
        const baseHues = [42, 198, 276];
        symbols.forEach((symbol, index) => {
          const hue = baseHues[index % baseHues.length] + Math.floor(Math.random() * 28) - 14;
          symbol.style.setProperty('--holy-hue', hue + 'deg');
        });
        holyPulseTimer = window.setTimeout(tick, 1400 + Math.floor(Math.random() * 2200));
      };
      tick();
    } else if (!active && holyPulseTimer) {
      window.clearTimeout(holyPulseTimer);
      holyPulseTimer = null;
      root.querySelectorAll('.listening-symbol, .listen-disc').forEach(symbol => symbol.style.removeProperty('--holy-hue'));
    }
  }

  function updateControls() {
    const filmActive = Boolean(window.__jcsFilmPlaying);
    const active = Object.values(channels).some(channel => channel.wanted) || filmActive;
    const master = $('audioStartAll');
    updateHolyVisual(active);
    if (master) {
      master.textContent = active ? 'Pause' : 'Play';
      master.setAttribute('aria-pressed', String(active));
      master.setAttribute('aria-label', active ? 'Pause all listening channels' : 'Play all listening channels');
    }
    if ($('audioStopAll')) $('audioStopAll').disabled = !active;
    Object.values(channels).forEach(channel => {
      if (channel.start) {
        channel.start.textContent = channel.loading ? 'Connecting…' : 'Listen';
        channel.start.setAttribute('aria-label', (channel.loading ? 'Connecting to ' : 'Listen to ') + channel.label);
        channel.start.disabled = channel.wanted;
      }
      if (channel.stop) channel.stop.disabled = !channel.wanted;
    });
  }

  function saveSettings() {
    try {
      localStorage.setItem(MEDIA_STORAGE, JSON.stringify({
        mixVersion: 1,
        musicVolume: channels.music.gain,
        readingVolume: channels.reading.gain,
        musicRestore: channels.music.restore,
        readingRestore: channels.reading.restore
      }));
    } catch {}
  }

  function volumeValue(value, fallback) {
    if (typeof value === 'string' && value.trim()) value = Number(value);
    return Number.isFinite(value) ? clamp(value, 0, 1) : fallback;
  }

  function applyVolume(channel, value = channel.gain) {
    const { audio, mute, volume, output, label } = channel;
    if (!audio) return;
    const gain = channel.gain = volumeValue(value, DEFAULT_MIX[channel.name]);
    const muted = gain === 0;
    if (!muted) channel.restore = gain;
    // Use the requested value for mute even on devices that lock .volume at 1.
    if (muted) audio.muted = true;
    try {
      audio.volume = gain;
      channel.deviceLevel = Math.abs(audio.volume - gain) > 0.005;
    } catch { channel.deviceLevel = true; }
    if (!muted) audio.muted = false;
    const percent = Math.round(gain * 100) + '%';
    const display = muted ? 'Muted' : channel.deviceLevel ? 'Device' : percent;
    if (volume) {
      volume.value = String(gain);
      volume.disabled = channel.deviceLevel && Boolean(mute);
      volume.setAttribute('aria-valuetext', display);
    }
    if (output) output.textContent = display;
    if (mute) {
      const action = muted ? 'Unmute' : 'Mute';
      mute.textContent = action;
      mute.setAttribute('aria-label', action + ' ' + label);
      mute.dataset.muted = String(muted);
    }
  }

  function pauseChannel(channel) {
    channel.wanted = false;
    channel.loading = false;
    channel.request += 1;
    window.clearTimeout(channel.timeout);
    channel.timeout = null;
    channel.audio?.pause();
    if (channel.now) {
      const prefix = channel.audio?.dataset.trackUrl ? 'Paused · ' : 'Selected · ';
      channel.now.textContent = prefix + channel.playlist[channel.index].title;
      channel.now.className = 'now-playing is-muted';
    }
    updateControls();
  }

  function pauseAll(message = 'Media paused. Choose Play to resume.') {
    Object.values(channels).forEach(pauseChannel);
    window.__jcsPauseFilm?.(message);
    status(message);
  }

  async function listenChannel(channel, keepFilm = false) {
    if (!channel.audio || channel.wanted) return;
    if (isQuiet()) {
      status(document.hidden ? 'Return to this page and choose Listen.' : 'Turn off Quiet mode before starting audio.');
      return;
    }
    if (!keepFilm && !companionPlaying) document.dispatchEvent(new CustomEvent('jcs:pause-media'));
    const audio = channel.audio;
    const request = ++channel.request;
    channel.wanted = true;
    channel.loading = true;
    const track = channel.playlist[channel.index];
    // Some mobile browsers ignore media.volume. The quieter masters preserve the
    // music-first balance there without sending any audio through a third party.
    const source = channel.deviceLevel && channel.name === 'reading' && channel.index < 2
      ? track.url.replace('.mp3','-soft.mp3') : track.url;
    if (audio.dataset.trackUrl !== source) {
      audio.src = source;
      audio.dataset.trackUrl = source;
    } else if (audio.error) audio.load();
    applyVolume(channel);
    updateControls();
    if (channel.now) channel.now.textContent = 'Connecting · ' + track.title;
    channel.timeout = window.setTimeout(() => {
      if (request !== channel.request) return;
      pauseChannel(channel);
      if (channel.now) channel.now.textContent = 'The recording took too long to connect. Tap Listen to retry.';
      status('The audio source is slow to respond. You can retry Listen or use the other channel.');
    }, 15000);
    try {
      // Call play immediately in the button event; no metadata fetch can consume
      // the phone browser's user activation before this audible play request.
      await audio.play();
      if (request !== channel.request) return;
      window.clearTimeout(channel.timeout);
      channel.timeout = null;
      if (!channel.wanted || isQuiet()) {
        pauseChannel(channel);
        return;
      }
      channel.loading = false;
      if (channel.now) {
        channel.now.textContent = track.title;
        channel.now.className = 'now-playing is-live';
      }
      status('Adjust music and Scripture independently.');
      updateControls();
    } catch (error) {
      if (request !== channel.request) return;
      pauseChannel(channel);
      const sourceFailed = error?.name === 'NotSupportedError' || Boolean(audio.error);
      if (channel.now) channel.now.textContent = sourceFailed ? 'This recording is unavailable. Tap Listen to retry.' : 'Playback paused. Tap Listen to start on this device.';
      status(sourceFailed ? 'The recording could not load. You can retry Listen or use the other channel.' : 'Your browser needs a direct tap on Listen to start this channel.');
    }
  }

  function selectTrack(channel, index) {
    if (!Number.isInteger(index) || index < 0 || index >= channel.playlist.length) return;
    const resume = channel.wanted && !isQuiet();
    pauseChannel(channel);
    channel.index = index;
    if (channel.pick) channel.pick.value = String(index);
    delete channel.audio.dataset.trackUrl;
    if (resume) {
      // A playlist change should not interrupt the other recording or the film.
      void listenChannel(channel, true);
    } else {
      const title = channel.playlist[channel.index].title;
      if (channel.now) channel.now.textContent = 'Selected · ' + title;
      status('Selected ' + title + '. Choose Listen to start.');
    }
  }

  function nextTrack(channel) {
    selectTrack(channel, (channel.index + 1) % channel.playlist.length);
  }

  function startAll() {
    if (isQuiet()) {
      status('Turn off Quiet mode before starting the three media channels.');
      return;
    }
    // Reach every native play() call from the same deliberate user gesture.
    document.dispatchEvent(new CustomEvent('jcs:pause-media'));
    Object.values(channels).forEach(channel => { void listenChannel(channel, true); });
    window.__jcsStartFilm?.({ group: 'all', muted: true });
  }

  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(MEDIA_STORAGE) || '{}') || {}; } catch {}
  // Only the exact original script defaults move to the new balance. Versioned
  // settings, deliberate mixes and either channel's zero level survive reloads.
  const oldDefaults = saved.mixVersion == null && saved.musicVolume === .35 && saved.readingVolume === .85;
  Object.values(channels).forEach(channel => {
    if (!channel.audio) return;
    if (!oldDefaults) {
      channel.gain = volumeValue(saved[channel.name + 'Volume'], channel.gain);
      channel.restore = volumeValue(saved[channel.name + 'Restore'], 0) || channel.restore;
    }
    channel.audio.autoplay = false;
    channel.audio.preload = 'none';
    // Cross-origin audio playback needs no CORS request; requiring it would
    // unnecessarily reject valid public recordings with no CORS response header.
    channel.audio.removeAttribute('crossorigin');
    channel.audio.pause();
    applyVolume(channel);
    if (channel.now) channel.now.textContent = 'Selected · ' + channel.playlist[channel.index].title;
    if (channel.pick) {
      channel.pick.replaceChildren(...channel.playlist.map((track, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = track.title;
        return option;
      }));
      channel.pick.value = String(channel.index);
      channel.pick.addEventListener('change', () => selectTrack(channel, channel.pick.selectedIndex));
    }
    channel.stop?.setAttribute('aria-label', 'Pause ' + channel.label);
    channel.next?.setAttribute('aria-label', channel.name === 'music' ? 'Next music track' : 'Next Scripture reading');
    channel.start?.addEventListener('click', () => { void listenChannel(channel); });
    channel.stop?.addEventListener('click', () => {
      pauseChannel(channel);
      status('Listening paused. Choose Listen to continue where you left off.');
    });
    channel.volume?.addEventListener('input', () => {
      applyVolume(channel, channel.volume.value);
      saveSettings();
    });
    channel.mute?.addEventListener('click', () => {
      applyVolume(channel, channel.gain === 0 ? channel.restore : 0);
      saveSettings();
    });
    channel.next?.addEventListener('click', () => nextTrack(channel));
    channel.audio.addEventListener('play', () => {
      if (!channel.wanted || isQuiet()) pauseChannel(channel);
    });
    channel.audio.addEventListener('ended', () => {
      if (!channel.wanted || isQuiet()) return;
      // Local listening stays local until the visitor explicitly changes tracks.
      if (channel.index === 1) selectTrack(channel, 0);
      else nextTrack(channel);
    });
    channel.audio.addEventListener('error', () => {
      if (!channel.wanted) return;
      pauseChannel(channel);
      if (channel.now) channel.now.textContent = 'This recording could not load. Tap Listen to retry.';
      status('The recording is unavailable right now. Try Listen again or use the other channel.');
    });
  });
  if (oldDefaults) saveSettings();

  $('audioResetMix')?.addEventListener('click', () => {
    Object.values(channels).forEach(channel => applyVolume(channel, DEFAULT_MIX[channel.name]));
    saveSettings();
    status('Mix reset to 85% music and 35% Scripture.');
  });

  $('audioStartAll')?.addEventListener('click', () => {
    const active = Object.values(channels).some(channel => channel.wanted) || Boolean(window.__jcsFilmPlaying);
    if (active) pauseAll();
    else startAll();
  });
  $('audioStopAll')?.addEventListener('click', () => pauseAll());
  document.addEventListener('jcs:film-start', event => {
    companionPlaying = event.detail?.group === 'all';
    if (companionPlaying) return;
    Object.values(channels).forEach(pauseChannel);
    status('Worship audio paused while you watch the film.');
  });
  document.addEventListener('jcs:film-state', event => {
    if (!event.detail?.filmPlaying) companionPlaying = false;
    updateControls();
  });
  window.__jcsStartSacredMedia = startAll;
  window.__jcsSuspendSacredMedia = (reason = 'Media paused') => {
    pauseAll(reason + '. Choose Listen to resume.');
    document.dispatchEvent(new CustomEvent('jcs:pause-media'));
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) window.__jcsSuspendSacredMedia('Page hidden');
    else renderScriptureStreams(false);
  });
  window.addEventListener('pagehide', () => window.__jcsSuspendSacredMedia('Page closed'));
  // Keep the unified listening control stable while media is playing.
  updateControls();
  status('Play music and Scripture with a silent film, or listen to either part below.');

  const blessings = [
    'May every ledger entry remind you that Jesus Christ never changes.',
    'Walk in faith; let your stewardship be as transparent as this ledger.',
    'Jesus Christ Saves — let your digital steps confess His name.',
    'Let your giving be in the light, your hope in the Lord.',
    'Grace and truth remain greater than any market chart.'
  ];
  let blessingIndex = deterministicIndex(blessings.length,3);
  function rotateBlessing(){
    const element = $('dailyBlessing');
    if (!element) return;
    blessingIndex = (blessingIndex + 1) % blessings.length;
    element.textContent = blessings[blessingIndex];
  }
  rotateBlessing();
  window.setInterval(rotateBlessing,60000);

})();

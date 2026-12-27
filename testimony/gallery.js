(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const films = window.JCSFilms;
  const title = document.title;
  if (!films?.length) {
    $('#grid').textContent = 'The collection could not load. Refresh this page to try again.';
    $('#begin').disabled = $('#discover').disabled = true;
    return;
  }
  const topics = {scrolls:'Dead Sea Scrolls & origins',ethiopia:'Ethiopian Bible',print:'Road to the King James Bible',turin:'Shroud of Turin'};
  const cinema = $('#cinema'), video = $('#video'), atlas = $('#atlas'), query = $('#query');
  const node = (tag, name, text) => {
    const el = document.createElement(tag);
    if (name) el.className = name;
    if (text) el.textContent = text;
    return el;
  };
  const fold = v => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,'');
  const fields = films.map(f => fold([f.title, f.date, f.place, f.script, f.detail, f.credit, f.credit2, f.credit3, f.plate?.join(' '), topics[f.theme], f.theme==='print'?'KJV':''].join(' ')));
  let selected = 'all', visible = films, queue = films, current = 0, pin = 0, map, loading, serial = 0;
  const cards = films.map((f,i) => {
    const card = node('button','film');
    const picture = node('span','art');
    const img = node('img');
    img.loading = i < 4 ? 'eager':'lazy';
    img.alt = '';
    img.width = 432; img.height = 243;
    img.src = f.image;
    const badge = node('span','playDot');
    badge.innerHTML = '<svg aria-hidden="true"><use href="#play"/></svg>';
    picture.append(img,node('span','number',f.n),badge,node('span','clock','0:20'));
    if (f.plate) picture.append(node('span','archive','Archive image'));
    card.append(picture,node('span','when',f.date),node('span','cardTitle',f.title),node('span','place',f.place));
    card.setAttribute('aria-label','Play '+f.n+' · '+f.title+' · '+f.place+' · '+f.date);
    card.onclick = () => openFilm(f,visible);
    $('#places').add(new Option(f.n+' · '+f.title+' — '+f.place,i));
    return card;
  });
  $('#grid').replaceChildren(...cards);
  function filter() {
    const words = fold(query.value.trim()).split(/[^\p{L}\p{N}]+/u);
    visible = films.filter((f,i) => {
      const match = (selected==='all'||selected===f.theme||(selected==='archive'&&f.plate)) && words.every(w => !w || fields[i].split(/[^\p{L}\p{N}]+/u).some(term=>term.startsWith(w)));
      cards[i].hidden = !match;
      return match;
    });
    for(const b of document.querySelectorAll('[data-topic]')) b.setAttribute('aria-pressed', String(b.dataset.topic===selected));
    $('#summary').hidden = !query.value && selected==='all';
    $('#matches').textContent = visible.length ? visible.length+(visible.length===1?' film':' films') : 'No films match. Try a different word or subject.';
    $('#playFilter').hidden = !visible.length;
  }
  for (const b of document.querySelectorAll('[data-topic]')) b.onclick = () => { selected = b.dataset.topic;filter(); };
  query.oninput = filter;
  $('#clear').onclick = () => {query.value='';selected='all';filter();query.focus()};
  $('#playFilter').onclick = () => openFilm(visible[0],visible);
  $('#begin').onclick = () => openFilm(films[0],films);
  const note = msg => {$('#status').textContent = msg; $('#status').hidden = !msg};
  const page = hash => history.replaceState(null,'',location.pathname+location.search+hash);
  function sources(f){
    const parent = $('#links');parent.replaceChildren();
    const list=[[f.source,f.credit],[f.source2,f.credit2],[f.source3,f.credit3]];
    if(f.plate?.[2])list.push([f.plate[2],"Archive image · "+f.plate[1]]);
    for (const [url,credit] of list) if(url) {
      const anchor = node('a','',credit+' ↗');
      anchor.href = url;
      anchor.rel = 'noopener noreferrer'; anchor.target = '_blank';
      parent.append(anchor);
    }
  }
  let track;
  function captions(f){
    if(!window.VTTCue) return;
    if(!track) {track = video.addTextTrack('captions','English','en'); track.mode = 'showing';}
    const mode = track.mode;
    if(mode==='disabled') track.mode = 'hidden';
    for(const cue of Array.from(track.cues||[])) track.removeCue(cue);
    for(const [start,end,text] of f.cc) track.addCue(new VTTCue(start,end,text));
    track.mode = mode;
  }
  function openFilm(f,list=films,play=true) {
    if(!f)return;
    const ticket = ++serial;
    if(atlas.open)atlas.close();
    queue = list;current = queue.indexOf(f);
    if(!cinema.open) cinema.showModal();
    cinema.scrollTop=0;
    page('#'+f.id);document.title=f.title+' · JCS Testimonials';
    $('#filmIndex').textContent = f.n+' / 50   ·   '+topics[f.theme];
    $('#filmTitle').textContent=f.title;
    $('#words').textContent=f.script;
    $('#context').textContent=f.detail;
    $('#filmDate').textContent=f.date;
    $('#pin span').textContent=f.place;
    $('#pin').onclick = () => showMap(films.indexOf(f));
    $('#cinema .prev').disabled=current===0;
    $('#cinema .next').disabled=current>=queue.length-1;
    video.pause();
    note('');sources(f);
    $('.notes .caption').textContent=f.plate
      ? 'AI-illustrated scenes and narration. Archive image, '+f.plate[0]+' · '+f.plate[1]+' · Public domain.'
      : 'AI-illustrated scenes and narration. Follow the sources above to examine the record.';
    video.poster=f.image;
    video.src='./testimony/'+f.id+'.mp4';
    video.setAttribute('aria-label',f.title+' · English narration');
    video.load();
    captions(f);
    if(play)video.play().catch(e=>{
      if(ticket===serial && e.name!=='AbortError') note(e.name==='NotAllowedError'?'Press play to continue.':'Playback is unavailable. The transcript and sources are still here.');
    });
  }
  video.addEventListener('error',()=>{if(cinema.open && video.hasAttribute('src'))note('This film could not load. You can still read the transcript and sources.')});
  video.onplaying=()=>note('');
  video.onended=()=>{
    if(!cinema.open)return;
    if($('#auto').checked && queue[current+1]&&!document.hidden)openFilm(queue[current+1],queue);
    else if(current===queue.length-1)note('You reached the end of this selection.');
  };
  $('#cinema .prev').onclick = () => openFilm(queue[current-1],queue);
  $('#cinema .next').onclick = () => openFilm(queue[current+1],queue);
  function stop(){
    ++serial;video.pause();video.removeAttribute('src');video.load();
    document.title=title;page('');
  }
  cinema.onclose = () => {if(!cinema.open)stop()};
  for(const d of [cinema,atlas]){
    d.querySelector('.exit').onclick=()=>d.close();
    d.addEventListener('click',e=>{
      if(e.target!==d)return;
      const box=d.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)d.close();
    });
  }
  function locate(i,focus=true){
    if(!films[i])return;
    pin=i;
    const f=films[i];$('#places').value=String(i);
    $('#mapTitle').textContent=f.title;$('#mapDate').textContent=f.date;
    $('#mapPlace').textContent=f.place;
    $('#atlas .prev').disabled=i===0;$('#atlas .next').disabled=i===films.length-1;
    if(map && focus)map.focus(i,matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function showMap(i){
    if(cinema.open){video.pause();cinema.close()}
    atlas.showModal();atlas.scrollTop=0;
    locate(i??0,false);
    const init=()=>{
      if(!atlas.open)return;
      if(!map)map=window.createAtlas($('canvas'),films.map(f=>({...f,label:f.place})),id=>locate(id));
      map.setVisible(true);map.resize();
      map.focus(pin,true);
      if(i===undefined && pin===0)map.overview(true);
    };
    if(window.createAtlas)init();
    else if(!loading){
      loading=node('script');loading.src='./testimony/atlas.js';loading.onload=init;
      loading.onerror=()=>{loading=null;$('#mapNote').textContent='Map unavailable. Use the list to explore the films by location.'};
      document.head.append(loading);
    }
  }
  atlas.onclose = () => {if(!atlas.open)map?.setVisible(false)};
  $('#places').onchange=e=>locate(Number(e.target.value));
  $('#discover').onclick=()=>showMap();
  $('#mapWatch').onclick=()=>openFilm(films[pin]);
  $('#atlas .prev').onclick=()=>locate(pin-1);
  $('#atlas .next').onclick=()=>locate(pin+1);
  $('#near').onclick=()=>map?.zoom(1.75);
  $('#far').onclick=()=>map?.zoom(1/1.75);
  $('#world').onclick=()=>map?.overview(matchMedia('(prefers-reduced-motion: reduce)').matches);
  function linked(){
    const f=films.find(v=>location.hash==='#'+v.id);
    if(f)openFilm(f,films,false);
  }
  window.addEventListener('hashchange',linked);
  linked();
})();

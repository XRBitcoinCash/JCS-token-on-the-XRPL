/* Public, progressively enhanced views. Preserve the page's existing listeners and data. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const body = document.body;
  const bar = document.querySelector('.sj-bar'), menu = $('sj-menu'), tools = $('sj-tools');
  if (!bar || !menu || !tools) return;
  // Leave original navigation and the full document available if the style sheet failed.
  if (!getComputedStyle(body).getPropertyValue('--sj-card').trim()) return;
  const showMenu = (open, focus = false) => {
    tools.classList.toggle('sj-open', open);
    menu.setAttribute('aria-expanded', String(open));
    if (focus) menu.focus({preventScroll:true});
  };
  menu.addEventListener('click', () => showMenu(!tools.classList.contains('sj-open')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && tools.classList.contains('sj-open')) showMenu(false,true);
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) && (!tools.contains(e.target) || e.target.closest('a,#connectBtn,#disconnectBtn,#quietModeBtn,#exchangeFocusBtn'))) showMenu(false);
  });
  document.addEventListener('focusin', e => {
    // Let a pointer release on its intended target before collapsing the panel.
    if (e.target.matches(':focus-visible') && !tools.contains(e.target) && !menu.contains(e.target)) showMenu(false);
  });
  bar.hidden=false;
  body.classList.add('sj-ready');
  function readingView() {
    // Hide only secondary text, keeping consent, risk and account controls on the page.
    const name=body.dataset.sanctuary;
    const root=document.querySelector('main');
    const links={
      'verify':[['compose','Write a prayer'],['testimonies','Testimonies'],['audio','Music'],['map-pulse','Map pulse'],['verification-center','Verify'],['my-nfts','My profile'],['jcs-care-guide','Guide']],
      'connectwallet':[['connect','Connect'],['public-lookup','Public lookup'],['snapshot','Account'],['jcs-relationship','JCS trustline'],['account-controls','Authority'],['object-inventory','Assets'],['standards','Standards']],
      'metrics':[['community','Community'],['map-coverage','Map coverage'],['liquidity','Liquidity'],['capabilities','Ledger'],['evidence-export','Export']],
    }[name];
    if (root && links) {
      const linksNav=document.createElement('nav');
      linksNav.className='sj-jump';
      linksNav.setAttribute('aria-label','On this page');
      for (const [id,text] of links) {
        if (!$(id)) continue;
        const a=document.createElement('a');
        a.href='#'+id;
        a.textContent=text;
        linksNav.append(a);
      }
      root.prepend(linksNav);
    }
    if(root) {
      const back=document.createElement('a');
      back.className='sj-back';
      back.href='#top';
      back.textContent='↑ Top';
      const sync=()=>{back.hidden=scrollY<760;};
      sync();
      window.addEventListener('scroll',sync,{passive:true});
      body.append(back);
    }
    const rule={
      'about-jcs':'.section-card:not(.safety-card)',
      'privacy':'.policy-card[id]:not(#high-risk):not(#contact):not(#rights)',
      'terms':'.policy-section:not(.always-visible)',
      'security':'.policy-section:not(#contact):not(#report):not(#contact-final)',
      'connectwallet':'#standards',
      'verify':'#audio,#map-pulse,#jcs-care-guide',
    }[name];
    if (!rule || !root) return;
    const panels=[];
    for(const section of Array.from(root.children)){
      if (!section.matches(rule) || section.matches('.always-visible')) continue;
      if (name!=='verify' && section.querySelector('input,select,textarea,form,[role=alert],.warning')) continue;
      if (!['verify','about-jcs'].includes(name) && section.querySelector('button')) continue;
      const title=section.querySelector('h2');
      if(!title) continue;
      const group=document.createElement('details');
      group.className='sj-chapter';
      const summary=document.createElement('summary');
      summary.textContent=title.textContent.trim().replace(/\s+/g,' ');
      section.before(group);
      group.append(summary,section);
      if (name==='verify' && section.id==='audio') {
        group.addEventListener('toggle',()=>{
          if(!group.open && ['musicAudio','readingAudio'].some(id=>!$(id)?.paused)) $('audioMuteAll')?.click();
        });
        for(const id of ['musicAudio','readingAudio']) $(id)?.addEventListener('play',()=>{group.open=true;});
      }
      panels.push(group);
    }
    if(!panels.length) return;
    if(panels.length>1 && name!=='verify') {
      const toggle=document.createElement('button');
      toggle.className='sj-expand';
      toggle.type='button';
      const sync=()=>{toggle.textContent=panels.every(d=>d.open)?'Collapse sections':'Expand all sections';};
      toggle.addEventListener('click',()=>{
        const expand=!panels.every(d=>d.open);
        for (const d of panels) d.open=expand;
        sync();
      });
      panels.forEach(d=>d.addEventListener('toggle',sync));
      panels[0].before(toggle);
      sync();
    }
    function reveal(){
      const target=$(location.hash.slice(1));
      if(!target)return;
      const chapter=target.closest('.sj-chapter') || (target.matches('.anchor-alias') && target.nextElementSibling?.closest('.sj-chapter'));
      if(!chapter)return;
      chapter.open=true;
      requestAnimationFrame(()=>chapter.scrollIntoView({behavior:'instant',block:'start'}));
    }
    reveal();
    window.addEventListener('hashchange',reveal);
    root.addEventListener('click',e=>{
      const anchor=e.target.closest('a');
      const dst=anchor?.hash && $(anchor.hash.slice(1));
      const fold=dst && dst.closest('.sj-chapter');
      if(fold) fold.open=true;
      if(location.hash && anchor?.hash===location.hash) reveal();
    });
    let folded=[];
    window.addEventListener('beforeprint',()=>{folded=panels.filter(d=>!d.open);folded.forEach(d=>d.open=true);});
    window.addEventListener('afterprint',()=>{folded.forEach(d=>d.open=false);folded=[];});
  }
  if (body.dataset.sanctuary !== 'index') {
    readingView();
    return;
  }


  const main=$('main-content'), mode=$('sj-mode'), pages = new Map();
  const groups = {
    home:'#jcs-home,#sj-pulse,.sj-tiles,.jcs-chronicle',
    audio:'#audio', scripture:'#scripture', films:'#sacred-film',
    garden:'#fellowship', community:'#community', watch:'#jcs-world-watch',
    help:'#faq', metrics:'#sj-dashboard,#metrics,#dex-metrics,#integrity-desk,.jcs-fineprint',
    trade:'#sj-wallet,.jcs-module-section:not(#dex-metrics),.activity-drawer'
  };
  for (const [key,selector] of Object.entries(groups)) {
    for (const section of main.children) if(section.matches(selector)) pages.set(section,key);
  }
  const group = node => {
    while(node && node!==main) {
      if (pages.has(node)) return pages.get(node);
      node=node.parentElement;
    }
    return null;
  };
  const aliases = {garden:'fellowship',music:'audio',films:'sacred-film',home:'jcs-home',wallet:'sj-wallet',exchange:'trade'};
  let current;
  const mini=$('sj-listening');
  const players=[$('musicAudio'),$('readingAudio')];
  function showListening() {
    const active=players.filter(el=>!el.paused && !el.ended);
    mini.hidden=!active.length || current==='audio';
    mini.querySelector('span').textContent=active.map(el=>{
      const id=el.id==='musicAudio'?'musicPick':'readingPick';
      return $(id).selectedOptions[0]?.textContent;
    }).filter(Boolean).join('  /  ');
  }
  for (const el of players) for(const event of ['playing','pause','ended','error']) el.addEventListener(event,showListening);
  mini.querySelector('button').addEventListener('click',()=>{
    window.__jcsSuspendSacredMedia?.('Audio paused');
    showListening();
  });
  function render(scroll=false) {
    const hash=location.hash.slice(1);
    const node=$(Object.prototype.hasOwnProperty.call(aliases,hash)? aliases[hash] : hash);
    const quiet=body.classList.contains('quiet-mode'), exchange=body.classList.contains('exchange-focus');
    const page=exchange && (node?.id==='jcs-home'||hash==='top') ? 'trade' : group(node) || (hash && current && hash!=='top' ? current : exchange?'trade':'home');
    const market=['metrics','trade'].includes(page);
    const blocked=quiet && market || exchange && !market && page!=='help';
    if (current && (current!==page || blocked)) {
      if (current==='films' || market || blocked || quiet || page==='films') {
        window.__jcsSuspendSacredMedia?.('Media paused');
      } else if(current==='audio') {
        // The music can accompany a reflection. Keep the film on its own screen.
        $('passionVideo').pause();
        window.__jcsPauseFilm?.('Film paused');
      }
    }
    current=page;
    showListening();
    for(const [section,id] of pages) section.toggleAttribute('data-sj-off',id!==page || blocked);
    $('sj-tools-nav').hidden=!market || blocked;
    mode.hidden=!blocked && !(quiet && (page==='audio'||page==='home'));
    mode.querySelector('p').textContent=quiet ? 'Quiet mode pauses media and hides market tools.' : 'Exchange focus hides prayer, films and fellowship.';
    for(const link of bar.querySelectorAll('nav a, .sj-brand')) {
      const key=group($(link.hash.slice(1)));
      if (page===key && !blocked) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    for(const link of $('primaryNav')?.querySelectorAll('a')||[]) {
      if (link.hash && group($(link.hash.slice(1)))===page) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    if(!scroll || hash==='main-content') return;
    requestAnimationFrame(()=>{
      if (!blocked && node && group(node)) {
        const detail=node.closest('details');
        if(detail) detail.open=true;
        if(hash==='integrity-desk') node.querySelector('details').open=true;
        if (['trade','open-orders','integrity-desk','privatePrayerJournal','passionLicense','dex-metrics'].includes(hash) ||
          (!pages.has(node) && !['prayer','fellowship-title'].includes(hash))) {
          node.scrollIntoView({block:'start',behavior:'instant'});
          if (hash==='privatePrayerJournal') node.focus({preventScroll:true});
          return;
        }
      }
      main.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    });
  }
  mode.querySelector('button').addEventListener('click',()=>{
    if (body.classList.contains('exchange-focus')) $('exchangeFocusBtn')?.click();
    if (body.classList.contains('quiet-mode')) $('quietModeBtn')?.click();
    render(true);
  });
  window.addEventListener('hashchange',()=>render(true));
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if (a && a.hash===location.hash && group($(a.hash.slice(1)))) {
      e.preventDefault();
      render(true);
    }
  });
  new MutationObserver(()=>render()).observe(body,{attributes:true,attributeFilter:['class']});
  render(Boolean(location.hash));
  window.addEventListener('load',()=>{
    if(!['audio','fellowship','garden','scripture','sacred-film','jcs-home','metrics','community','faq','jcs-world-watch'].includes(location.hash.slice(1)))return;
    if (location.hash==='#metrics' || window.scrollY<=main.offsetTop+10) window.scrollTo({top:0,behavior:'instant'});
  },{once:true});

  // The dashboard owns all market calculations and error states.
  for (const [id,source] of [['sj-price','homeMarketPrice'],['sj-pool','homeAmmState'],['sj-ledger','homeLedgerState'],['sj-refresh','jcsMarketRetry']]) {
    const el=$(id), ref=$(source);
    if(!el || !ref) continue;
    const sync=()=>{
      el.textContent=ref.textContent.trim()||'—';
      if(id==='sj-refresh') el.disabled=ref.disabled;
    };
    new MutationObserver(sync).observe(ref,{childList:true,subtree:true,characterData:true,attributeFilter:['disabled']});
    sync();
  }
  $('sj-refresh').addEventListener('click',()=>$('jcsMarketRetry').click());

  // Captions follow actual playback time, including pauses and track changes.
  const readings={"23": [{"start": 0.7, "end": 2.4, "text": "A Psalm of David."}, {"start": 3.4, "end": 7.6, "text": "The LORD is my shepherd; I shall not want."}, {"start": 8.5, "end": 16.4, "text": "He maketh me to lie down in green pastures: he leadeth me beside the still waters."}, {"start": 17.2, "end": 25.4, "text": "He restoreth my soul: he leadeth me in the paths of righteousness for his name’s sake."}, {"start": 26.4, "end": 41.2, "text": "Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me."}, {"start": 42.1, "end": 53.5, "text": "Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over."}, {"start": 54.4, "end": 66.5, "text": "Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever."}], "121": [{"start": 0.7, "end": 2.6, "text": "A Song of degrees."}, {"start": 3.6, "end": 10.4, "text": "I will lift up mine eyes unto the hills, from whence cometh my help."}, {"start": 11.2, "end": 16.4, "text": "My help cometh from the LORD, which made heaven and earth."}, {"start": 17.3, "end": 24.8, "text": "He will not suffer thy foot to be moved: he that keepeth thee will not slumber."}, {"start": 25.6, "end": 30.7, "text": "Behold, he that keepeth Israel shall neither slumber nor sleep."}, {"start": 31.6, "end": 38.2, "text": "The LORD is thy keeper: the LORD is thy shade upon thy right hand."}, {"start": 39, "end": 45.1, "text": "The sun shall not smite thee by day, nor the moon by night."}, {"start": 46.1, "end": 52.4, "text": "The LORD shall preserve thee from all evil: he shall preserve thy soul."}, {"start": 53.3, "end": 62.8, "text": "The LORD shall preserve thy going out and thy coming in from this time forth, and even for evermore."}]};
  const voice=$('readingAudio'), pick=$('readingPick'), line=$('sj-verse'), transcript=$('sj-transcript');
  let lastPsalm, lastLine;
  function captions() {
    const psalm=['23','121'][pick.selectedIndex];
    const verses=readings[psalm];
    line.parentElement.hidden=!verses;
    if(!verses){lastPsalm=null;return;}
    const src=voice.getAttribute('src')||'';
    const time=src.replace('-soft.mp3','.mp3').endsWith('psalm-'+psalm+'.mp3')? voice.currentTime:0;
    let index=0;
    for (let i=0;i<verses.length;i++) if (time>=verses[i].start) index=i;
    if (psalm!==lastPsalm) {
      $('sj-reading-title').textContent='Psalm '+psalm+' · KJV';
      transcript.replaceChildren(...verses.map(v=>{const p=document.createElement('p');p.textContent=v.text;return p;}));
      lastPsalm=psalm;lastLine=-1;
    }
    if (lastLine!==index) {
      line.textContent=verses[index].text;
      Array.from(transcript.children).forEach((p,i)=>p.classList.toggle('sj-current',i===index));
      lastLine=index;
    }
  }
  for(const e of ['timeupdate','loadedmetadata','play','ended','emptied']) voice.addEventListener(e,captions);
  pick.addEventListener('change',()=>queueMicrotask(captions));
  $('readingNext').addEventListener('click',()=>queueMicrotask(captions));
  window.addEventListener('load',captions);
  new MutationObserver(captions).observe(pick,{childList:true});
  captions();
})();

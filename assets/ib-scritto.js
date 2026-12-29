/* All answers stay on paper. Only study state is kept in this browser. */
(() => {
  'use strict';
  const page = document.querySelector('main.ib');
  if (!page) return;
  const one = (selector, root=page) => root.querySelector(selector);
  const all = (selector, root=page) => Array.from(root.querySelectorAll(selector));
  const prefix = 'gideon:ib:written:2027:v1:';
  let canStore = true;
  try {
    localStorage.setItem(prefix+'test','1');
    localStorage.removeItem(prefix+'test');
  } catch (_) { canStore = false; }
  const read = key => {
    try { return JSON.parse(localStorage.getItem(prefix+key)); } catch (_) { return null; }
  };
  const save = (key, value) => {
    if (canStore) {
      try { localStorage.setItem(prefix+key,JSON.stringify(value)); }
      catch (_) { canStore = false; }
    }
  };

  function followHash() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !page.contains(target)) return;
    const details = target.closest('details');
    if (details) {
      details.open = true;
      requestAnimationFrame(() => { details.scrollIntoView({block:'start'}); });
    }
  }
  window.addEventListener('hashchange',followHash);
  page.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if (a && a.hash === location.hash) followHash();
  });
  const units=all('[data-done]');
  if (units.length) {
    const message = one('[data-storage]');
    const refresh = () => {
      const completed = units.filter(c=>c.checked).map(c=>c.dataset.done);
      units.forEach(c=>c.closest('article').classList.toggle('is-done',c.checked));
      one('progress').value=completed.length;
      one('[data-progress]').textContent=completed.length+' di '+units.length;
      const next = units.find(c=>!c.checked);
      const start = one('#ib-start');
      start.href = next ? '#blocco-'+next.dataset.done : '#richiamo';
      start.textContent = !next ? 'Prova il richiamo →' :
        (completed.length ? 'Riprendi dal ' : 'Inizia dal blocco ')+next.dataset.done.padStart(2,'0')+' →';
      if (!canStore) message.textContent='Salvataggio locale non disponibile. Le spunte valgono per la pagina aperta.';
      return completed;
    };
    const previous=read('units');
    for (const c of units) {
      c.parentElement.hidden=false;
      c.checked=Array.isArray(previous) && previous.includes(c.dataset.done);
      c.addEventListener('change',()=> { save('units',refresh()); if (!canStore) refresh(); });
    }
    one('.ib-progress').hidden=false;
    message.hidden=false;
    refresh();
    const buttons=all('[data-set-duty]');
    one('.ib-choice').hidden=false;
    for (const b of buttons) b.addEventListener('click',()=>{
      buttons.forEach(el=>el.setAttribute('aria-pressed',String(b===el)));
      all('[data-duty]').forEach(f=>{f.hidden=f.dataset.duty!==b.dataset.setDuty;});
    });
  }

  const cards=all('.ib-card');
  if (cards.length) {
    const count=one('[data-count-cards]'), rate=one('[data-rate]'), result=one('[data-round]');
    one('.ib-deck-controls').hidden=false;
    let queue=[], misses=[], total=0, pos=0;
    function shuffle(list) {
      const arr=list.slice();
      for (let i=arr.length-1;i>0;--i) {
        const j=Math.floor(Math.random()*(i+1));
        [arr[i],arr[j]]=[arr[j],arr[i]];
      }
      return arr;
    }
    function show(focus=false) {
      cards.forEach(c=>{ c.open=false; c.hidden=c!==queue[pos]; });
      rate.hidden=true;
      result.hidden=true;
      if (pos===total) {
        count.textContent='Giro completato';
        result.hidden=false;
        const known=total-misses.length;
        result.textContent=known+(known===1?' risposta ricordata su ':' risposte ricordate su ')+total+'. ';
        if (misses.length) {
          const btn=document.createElement('button');
          btn.type='button';btn.className='btn ghost';btn.textContent='Riprova le difficili ('+misses.length+')';
          btn.addEventListener('click',()=>start(misses.slice(),true));
          result.append(btn);
          btn.focus({preventScroll:true});
        } else {
          result.append('Riprova domani senza aiuti.');
          one('[data-four]').focus({preventScroll:true});
        }
      } else {
        count.textContent='Domanda '+(pos+1)+' di '+total;
        if(focus) one('summary',queue[pos]).focus({preventScroll:true});
      }
    }
    function start(selected,focus) {
      queue=selected; misses=[]; total=queue.length; pos=0;
      show(focus);
    }
    cards.forEach(card=>card.addEventListener('toggle',()=>{
      if(queue[pos]===card) rate.hidden=!card.open;
    }));
    one('[data-four]').addEventListener('click',()=>start(['1','2','3','4'].map(lo=>shuffle(cards.filter(c=>c.dataset.lo===lo))[0]),true));
    one('[data-all]').addEventListener('click',()=>start(shuffle(cards),true));
    function next(again) {
      if (!queue[pos] || !queue[pos].open) return;
      if (again) misses.push(queue[pos]);
      pos+=1;
      show(true);
    }
    one('[data-later]').addEventListener('click',()=>next(true));
    one('[data-got]').addEventListener('click',()=>next(false));
    start(cards,false);
  }

  const clock=one('[data-time]');
  if (clock) {
    const duration=Number(clock.dataset.time)*60000;
    let end=0, left=duration, interval=0;
    const play=one('[data-start]'), state=one('[data-clock-state]'), controls=one('[data-clock-buttons]');
    const confirm=one('[data-confirm]'), carry=one('[data-carry]'), remaining=one('[data-remaining]');
    const topbar=document.querySelector('.topbar');
    if(topbar) {
      const offset=()=>{
        // On small screens the Gideon header scrolls out of view.
        const pinned=['sticky','fixed'].includes(getComputedStyle(topbar).position);
        const height=pinned ? Math.ceil(topbar.getBoundingClientRect().height) : 0;
        page.style.setProperty('--ib-offset',height+'px');
      };
      offset();
      if('ResizeObserver' in window) new ResizeObserver(offset).observe(topbar);
      window.addEventListener('resize',offset);
    }
    const labels = () => {
      play.textContent=end ? 'Pausa' : left===0 ? 'Tempo finito' : left<duration ? 'Riprendi' : 'Avvia 120 min';
      play.disabled=left===0;
      carry.hidden=!end && left===duration;
      one('[data-remain]').textContent=end?'Tempo rimasto':left===0?'Tempo finito':'In pausa';
      one('[data-reset]').disabled=!end && left===duration;
      const text=end?'Timer in corso':left===0?'Tempo esaurito. Ferma la scrittura.':left<duration?'In pausa':'Pronto a iniziare';
      state.textContent=text+(!canStore?' · Il timer non si conserva alla chiusura.':'');
    };
    const persist=()=>save('timer',{end,left});
    function draw() {
      if(end) {
        left=Math.max(0,Math.min(duration,end-Date.now()));
        if(left===0) {
          end=0;
          clearInterval(interval);
          persist();
          labels();
        }
      }
      const s=Math.ceil(left/1000);
      clock.value=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
      if(remaining.textContent!==clock.value) remaining.textContent=clock.value;
      document.title=(end?clock.value+' · ':'')+'Simulazione · International Business — Gideon Study Hub';
    }
    function run() {
      clearInterval(interval);
      draw();
      if(end) interval=setInterval(draw,250);
      labels();
    }
    function restore() {
      const last=read('timer');
      if(last && Number.isFinite(last.left) && last.left>=0 && last.left<=duration &&
          Number.isFinite(last.end) && last.end>=0 && last.end<=Date.now()+duration) {
        left=last.left;
        end=last.end;
      }
      run();
    }
    function pause() {
      if(!end) return;
      draw(); end=0;
      persist();run();
    }
    play.addEventListener('click',()=>{
      if(end) return pause();
      if(!left) return;
      end=Date.now()+left;
      persist();run();
    });
    function requestReset(asking) {
      controls.hidden=asking;
      confirm.hidden=!asking;
      (asking?one('[data-cancel]'):play.disabled?one('[data-reset]'):play).focus({preventScroll:true});
    }
    one('[data-reset]').addEventListener('click',()=>requestReset(true));
    one('[data-cancel]').addEventListener('click',()=>requestReset(false));
    one('[data-restart]').addEventListener('click',()=>{
      end=0;left=duration;
      persist();run();requestReset(false);
    });
    one('#ib-finish').addEventListener('click',pause);
    document.addEventListener('visibilitychange',draw);
    window.addEventListener('storage',e=>{ if(e.key===prefix+'timer')restore(); });
    window.addEventListener('pageshow',e=>{if(e.persisted && canStore)restore();});
    controls.hidden=false;
    restore();
    if (typeof window.print==='function') {
      one('[data-print]').hidden=false;
      one('[data-print]').addEventListener('click',()=>window.print());
    }
  }

  const marks=all('[data-mark]');
  if (marks.length) {
    const clear=one('[data-clear]'), keep=one('[data-keep]');
    const questions=all('[data-question]');
    const totals=one('[data-score-state]'), storage=one('[data-score-storage]');
    const score=el=>all('[data-mark]:checked',el).reduce((s,c)=>s+Number(c.value),0);
    function review() {
      one('[data-score]').value=score(page);
      const parts=all('.ib-mark-section');
      const points=parts.map(part=>score(part));
      points.forEach((v,i)=>{
        const output=one('[data-lo-score="'+(i+1)+'"]');
        output.textContent=v+'/25';
        one('progress',output.parentElement).value=v;
      });
      const full=questions.filter(q=>score(q)===Number(q.dataset.max));
      questions.forEach(q=>one('[data-subtotal]',q).textContent=score(q)+' / '+q.dataset.max);
      clear.hidden=!marks.some(c=>c.checked);
      totals.textContent=full.length+(full.length===1?' risposta':' risposte')+' a punteggio pieno su 12.';
      storage.textContent=canStore?'Le spunte della simulazione sono salvate solo in questo browser.':'Salvataggio locale non disponibile. Ricopia il punteggio sul foglio prima di uscire.';
      const advice=one('[data-advice]');
      advice.hidden=clear.hidden;
      if(!clear.hidden) {
        const weakest=points.indexOf(Math.min(...points));
        advice.textContent=full.length===12?'Hai coperto tutti i criteri. Riprova a spiegarli senza il modello.':'Dopo la correzione completa, torna alla sezione con meno punti. ';
        if(full.length!==12){
          const a=document.createElement('a');
          a.href='#lo-'+(weakest+1);a.textContent='Rivedi LO'+(weakest+1)+' →';
          advice.append(a);
        }
      }
    }
    function resetUI() {clear.textContent='Azzera i punti'; keep.hidden=true;}
    function commit() {
      save('checks',marks.filter(c=>c.checked).map(c=>c.dataset.mark));
      resetUI();review();
    }
    const last=read('checks');
    for (const checkbox of marks) {
      checkbox.checked=Array.isArray(last) && last.includes(checkbox.dataset.mark);
      checkbox.addEventListener('change',commit);
    }
    clear.addEventListener('click',()=>{
      if(keep.hidden) {
        clear.textContent='Conferma azzeramento'; keep.hidden=false;
        keep.focus({preventScroll:true});
      } else {
        marks.forEach(c=>c.checked=false);
        commit();
      }
    });
    keep.addEventListener('click',()=>{resetUI();clear.focus({preventScroll:true});});
    review();
  }
  followHash();
})();

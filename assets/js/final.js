/* Luerist Image Studio — "Final" check for new images.
   Images already in the studio are fine as they are. Every new upload or crop shows "Needs final" until
   one of LS.FINALIZERS (Arnav / Adarsh) confirms it is resized to spec and quality-enhanced. */
(function (LS) {
  'use strict';
  const S = LS.store, esc = LS.esc, I = LS.ICON;
  const WHO_KEY = 'lis-finalizer';
  const getWho = () => { try { return localStorage.getItem(WHO_KEY) || ''; } catch (e) { return ''; } };
  const setWho = v => { try { localStorage.setItem(WHO_KEY, v); } catch (e) { } };
  const when = iso => { try { return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };

  LS.openFinal = function (sid) {
    const info = LS.slotInfo(sid); const img = S.active(sid);
    if (!info || !img) return;
    const sp = LS.SPECS[info.spec]; const chk = LS.check(info.spec, img); const fs = LS.finalState(img);
    const places = Object.keys(S.state.slots).filter(k => S.state.slots[k].c.includes(img.id)).length;
    let who = getWho();
    const m = document.getElementById('modal');
    const head = '<div class="fm-img"><img src="' + img.url + '" alt=""><div><b>' + esc(info.group.title) + '</b><span>' + (info.group.fixed ? '' : (info.index + 1) + '. ') + esc(info.label) + '</span>' +
      '<span class="fm-sz"><i class="fm-lv ' + chk.level + '"></i>' + chk.dims + ' <small>· spec ' + sp.rec[0] + ' × ' + sp.rec[1] + '</small></span></div></div>';
    let body;
    if (fs === 'final') {
      body = '<h3>Final image</h3>' + head +
        '<p class="fm-done">' + I.final + ' Marked final by <b>' + esc(img.final.by) + '</b>' + (img.final.at ? ' · ' + esc(when(img.final.at)) : '') + ' — resized &amp; quality enhanced.</p>' +
        '<div class="md-f"><button data-f="unmark">Remove final mark</button><button class="pri" data-f="close">Done</button></div>';
    } else {
      const names = LS.FINALIZERS.slice(); if (who && !names.includes(who)) names.push(who);
      body = '<h3>Mark as final</h3>' + head +
        (chk.level !== 'good' ? '<p class="md-warn">Not at the spec yet — ' + esc(chk.msgs[0] || '') + '. Fix it with <b>Crop &amp; zoom</b> or upload the enhanced file first, or mark it anyway.</p>' : '') +
        '<label class="md-ck"><input type="checkbox" data-k="r"> Resized to the exact size (' + sp.rec[0] + ' × ' + sp.rec[1] + ')</label>' +
        '<label class="md-ck"><input type="checkbox" data-k="q"> Quality enhanced — sharp, clean, colour-corrected</label>' +
        '<div class="fm-who"><span>Marked by</span>' + names.map(n => '<button data-who="' + esc(n) + '" class="' + (n === who ? 'on' : '') + '">' + esc(n) + '</button>').join('') +
        '<input class="fm-other" placeholder="Someone else" maxlength="40" aria-label="Other name"></div>' +
        (places > 1 ? '<p class="fm-note">This image is used in ' + places + ' places — all of them become final.</p>' : '') +
        '<div class="md-f"><button data-f="close">Cancel</button><button class="pri" data-f="mark" disabled>' + I.final + (chk.level !== 'good' ? ' Mark final anyway' : ' Mark final') + '</button></div>';
    }
    m.innerHTML = '<div class="md-bg" data-f="close"></div><div class="md fm">' + body + '</div>';
    m.classList.add('open');
    const markBtn = m.querySelector('[data-f=mark]'), other = m.querySelector('.fm-other');
    const ready = () => { if (!markBtn) return; const ok = m.querySelectorAll('[data-k]:checked').length === 2 && !!who; markBtn.disabled = !ok; return ok; };
    const close = () => { document.removeEventListener('keydown', key); m.onclick = null; m.onchange = null; m.classList.remove('open'); m.innerHTML = ''; };
    const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'Enter' && ready() && !e.target.closest('button')) mark(); };
    function mark() {
      setWho(who); S.setFinal(img.id, who); S.commit(); close();
      const left = LS.allVisibleSlots().filter(x => LS.finalState(S.active(x.id)) === 'pending').length;
      LS.toast(I.final + ' Marked final by <b>' + esc(who) + '</b>' + (left ? ' · ' + left + ' still need final' : ' · nothing left to finalise'), 'good', 3000);
    }
    m.onchange = e => { if (e.target.matches('[data-k]')) ready(); };
    if (other) other.addEventListener('input', () => { who = other.value.trim(); m.querySelectorAll('[data-who]').forEach(b => b.classList.remove('on')); ready(); });
    m.onclick = e => {
      const b = e.target.closest('[data-f],[data-who]'); if (!b) return;
      if (b.dataset.who) { who = b.dataset.who; if (other) other.value = ''; m.querySelectorAll('[data-who]').forEach(x => x.classList.toggle('on', x === b)); ready(); }
      else if (b.dataset.f === 'close') close();
      else if (b.dataset.f === 'mark' && ready()) mark();
      else if (b.dataset.f === 'unmark') { S.setFinal(img.id, null); S.commit(); close(); LS.toast('Final mark removed — this image needs final again'); }
    };
    document.addEventListener('keydown', key);
    ready();
  };
})(window.LS);

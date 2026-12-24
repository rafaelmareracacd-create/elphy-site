// Vale em todas as páginas: datas que ligam e desligam sozinhas, matrícula, e a manchete que troca quando vence.
(function () {
  'use strict';
  var E = window.Elphy = {};
  var teste = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('hoje');
  E.agora = teste ? Date.parse(teste + 'T12:00:00-03:00') : Date.now();
  /** "AAAA-MM-DD" de hoje em Brasília */
  E.hoje = new Date(E.agora - 108e5).toISOString().slice(0, 10);
  /** instante em que a data deixa de valer (fim do dia em Brasília, ou a hora escrita) */
  E.fimDe = function (iso) { return iso.length > 10 ? Date.parse(iso) : Date.parse(iso + 'T00:00:00-03:00') + 864e5; };
  E.vale = function (ate, depois) { return (!ate || E.agora < E.fimDe(ate)) && (!depois || E.agora >= E.fimDe(depois)); };
  /** guarda no próprio aparelho; se o navegador não deixar, vale só enquanto a página está aberta */
  var mem = {};
  E.le = function (k, padrao) { try { if (mem[k]) return JSON.parse(mem[k]); var v = localStorage.getItem('elphy.' + k); return v === null ? padrao : JSON.parse(v); } catch (e) { return padrao; } };
  E.grava = function (k, v) { try { localStorage.setItem('elphy.' + k, JSON.stringify(v)); mem[k] = null; return true; } catch (e) { mem[k] = JSON.stringify(v); return false; } };
  E.esquece = function () { mem = {}; try { Object.keys(localStorage).filter(function (k) { return k.indexOf('elphy.') === 0; }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* sem armazenamento */ } };
  var $$ = E.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  E.arruma = function (raiz) {
    $$('[data-ate],[data-depois]', raiz).forEach(function (e) { e.hidden = !E.vale(e.getAttribute('data-ate'), e.getAttribute('data-depois')); });
    $$('[data-prazo]', raiz).forEach(function (e) { var perto = (E.fimDe(e.getAttribute('data-prazo')) - E.agora) / 864e5 <= 14; e.classList.toggle('perto', perto); e.classList.toggle('longe', !perto); });
    $$('[data-lista]', raiz).forEach(function (l) {
      var lim = +l.getAttribute('data-limite') || 0, k = 0;
      Array.prototype.forEach.call(l.children, function (e) { var ate = e.getAttribute('data-ate'), ok = E.vale(ate, e.getAttribute('data-depois')); if (ok) k++; e.hidden = !ok || (lim > 0 && k > lim); });
      l.setAttribute('data-valem', k);
    });
    // data-se-tem="id": aparece se a lista tem alguém. data-se-vazio="id": o contrário. data-se-mais="id": tem mais do que mostra. data-conta="id": o número
    var n = function (id) { var l = document.getElementById(id); return l ? +l.getAttribute('data-valem') : 0; };
    $$('[data-se-tem]', raiz).forEach(function (e) { e.hidden = !n(e.getAttribute('data-se-tem')); });
    $$('[data-se-vazio]', raiz).forEach(function (e) { e.hidden = !!n(e.getAttribute('data-se-vazio')); });
    $$('[data-se-mais]', raiz).forEach(function (e) { var l = document.getElementById(e.getAttribute('data-se-mais')); e.hidden = !(l && +l.getAttribute('data-valem') > +l.getAttribute('data-limite')); });
    $$('[data-conta]', raiz).forEach(function (e) { e.textContent = n(e.getAttribute('data-conta')); });
    $$('[data-noticias]', raiz).forEach(function (b) {
      var ls = $$('[data-not]', b), temM = !!b.querySelector('[data-manchete]');
      var valem = function (e) { return E.agora < E.fimDe(e.getAttribute('data-vence')); };
      var m = temM ? ls.filter(valem)[0] : null, id = m && m.getAttribute('data-not');
      $$('[data-manchete]', b).forEach(function (e) { e.hidden = e.getAttribute('data-manchete') !== id; });
      ls.forEach(function (e) { e.hidden = e === m || (e.hasAttribute('data-some') && !valem(e)); });
      b.classList.toggle('so-velhas', temM && !m);
    });
    // matrícula no curso da CNH
    var matr = E.le('matricula', []).indexOf('cnh') >= 0;
    $$('[data-matr]', raiz).forEach(function (e) { e.hidden = (e.getAttribute('data-matr') === 'sim') !== matr; });
  };
  E.matricula = function (curso, sim) { var m = E.le('matricula', []).filter(function (x) { return x !== curso; }); if (sim) m.push(curso); var ok = E.grava('matricula', m); E.arruma(); $$('[data-nao-guarda]').forEach(function (e) { e.hidden = ok; }); };
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-matricular]');
    if (b) { E.matricula(b.getAttribute('data-matricular'), true); var r = document.querySelector('[data-matr="sim"] [tabindex="-1"]'); if (r) r.focus(); }
  });
  // a aba aberta sempre à vista
  $$('.fita-rola').forEach(function (f) { var a = f.querySelector('[aria-current],[aria-pressed=true]'); if (a && a.offsetLeft + a.offsetWidth > f.clientWidth) f.scrollLeft = a.offsetLeft - f.clientWidth / 2 + a.offsetWidth / 2; });
  // em modo de teste, a data escolhida acompanha os links
  if (teste) document.addEventListener('click', function (ev) { var a = ev.target.closest('a[href^="/"]'); if (a) { var u = new URL(a.href); u.searchParams.set('hoje', teste); a.href = u.pathname + u.search + u.hash; } });
  E.arruma();
  // quem volta à aba no dia seguinte vê as datas do dia
  if (!teste) document.addEventListener('visibilitychange', function () { if (document.hidden) return; E.agora = Date.now(); E.hoje = new Date(E.agora - 108e5).toISOString().slice(0, 10); E.arruma(); });
}());

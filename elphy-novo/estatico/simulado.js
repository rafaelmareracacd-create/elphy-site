// Simulado da CNH (/cnh/simulado/). Sorteio, correção e validação vêm da página antiga (mesma lógica).
// Guarda tudo em Elphy.grava('simulado', {v, a, atual, ultimo}). Sem cadastro, nada sai do aparelho.
(function () {
  'use strict';
  var E = window.Elphy, D = document;
  var elBanco = D.getElementById('sim-banco'), cheia = D.getElementById('sim-cheia');
  if (!E || !elBanco || !cheia) return;

  var B = JSON.parse(elBanco.textContent).questoes;
  var TOTAL = Math.min(30, B.length), PASSA = TOTAL < 30 ? Math.ceil(TOTAL * 20 / 30) : 20;
  var POR = {};
  B.forEach(function (q) { POR[q.id] = q; });
  var SITE = 'https://elphy.com.br/cnh/simulado/';

  /* ---------- lógica (da página antiga) ---------- */
  function embaralha(lista, rnd) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function cotas(contagens, total) {
    var soma = 0, i;
    for (i = 0; i < contagens.length; i++) soma += contagens[i];
    if (total >= soma) return contagens.slice();
    var base = [], resto = [], usado = 0;
    for (i = 0; i < contagens.length; i++) {
      var x = total * contagens[i] / soma;
      base.push(Math.floor(x)); resto.push({ i: i, r: x - Math.floor(x) }); usado += Math.floor(x);
    }
    resto.sort(function (a, b) { return b.r - a.r || a.i - b.i; });
    for (var k = 0; k < total - usado; k++) base[resto[k].i] += 1;
    return base;
  }
  function sorteia(questoes, total, rnd) {
    var temas = [], grupos = {};
    questoes.forEach(function (q) { if (!grupos[q.tema]) { grupos[q.tema] = []; temas.push(q.tema); } grupos[q.tema].push(q.id); });
    var c = cotas(temas.map(function (t) { return grupos[t].length; }), total), ids = [];
    temas.forEach(function (t, k) { embaralha(grupos[t], rnd).slice(0, c[k]).forEach(function (id) { ids.push(id); }); });
    return embaralha(ids, rnd);
  }
  function ordem(n, rnd) { var a = []; for (var i = 0; i < n; i++) a.push(i); return embaralha(a, rnd); }
  function assina(questoes) {
    var h = 5381, s = '', i, c;
    questoes.forEach(function (q) { s += q.id + '|' + q.enunciado + '|' + q.alternativas.join('/') + '|' + q.correta + ';'; });
    for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); h = ((h * 33) ^ c) >>> 0; }
    return questoes.length + ':' + h.toString(36);
  }
  var ASS = assina(B);

  function estadoValido(est) {
    if (!est || typeof est !== 'object' || (est.modo !== 'prova' && est.modo !== 'erradas')) return false;
    if (!Array.isArray(est.ids) || est.ids.length < 1 || est.ids.length > TOTAL) return false;
    if (est.modo === 'prova' && est.ids.length !== TOTAL) return false;
    var n = est.ids.length;
    if (!Array.isArray(est.ord) || est.ord.length !== n || !Array.isArray(est.resp) || est.resp.length !== n) return false;
    var vistos = {};
    for (var i = 0; i < n; i++) {
      var q = POR[est.ids[i]];
      if (!q || vistos[q.id]) return false;
      vistos[q.id] = true;
      var o = est.ord[i];
      if (!Array.isArray(o) || o.length !== q.alternativas.length) return false;
      var cont = {};
      for (var j = 0; j < o.length; j++) { if (o[j] !== Math.floor(o[j]) || o[j] < 0 || o[j] >= o.length || cont[o[j]]) return false; cont[o[j]] = true; }
      var r = est.resp[i];
      if (r !== null && (r !== Math.floor(r) || r < 0 || r >= o.length)) return false;
    }
    return est.pos === Math.floor(est.pos) && est.pos >= 0 && est.pos < n && (est.fim === true || est.fim === false);
  }

  /* ---------- guardado no aparelho ---------- */
  var ST = null, ULT = null;
  (function carrega() {
    var d = E.le('simulado', null);
    if (!d || d.v !== 2 || d.a !== ASS) return;
    if (estadoValido(d.atual)) ST = d.atual;
    var u = d.ultimo;
    if (u && typeof u.acertos === 'number' && typeof u.total === 'number' && u.total > 0 && u.acertos >= 0 && u.acertos <= u.total) ULT = { acertos: u.acertos, total: u.total, modo: u.modo === 'erradas' ? 'erradas' : 'prova', passou: u.passou === true };
  }());
  function grava() { E.grava('simulado', { v: 2, a: ASS, atual: ST, ultimo: ULT }); }

  /* ---------- peças ---------- */
  var mo = D.getElementById('sim-molde').content;
  function M(n) { return mo.querySelector('[data-m="' + n + '"]').innerHTML; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function trilho(t, a) { return M('trilho').replace('@T@', function () { return t; }).replace('data-x="1"', function () { return a; }); }
  function peq(t, a) { return '<button type="button" class="segunda sim-peq" ' + a + '><span>' + t + '</span></button>'; }
  function lista(ns) { return ns.length < 2 ? ns.join('') : ns.slice(0, -1).join(', ') + ' e ' + ns[ns.length - 1]; }
  function $(s, r) { return (r || D).querySelector(s); }

  var aberto = false, vista = 'intro';

  /* ---------- sessão ---------- */
  function certaPos(i) { return ST.ord[i].indexOf(POR[ST.ids[i]].correta); }
  function corrige() {
    var acertos = 0, sem = 0, erradas = [], temas = [], por = {};
    ST.ids.forEach(function (id, i) {
      var q = POR[id];
      if (!por[q.tema]) { por[q.tema] = { tema: q.tema, acertos: 0, total: 0 }; temas.push(q.tema); }
      por[q.tema].total++;
      if (ST.resp[i] === certaPos(i)) { acertos++; por[q.tema].acertos++; } else erradas.push(i);
      if (ST.resp[i] === null) sem++;
    });
    return { acertos: acertos, total: ST.ids.length, sem: sem, erradas: erradas, porTema: temas.map(function (t) { return por[t]; }) };
  }
  function novoEstado(modo, ids) {
    return { modo: modo, ids: ids, ord: ids.map(function (id) { return ordem(POR[id].alternativas.length, Math.random); }), resp: ids.map(function () { return null; }), pos: 0, fim: false };
  }
  function novaProva() {
    var ja = {};
    if (ST && ST.modo === 'prova') ST.ids.forEach(function (id) { ja[id] = 1; });
    var pool = B.filter(function (q) { return !ja[q.id]; });
    if (pool.length < TOTAL) pool = B; // sem sobra: sorteia do banco todo
    return novoEstado('prova', sorteia(pool, TOTAL, Math.random));
  }
  function soErradas() {
    var c = corrige();
    return novoEstado('erradas', c.erradas.map(function (i) { return ST.ids[i]; }));
  }

  /* ---------- tela cheia ---------- */
  function abre() {
    if (aberto) return;
    aberto = true; D.body.classList.add('cheia-b'); cheia.hidden = false;
    try { history.pushState({ sim: 1 }, ''); } catch (e) { /* segue */ }
  }
  function fecha() {
    aberto = false; folha(false);
    D.body.classList.remove('cheia-b'); cheia.hidden = true; cheia.innerHTML = '';
    intro(); window.scrollTo(0, 0);
    var b = $('[data-est]:not([hidden]) .trilho'); if (b) b.focus({ preventScroll: true });
  }
  function sai() { if (history.state && history.state.sim) history.back(); else fecha(); }
  window.addEventListener('popstate', function () { if (aberto) fecha(); });
  if (history.state && history.state.sim) { try { history.replaceState(null, ''); } catch (e) { /* segue */ } }

  function foca() { var f = $('#sim-foco'); if (f) f.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  function topoQ() {
    var n = ST.ids.length, p = n > 1 ? ST.pos / (n - 1) : 1;
    return '<div class="sim-topo"><button type="button" class="sim-x" data-a="sair" aria-label="Sair do simulado">' + M('x28') + '</button><div class="sim-trilha" aria-hidden="true" style="--p:' + p + '"><span class="sim-enche"></span></div><span class="sim-de" aria-hidden="true">' + (ST.pos + 1) + ' de ' + n + '</span></div>';
  }

  function pergunta() {
    vista = 'q';
    var i = ST.pos, n = ST.ids.length, q = POR[ST.ids[i]], o = ST.ord[i], r = ST.resp[i], h = topoQ();
    h += '<div class="sim-miolo"><h2 class="so-leitor" id="sim-foco" tabindex="-1">Questão ' + (i + 1) + ' de ' + n + '</h2><p class="sim-tema">' + esc(q.tema) + '</p>';
    h += '<fieldset class="sim-q"><legend class="sim-enun">' + esc(q.enunciado) + '</legend><div class="sim-alts">';
    o.forEach(function (orig, j) {
      h += '<label class="sim-alt"><input type="radio" name="alt" value="' + j + '"' + (r === j ? ' checked' : '') + '><span class="sim-mk" aria-hidden="true">' + (j + 1) + '</span><span class="sim-alt-txt">' + esc(q.alternativas[orig]) + '</span></label>';
    });
    h += '</div></fieldset></div>';
    var ult = i === n - 1;
    h += '<div class="sim-pe"><button type="button" class="sim-mais" data-a="desce" hidden><span>Tem mais embaixo</span>' + M('baixo') + '</button>' + trilho(r === null ? 'Responder' : (ult ? 'Ver o resultado' : 'Próxima'), 'data-a="prox"' + (r === null ? ' disabled' : ''));
    h += '<div class="sim-dupla">' + peq('Voltar', 'data-a="volta"' + (i === 0 ? ' disabled' : '')) + peq('Pular', 'data-a="pula"') + '</div></div>';
    cheia.innerHTML = h; foca(); veMais();
  }

  // a última alternativa está escondida atrás do pé? então avisa
  function veMais() {
    var b = $('.sim-mais'), pe = $('.sim-pe'), l = D.querySelectorAll('.sim-alt'); if (!aberto || !b || !pe || !l.length) return;
    b.hidden = !(l[l.length - 1].getBoundingClientRect().bottom > pe.getBoundingClientRect().top + 10);
  }
  window.addEventListener('scroll', veMais, { passive: true });
  window.addEventListener('resize', veMais);

  function faltam() { var f = []; ST.resp.forEach(function (r, i) { if (r === null) f.push(i); }); return f; }
  function falta() {
    vista = 'falta';
    var f = faltam(), ns = f.map(function (i) { return i + 1; }), h = topoQ();
    h += '<div class="sim-miolo"><div class="sim-falta" role="status"><h2 id="sim-foco" tabindex="-1">Falta responder</h2><p>Você ainda não respondeu ' + (ns.length === 1 ? 'a questão ' : 'as questões ') + lista(ns) + '.</p></div></div>';
    h += '<div class="sim-pe">' + trilho('Ir para a questão ' + ns[0], 'data-a="ir" data-n="' + f[0] + '"') + peq('Ver o resultado assim mesmo', 'data-a="fim"') + '</div>';
    cheia.innerHTML = h; foca();
  }

  function zonaFim() { if (faltam().length) falta(); else resultado(); }
  function resultado() {
    vista = 'fim';
    var c = corrige(), n = c.total, prova = ST.modo === 'prova', passou = prova && c.acertos >= PASSA;
    ST.fim = true;
    ULT = { acertos: c.acertos, total: n, modo: ST.modo, passou: passou };
    grava();
    var h = '<div class="sim-topo"><button type="button" class="sim-x" data-a="sair" aria-label="Sair do simulado">' + M('x28') + '</button><span class="sim-topo-tit">Resultado</span></div><div class="sim-miolo">';
    h += '<div class="sim-placar"><span class="sim-placar-n" aria-hidden="true"><b>' + c.acertos + '</b>de ' + n + '</span>' + (prova ? (passou ? M('okp') : '<span class="erro-w">' + M('xp') + '</span>') : (c.erradas.length ? '<span class="erro-w">' + M('xp') + '</span>' : M('okp'))) + '</div>';
    h += '<div class="sim-res"><h2 id="sim-foco" tabindex="-1">Você acertou ' + c.acertos + ' de ' + n + '</h2>';
    if (prova) h += '<p><strong>' + (passou ? 'Você passou.' : 'Não passou desta vez.') + '</strong> A prova pede ' + PASSA + ' acertos.</p>';
    else h += '<p>' + (c.erradas.length ? 'Ainda faltam ' + c.erradas.length + ' para acertar. Dá para treinar de novo.' : 'Você acertou todas as que tinha errado.') + '</p>';
    if (c.sem) h += '<p>Você deixou ' + c.sem + (c.sem === 1 ? ' questão' : ' questões') + ' sem resposta.</p>';
    h += '</div>';
    h += '<div class="sim-linhas"><div class="sim-linha">' + M('ok22') + '<b>Acertos</b><strong>' + c.acertos + '</strong></div>';
    h += '<div class="sim-linha erro">' + M('x22') + '<b>Erros</b><strong>' + c.erradas.length + '</strong></div></div>';
    // botões
    h += '<div class="sim-botoes">';
    if (prova || !c.erradas.length) {
      h += trilho('Fazer outro, com outras questões', 'data-a="novo"');
      if (c.erradas.length) h += peq('Treinar só as erradas (' + c.erradas.length + ')', 'data-a="erradas"');
    } else {
      h += trilho('Treinar as que faltam (' + c.erradas.length + ')', 'data-a="erradas"');
      h += peq('Fazer um simulado novo', 'data-a="novo"');
    }
    var msg = (prova ? 'Fiz o simulado da prova teórica da CNH no Elphy e acertei ' + c.acertos + ' de ' + n + (passou ? ': passei no treino.' : '.') : 'Treinei no Elphy as questões da CNH que eu tinha errado e acertei ' + c.acertos + ' de ' + n + '.') + ' Faça o seu, de graça e sem cadastro: ' + SITE;
    h += '<a class="segunda sim-peq" href="https://wa.me/?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener"><span>Mandar no WhatsApp<span class="so-leitor"> (abre em outra aba)</span></span>' + M('fora') + '</a>';
    h += '</div>';
    // por tema
    h += '<section class="sim-sec"><h3 class="t3">Acertos por tema</h3><div class="tabela"><table><caption class="so-leitor">Acertos por tema</caption><thead><tr><th scope="col">Tema</th><th scope="col">Acertos</th></tr></thead><tbody>';
    c.porTema.forEach(function (t) { h += '<tr><th scope="row">' + esc(t.tema) + '</th><td>' + t.acertos + ' de ' + t.total + '</td></tr>'; });
    h += '</tbody></table></div></section>';
    // revisão
    if (c.erradas.length) {
      h += '<section class="sim-sec"><h3 class="t3">Revise o que errou (' + c.erradas.length + ')</h3><ol class="sim-revs">';
      c.erradas.forEach(function (i) {
        var q = POR[ST.ids[i]], o = ST.ord[i], r = ST.resp[i];
        h += '<li class="sim-rev"><p class="sim-rev-n">Questão ' + (i + 1) + '</p><p class="sim-rev-q">' + esc(q.enunciado) + '</p>';
        h += '<p class="sim-resp erro">' + M('x22') + '<span><small>Você marcou</small>' + (r === null ? 'Nada: você não respondeu.' : esc(q.alternativas[o[r]])) + '</span></p>';
        h += '<p class="sim-resp certo">' + M('ok22') + '<span><small>Resposta certa</small>' + esc(q.alternativas[q.correta]) + '</span></p>';
        h += '<p class="sim-exp">' + esc(q.explicacao) + '</p>';
        if (q.trecho) h += '<blockquote class="sim-trecho">' + esc(q.trecho) + '</blockquote>';
        h += '<a class="elo" href="' + esc(q.link) + '" target="_blank" rel="noopener">Ver na lei: ' + esc(q.norma) + '<span class="so-leitor"> (abre em outra aba)</span></a></li>';
      });
      h += '</ol></section>';
    } else h += '<p class="sim-exp">Você não errou nenhuma. Não há o que revisar.</p>';
    // próximo passo
    h += '<section class="sim-sec"><h3 class="t3">Próximo passo</h3><a class="leve" href="/cnh/quem-passa-primeiro/"><span>Fazer a lição: quem passa primeiro</span>' + M('ir') + '</a><a class="leve" href="/cnh/sem-autoescola/"><span>Ver o passo a passo da CNH</span>' + M('ir') + '</a><button type="button" class="leve" data-a="sair"><span>Sair do simulado</span>' + M('ir') + '</button></section>';
    h += '</div>';
    cheia.innerHTML = h; foca();
  }

  /* ---------- folha "Parar por aqui?" ---------- */
  var elFolha = D.getElementById('sim-folha');
  function folha(abre_) {
    if (!elFolha) return;
    elFolha.hidden = !abre_; cheia.inert = !!abre_;
    if (abre_) { var b = elFolha.querySelector('.trilho'); if (b) b.focus(); }
  }

  /* ---------- início ---------- */
  function intro() {
    vista = 'intro';
    var est = !ST ? 'a' : ST.fim ? 'c' : 'b';
    E.$$('[data-est]').forEach(function (e) { e.hidden = e.getAttribute('data-est') !== est; });
    E.$$('[data-js]').forEach(function (e) { e.hidden = false; });
    function t(n, s) { E.$$('[data-t="' + n + '"]').forEach(function (e) { e.textContent = s; }); }
    if (est === 'b') {
      t('parou', 'Você parou na questão ' + (ST.pos + 1) + ' de ' + ST.ids.length + '.');
      t('ult', ULT ? 'Seu último resultado: ' + ULT.acertos + ' de ' + ULT.total + '.' : '');
    }
    if (est === 'c') {
      var c = corrige();
      t('fim', 'Você terminou o último simulado: ' + c.acertos + ' de ' + c.total + (ST.modo === 'prova' ? (c.acertos >= PASSA ? '. Passou.' : '. Não passou.') : '.'));
      t('nerr', c.erradas.length);
      var er = $('[data-t="erradas"]'); if (er) er.hidden = !c.erradas.length;
    }
  }
  E.$$('[data-sem-js]').forEach(function (e) { e.hidden = true; });

  /* ---------- toques ---------- */
  D.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-a]'); if (!b || b.disabled) return;
    var a = b.getAttribute('data-a');
    if (a === 'novo') { ST = novaProva(); grava(); abre(); pergunta(); }
    else if (a === 'erradas') { ST = soErradas(); grava(); if (!aberto) abre(); pergunta(); }
    else if (a === 'continuar') { abre(); pergunta(); }
    else if (a === 'ver') { abre(); resultado(); }
    else if (a === 'sair') { if (vista === 'fim') sai(); else folha(true); }
    else if (a === 'fica') folha(false);
    else if (a === 'para') { folha(false); sai(); }
    else if (a === 'volta') { if (ST.pos > 0) { ST.pos--; grava(); pergunta(); } }
    else if (a === 'pula' || a === 'prox') {
      if (a === 'prox' && ST.resp[ST.pos] === null) return;
      if (ST.pos < ST.ids.length - 1) { ST.pos++; grava(); pergunta(); } else zonaFim();
    }
    else if (a === 'ir') { ST.pos = +b.getAttribute('data-n'); grava(); pergunta(); }
    else if (a === 'desce') { var l = D.querySelectorAll('.sim-alt'); window.scrollBy(0, l[l.length - 1].getBoundingClientRect().bottom - $('.sim-pe').getBoundingClientRect().top + 14); veMais(); }
    else if (a === 'fim') resultado();
  });
  D.addEventListener('change', function (ev) {
    var t = ev.target; if (!t || t.name !== 'alt' || !ST || vista !== 'q') return;
    ST.resp[ST.pos] = +t.value; grava();
    var p = $('[data-a="prox"]'); if (p) { p.disabled = false; $('.trilho-txt', p).textContent = ST.pos === ST.ids.length - 1 ? 'Ver o resultado' : 'Próxima'; }
  });
  D.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || !aberto) return;
    if (!elFolha.hidden) folha(false);
    else if (vista === 'fim') sai();
    else folha(true);
  });

  intro();
}());

// Busca no próprio aparelho. Lê /estatico/busca.json (n nome, o onde, p palavras, u endereço, a vale até, x peso).
// Nada do que a pessoa digita sai do aparelho. Funciona com ?q= no endereço e atualiza o endereço sem recarregar.
(function () {
  'use strict';
  var campo = document.getElementById('busca');
  if (!campo) return;
  var E = window.Elphy || {};
  var form = campo.form, conta = document.getElementById('bus-conta');
  var res = document.querySelector('[data-resultados]'), lista = document.querySelector('[data-lista-res]');
  var vazio = document.querySelector('[data-vazio]'), atalhos = document.querySelector('[data-atalhos]');
  var PARAR = ['de', 'da', 'do', 'das', 'dos', 'a', 'o', 'as', 'os', 'e', 'em', 'no', 'na', 'um', 'uma', 'que', 'qual', 'dia', 'como', 'quando', 'quanto', 'cai', 'sai', 'vai', 'tem', 'eu', 'meu', 'minha', 'para', 'pra', 'recebo', 'ver', 'quero', 'tirar', 'fazer', 'conta'];
  var paginas = [];

  function limpa(x) { return String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  // distância de edição com troca de letras vizinhas ("bolsa" x "bosla" = 1)
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var i, j, d = [];
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 1; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  // quanto uma palavra escrita combina com uma palavra da página: 4 igual, 3 começo, 2 e 1 com erro pequeno, 0 nada
  function bate(t, w) {
    if (t === w) return 4;
    if (w.indexOf(t) === 0) return 3;
    // erro de digitação só em palavra de 5 letras ou mais e que começa igual (senão "inss" achava "inscrição")
    if (t.length < 5 || t.charAt(0) !== w.charAt(0)) return 0;
    var max = t.length >= 9 ? 2 : 1;
    if (dist(t, w, max) <= max) return 2;
    if (t.length >= 6 && w.length > t.length && dist(t, w.slice(0, t.length), max) <= max) return 1;
    return 0;
  }
  function pontua(pg, ts) {
    var total = 0;
    for (var i = 0; i < ts.length; i++) {
      var melhor = 0, k, s;
      for (k = 0; k < pg.nome.length; k++) { s = bate(ts[i], pg.nome[k]); if (s) s += 2; if (s > melhor) melhor = s; }
      for (k = 0; k < pg.resto.length; k++) { s = bate(ts[i], pg.resto[k]); if (s > melhor) melhor = s; }
      if (!melhor) return 0;
      total += melhor;
    }
    return total + (pg.x || 0);
  }
  function busca(q) {
    var ts = limpa(q).split(' ').filter(function (x) { return x && PARAR.indexOf(x) < 0; });
    if (!ts.length) return null;
    var achou = [];
    paginas.forEach(function (pg, ordem) {
      var s = pontua(pg, ts);
      if (s) achou.push({ pg: pg, s: s, ordem: ordem, passou: !!pg.a && !(E.vale ? E.vale(pg.a) : pg.a >= new Date().toISOString().slice(0, 10)) });
    });
    achou.sort(function (a, b) { return (a.passou - b.passou) || (b.s - a.s) || (a.ordem - b.ordem); });
    return achou;
  }
  function linha(r) {
    var a = document.createElement('a'); a.className = 'linha'; a.href = r.pg.u;
    var t = document.createElement('span'); t.className = 'linha-txt';
    if (r.passou) { var f = document.createElement('span'); f.className = 'rotulo foi'; f.textContent = 'Já passou'; t.appendChild(f); }
    var b = document.createElement('b'); b.textContent = r.pg.n; t.appendChild(b);
    var o = document.createElement('span'); o.textContent = r.pg.o; t.appendChild(o);
    a.appendChild(t);
    var s = document.querySelector('[data-atalhos] .linha .ic');
    if (s) a.appendChild(s.cloneNode(true));
    return a;
  }
  function mostra(q) {
    var r = busca(q);
    lista.textContent = '';
    if (!r) { conta.hidden = true; conta.textContent = ''; res.hidden = true; vazio.hidden = true; atalhos.hidden = false; return; }
    conta.hidden = false;
    if (!r.length) {
      conta.textContent = 'Não achamos nada com “' + q.trim() + '”.';
      res.hidden = true; vazio.hidden = false; atalhos.hidden = false; return;
    }
    r.slice(0, 30).forEach(function (x) { lista.appendChild(linha(x)); });
    conta.textContent = r.length === 1 ? 'Achamos 1 página' : 'Achamos ' + r.length + ' páginas';
    res.hidden = false; vazio.hidden = true; atalhos.hidden = true;
  }
  // endereço compartilhável, sem recarregar
  function guardaNoEndereco(q) {
    try {
      var u = new URL(location.href);
      if (q.trim()) u.searchParams.set('q', q); else u.searchParams.delete('q');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) { /* sem história, segue */ }
  }
  campo.addEventListener('input', function () { mostra(campo.value); guardaNoEndereco(campo.value); });
  form.addEventListener('submit', function (e) { e.preventDefault(); mostra(campo.value); guardaNoEndereco(campo.value); campo.blur(); });
  // o número de concursos abertos nos atalhos acompanha a data do dia
  var fins = document.querySelector('[data-fins]');
  if (fins && E.vale) {
    var k = fins.getAttribute('data-fins').split(',').filter(function (f) { return f && E.vale(f); }).length;
    fins.textContent = k === 1 ? '1 concurso' : k ? k + ' concursos' : 'Nenhum aberto agora';
  }
  var inicial = new URLSearchParams(location.search).get('q') || '';
  campo.value = inicial;
  fetch('/estatico/busca.json').then(function (r) { return r.json(); }).then(function (ls) {
    paginas = ls.map(function (l) { return { n: l.n, o: l.o, u: l.u, a: l.a, x: l.x, nome: limpa(l.n).split(' '), resto: limpa(l.o + ' ' + (l.p || '')).split(' ') }; });
    if (inicial) mostra(inicial);
  }).catch(function () {
    conta.hidden = false; conta.textContent = 'A busca não carregou. Use os atalhos abaixo.';
  });
  // no computador o cursor já cai no campo; no celular não, para o teclado não pular na tela
  if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) campo.focus();
}());

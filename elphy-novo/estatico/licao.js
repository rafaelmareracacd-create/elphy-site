// Lição "Quem passa primeiro?": começo na página, lição em tela cheia, e as marcas nas regras (/cnh/regras/).
(function () {
  'use strict';
  var E = window.Elphy;
  if (!E) return;
  var CHAVE = 'licao.quem-passa';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = E.$$;
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };

  /* ---------- o que fica guardado no aparelho ---------- */
  var salvo = function () { var s = E.le(CHAVE, null); return s && typeof s === 'object' ? s : { fez: false, em: null, acertos: null, parou: null }; };
  var guarda = function (o) { var a = salvo(); Object.keys(o).forEach(function (k) { a[k] = o[k]; }); E.grava(CHAVE, a); };

  var dadosEl = $('#lic-dados');

  /* ---------- /cnh/regras/: marca as que a pessoa refez ---------- */
  function marcaRegras() {
    var sec = $('[data-regras]'), s = salvo();
    if (!sec || !s.fez || !s.refeitas) return;
    var ic = function (p, t) { return '<svg class="ic" viewBox="0 0 24 24" width="' + t + '" height="' + t + '" aria-hidden="true">' + p + '</svg>'; };
    var pathOk = '<path d="M4.500 12.500l5 5L19.500 7"/>', pathVolta = '<path d="M8 20V9.500a5 5 0 0 1 10 0V13M14 10.500l4 4 4-4" stroke-width="3.200" transform="translate(-1.500 0)"/>';
    $$('[data-regra]', sec).forEach(function (a) {
      var ref = s.refeitas.indexOf(a.getAttribute('data-regra')) >= 0, m = $('[data-regra-marca]', a);
      a.classList.add(ref ? 'lic-refeita' : 'lic-feita');
      if (m) m.innerHTML = ref ? '<span class="lic-ref">' + ic(pathVolta, 18) + 'refeita</span>' : '<span class="visto" style="--t:30px">' + ic(pathOk, 19) + '<span class="so-leitor">Certa de primeira</span></span>';
    });
    var av = $('[data-regras-refeitas]');
    if (av && s.refeitas.length) av.hidden = false;
  }
  if (!dadosEl) { marcaRegras(); return; }

  /* ---------- a lição ---------- */
  var D = JSON.parse(dadosEl.textContent);
  var P = D.perguntas, TOTAL = D.total;
  var A = null, aberta = false, st = null, ultimoFoco = null, fala = null, rolagem = 0;
  var inertes = [];

  var ic = function (n, t, extra) { return '<svg class="ic" viewBox="0 0 24 24" width="' + t + '" height="' + t + '" aria-hidden="true"' + (extra || '') + '>' + D.ic[n] + '</svg>'; };
  var trilho = function (texto, attrs) { return '<button type="button" class="trilho" ' + attrs + '><span class="trilho-txt">' + texto + '</span></button>'; };

  /* ---------- começo, na página ---------- */
  function pinta() {
    var s = salvo(), fez = !!s.fez, parou = s.parou || null;
    $$('[data-lic-quando]').forEach(function (e) { e.hidden = (e.getAttribute('data-lic-quando') === 'sim') !== fez; });
    var visto2 = fez && !parou;
    $$('[data-lic-botao]').forEach(function (e) { e.hidden = (e.getAttribute('data-lic-botao') === 'visto') !== visto2; });
    $$('[data-lic-txt]').forEach(function (e) { e.textContent = parou ? 'Continuar' : 'Começar'; });
    var caixa = $('[data-lic-caixa]'); if (caixa) caixa.hidden = false;
    var linha = $('[data-lic-linha]');
    if (linha) linha.textContent = !parou && fez ? 'Agora treine com o simulado da prova.' : !parou ? 'São ' + TOTAL + ' perguntas, de graça e sem cadastro.' : parou.revendo ? 'Você parou nas perguntas para refazer.' : 'Você parou na pergunta ' + (parou.pos + 1) + ' de ' + TOTAL + '.';
    var rec = $('.lic-recomeca'); if (rec) rec.hidden = !parou;
  }

  /* ---------- estado ---------- */
  var zero = function () { return { pos: 0, fila: [], revendo: false, revFeitas: [], primeira: [], seguidas: 0, vezes: P.map(function () { return 0; }), tela: 'pergunta', escolha: null, sequencia: [], resposta: null, lei: false }; };
  var atual = function () { return st.revendo ? st.fila[0] : st.pos; };
  var girar = function (v, n) { return v.map(function (_, i) { return v[(i + n) % v.length]; }); };
  var trocarAB = function (s) { return s && s.replace(/\b(carro) ([AB])\b/g, function (_, c, l) { return c + ' ' + (l === 'A' ? 'B' : 'A'); }); };
  function variar() {
    var i = atual(), base = P[i], vez = st.vezes[i];
    if (base.tipo === 'ordem') return { q: base, ordem: girar(base.embaralho, vez), troca: false };
    var ordem = base.opcoes.map(function (_, k) { return k; });
    if (base.tipo === 'escolha') return { q: base, ordem: girar(ordem, vez), troca: false };
    if (vez % 2 === 0) return { q: base, ordem: ordem, troca: false };
    var q = Object.assign({}, base, { desc: trocarAB(base.desc), certo: trocarAB(base.certo), opcoes: base.opcoes.map(function (o) { return Object.assign({}, o, { texto: trocarAB(o.texto), porque: trocarAB(o.porque) }); }) });
    return { q: q, ordem: [1, 0].concat(ordem.slice(2)), troca: true };
  }
  function porqueOrdem(seq) {
    var pos = function (i) { return seq.indexOf(i); };
    if (pos(0) !== 0) return D.porqueOrdem[0];
    if (pos(1) > pos(2)) return D.porqueOrdem[1];
    return D.porqueOrdem[2];
  }
  var snapshot = function () { return { pos: st.pos, fila: st.fila, revendo: st.revendo, revFeitas: st.revFeitas, primeira: st.primeira, seguidas: st.seguidas, vezes: st.vezes, tela: st.tela }; };
  var guardaParou = function () { guarda({ parou: snapshot() }); };

  /* ---------- entrar e sair da tela cheia ---------- */
  function monta() {
    A = document.createElement('div');
    A.className = 'lic';
    A.setAttribute('role', 'dialog'); A.setAttribute('aria-modal', 'true'); A.setAttribute('aria-label', 'Lição: Quem passa primeiro?');
    A.innerHTML = '<div class="lic-col"><div class="lic-miolo" id="lic-miolo"></div></div><p class="so-leitor" id="lic-fala" role="status" aria-live="polite"></p>';
    document.body.appendChild(A);
    fala = $('#lic-fala', A);
    A.addEventListener('click', clica);
    A.addEventListener('change', muda);
    A.addEventListener('keydown', tecla);
  }
  function inicia(retoma) {
    if (aberta) return;
    var s = salvo();
    st = zero();
    if (retoma && s.parou) { try { Object.assign(st, s.parou, { escolha: null, sequencia: [], resposta: null, lei: false }); } catch (e) { st = zero(); } }
    else guarda({ parou: null });
    if (st.vezes.length !== P.length) st.vezes = P.map(function () { return 0; });
    ultimoFoco = document.activeElement;
    aberta = true;
    rolagem = window.pageYOffset || 0;
    monta();
    document.body.classList.add('cheia-b', 'lic-aberta');
    inertes = $$('.barra,.palco,.pular').filter(function (e) { return !e.hasAttribute('inert'); });
    inertes.forEach(function (e) { e.setAttribute('inert', ''); e.setAttribute('aria-hidden', 'true'); });
    try { history.pushState({ elphyLicao: 1 }, '', location.href); } catch (e2) { /* sem histórico */ }
    guardaParou();
    render({ foco: 'titulo' });
  }
  function fecha() {
    if (!aberta) return;
    aberta = false;
    document.body.classList.remove('cheia-b', 'lic-aberta');
    window.scrollTo(0, rolagem);
    inertes.forEach(function (e) { e.removeAttribute('inert'); e.removeAttribute('aria-hidden'); });
    inertes = [];
    if (A && A.parentNode) A.parentNode.removeChild(A);
    A = null; fala = null;
    pinta();
    var alvo = $('[data-lic-botao]:not([hidden]) [data-lic-comecar]') || ultimoFoco;
    if (alvo && alvo.focus) alvo.focus({ preventScroll: true });
  }
  window.addEventListener('popstate', function () { if (aberta) fecha(); });
  window.addEventListener('resize', function () { if (aberta) { ajusta(); veMais(); } });
  var sai = function () { if (!aberta) return; try { if (history.state && history.state.elphyLicao) { history.back(); return; } } catch (e) { /* segue */ } fecha(); };

  /* ---------- telas ---------- */
  function progresso() {
    var rev = st.revendo, feitas = rev ? (st.tela === 'aviso' ? 0 : st.revFeitas.length) : st.pos;
    var total = rev ? feitas + st.fila.length : TOTAL;
    return { total: total, num: feitas + 1, cheio: ((feitas + (st.resposta ? 1 : 0)) * 100 / total).toFixed(2) + '%' };
  }
  function topo() {
    var g = progresso();
    return '<div class="lic-topo"><button type="button" class="lic-x" data-a="sair" aria-label="Parar a lição">' + ic('x', 26) + '</button>' +
      '<div class="lic-bar" role="img" aria-label="Pergunta ' + g.num + ' de ' + g.total + '"><span class="lic-feito" style="width:' + g.cheio + '"></span></div>' +
      '<b class="lic-de" aria-hidden="true">' + g.num + ' de ' + g.total + '</b></div>';
  }
  function ajusta() {
    if (!A) return;
    var alto = Math.min(844, window.innerHeight || 844);
    A.classList.toggle('lic-baixo', alto <= 700);
  }
  /** a cena usa o espaço que sobra na tela, sem cortar o desenho */
  function cresceCena() {
    var a = $('.lic-rola', A), m = $('.lic-moldura:not(.placas)', A), s = m && $('svg', m); if (!s) return;
    var vb = s.viewBox.baseVal, base = parseFloat(m.getAttribute('data-alt')), un = a.children[a.children.length - 1];
    m.style.maxWidth = ''; m.style.setProperty('--lic-alt', base + 'px');
    var alt = base;
    var sobra = a.clientHeight - (un.offsetTop + un.offsetHeight - a.children[0].offsetTop) - 30;
    if (sobra > 6) { alt = Math.max(base, Math.min(Math.round(m.clientWidth * vb.height / vb.width), base + sobra, 300)); m.style.setProperty('--lic-alt', alt + 'px'); }
    // cena que enche a moldura: em tela larga e baixa a moldura estreita, para não cortar o desenho em cima e embaixo
    if (/slice/.test(s.getAttribute('preserveAspectRatio'))) { var larg = Math.round(alt * vb.width / vb.height * 1.1); if (larg < m.clientWidth) m.style.maxWidth = larg + 'px'; }
  }
  function veMais() {
    if (!A) return;
    cresceCena();
    var a = $('.lic-rola', A), b = $('.lic-mais', A);
    if (!a || !b) return;
    b.hidden = !(a.scrollHeight - a.clientHeight - a.scrollTop > 28);
  }
  function altCena(q, r) {
    var alto = Math.min(844, window.innerHeight || 844), letra = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
    var livre = Math.max(alto <= 600 ? 84 : 104, alto - 286 - 224 * letra);
    var tipo = q.cena;
    return Math.round(Math.min(livre, tipo === 'ambulancia' ? (Math.min(430, window.innerWidth || 390) - 40) * 150 / 320 : 999, r ? (tipo === 'rotatoria' ? 172 : tipo === 'cruzamento' ? 128 : 150) : (tipo === 'rotatoria' ? 224 : 206)));
  }
  function cenaHtml(v, r) {
    var q = v.q;
    if (q.cena === 'placa') {
      var comp = r && !r.naoSei && st.escolha !== null && q.opcoes[st.escolha].compara;
      if (!r) return '<div class="lic-moldura placas"><div class="lic-placas" role="img" aria-label="' + esc(D.placas.desc) + '"><figure>' + D.placas.grande + '</figure></div></div>';
      return '<div class="lic-moldura placas"><div class="lic-placas nomes" role="img" aria-label="' + esc(D.placas.desc) + '"><figure>' + D.placas.media + '<figcaption>Dê a preferência</figcaption></figure>' + (comp ? '<figure>' + D.placas.pare + '<figcaption>A outra placa: Pare</figcaption></figure>' : '') + '</div></div>';
    }
    var nome = q.cena === 'pedestre' && r ? 'pedestreBaixa' : q.cena;
    var svg = D.cenas[nome].replace(/aria-label="[^"]*"/, 'aria-label="' + esc(q.desc) + '"');
    if (v.troca) svg = svg.replace(/(data-letra>)([AB])(<)/g, function (_, a, l, b) { return a + (l === 'A' ? 'B' : 'A') + b; });
    var alt = q.cena === 'pedestre' && r ? 128 : altCena(q, r);
    return '<div class="lic-moldura' + (r ? ' lic-resp' : '') + '" data-alt="' + alt + '" style="--lic-alt:' + alt + 'px">' + svg + '</div>';
  }
  var leiHtml = function (lei) { return '<div class="lic-leibloco" id="lic-lei"><b>' + esc(lei.nome) + '</b><p>' + esc(lei.texto) + '</p><a href="' + esc(lei.link) + '" target="_blank" rel="noopener">Abrir o texto oficial</a></div>'; };
  var rotuloLei = function (lei) { var man = lei.nome.indexOf('Manual') === 0; return st.lei ? (man ? 'Fechar o manual' : 'Fechar a lei') : (man ? 'Ver no manual' : 'Ver na lei'); };
  /** o painel do pé: acertou (verde), errou (vermelho claro) ou "Não sei" (azul) */
  function painel(q, eOrdem) {
    var r = st.resposta, tipo = r.certa ? 'certo' : r.naoSei ? 'naosei' : 'errado', boa = eOrdem ? null : q.opcoes.filter(function (o) { return o.certa; })[0];
    return '<div class="lic-pe lic-painel ' + tipo + (st.lei ? ' com-lei' : '') + (st.lei || st.leu ? ' parado' : '') + '"><div class="lic-painel-in" id="resposta" tabindex="-1"><p class="lic-painel-t"><span class="lic-selo">' + ic(r.certa ? 'ok' : r.naoSei ? 'livro' : 'x', 24) + '</span>' + esc(tituloResp(q, eOrdem)) + '</p>' +
      (!r.certa && boa ? '<p class="lic-o-certo">' + esc(boa.texto) + '</p>' : '') + '<p class="lic-porque">' + esc(porqueResp(q, eOrdem)) + '</p>' + (st.lei ? leiHtml(q.lei) : '') +
      (r.certa ? '' : '<p class="lic-volta">' + ic('volta', 20) + '<span>' + (st.revendo ? 'Esta pergunta volta mais uma vez.' : 'Esta pergunta volta no fim.') + '</span></p>') +
      '</div><div class="lic-painel-b"><button type="button" class="lic-sec" data-a="lei" aria-expanded="' + st.lei + '" aria-controls="lic-lei">' + rotuloLei(q.lei) + '</button>' + trilho('Continuar', 'data-a="continuar"') + '</div></div>';
  }
  function tituloResp(q, eOrdem) {
    var r = st.resposta;
    if (r.certa) return !st.revendo && st.seguidas >= 3 ? st.seguidas + ' sem errar!' : 'Acertou!';
    return eOrdem ? (r.naoSei ? 'A ordem é esta' : 'A ordem certa é esta') : 'O certo é este';
  }
  function porqueResp(q, eOrdem) {
    var r = st.resposta;
    if (eOrdem) return r.certa || r.naoSei ? q.certo : porqueOrdem(st.sequencia);
    return r.certa || r.naoSei ? q.certo : q.opcoes[st.escolha].porque;
  }

  var MK_OK = '<span class="lic-mk" aria-hidden="true">' + ic('ok', 20) + '</span>', MK_X = '<span class="lic-mk" aria-hidden="true">' + ic('x', 18) + '</span>';
  function opcoesHtml(v) {
    var q = v.q, r = st.resposta, eOrdem = q.tipo === 'ordem', h = '';
    if (eOrdem) {
      if (!r) {
        h = v.ordem.map(function (i) {
          var p = st.sequencia.indexOf(i), nome = q.itens[i];
          return '<button type="button" class="lic-opc' + (p >= 0 ? ' lic-marcada' : '') + '" data-i="' + i + '" aria-pressed="' + (p >= 0) + '" aria-label="' + esc(nome + (p >= 0 ? '. Escolhido em ' + (p + 1) + 'º lugar. Toque para tirar.' : '. Toque para escolher.')) + '"><span class="lic-mk">' + (p >= 0 ? p + 1 : '') + '</span><span class="lic-opc-ic">' + D.icOrdem[q.icones[i]] + '</span><span class="lic-opc-txt">' + esc(nome) + '</span></button>';
        }).join('');
        return '<div class="lic-ops">' + h + '</div>';
      }
      h = [0, 1, 2, 3].map(function (i) {
        var p = st.sequencia.indexOf(i), boa = r.certa || r.naoSei || p === i;
        return '<div class="lic-opc lic-parada ' + (boa ? 'lic-certa' : 'lic-fora') + '"><span class="lic-mk" aria-label="Em ' + (i + 1) + 'º lugar">' + (i + 1) + '</span><span class="lic-opc-ic">' + D.icOrdem[q.icones[i]] + '</span><span class="lic-opc-txt">' + esc(q.itens[i]) + (boa ? '' : '<small>Vem em ' + (i + 1) + 'º. Você pôs em ' + (p + 1) + 'º.</small>') + '</span></div>';
      }).join('');
      return '<div class="lic-ops">' + h + '</div>';
    }
    // escolha e cena: os carros vêm primeiro
    var lista = v.ordem.map(function (i) { return { i: i, o: q.opcoes[i] }; });
    lista = lista.filter(function (x) { return x.o.carro; }).concat(lista.filter(function (x) { return !x.o.carro; }));
    h = lista.map(function (x, n) {
      var o = x.o, i = x.i, car = o.carro ? D.carros[o.carro] : '', num = '<span class="lic-mk" aria-hidden="true">' + (n + 1) + '</span>';
      if (!r) return '<label class="lic-opc' + (st.escolha === i ? ' lic-marcada' : '') + '"><input type="radio" name="lic-op" value="' + i + '"' + (st.escolha === i ? ' checked' : '') + '>' + num + '<span class="lic-opc-txt">' + esc(o.texto) + '</span>' + car + '</label>';
      if (o.certa) return '<div class="lic-opc lic-parada lic-certa">' + MK_OK + '<span class="lic-opc-txt"><span class="so-leitor">Certa: </span>' + esc(o.texto) + '</span>' + car + '</div>';
      if (st.escolha === i && !r.naoSei) return '<div class="lic-opc lic-parada lic-errada">' + MK_X + '<span class="lic-opc-txt">' + esc(o.texto) + '<small>Não foi dessa vez</small></span>' + car + '</div>';
      return '<div class="lic-opc lic-parada">' + num + '<span class="lic-opc-txt">' + esc(o.texto) + '</span>' + car + '</div>';
    }).join('');
    return '<div class="lic-ops" role="' + (r ? 'group' : 'radiogroup') + '" aria-labelledby="lic-h1">' + h + '</div>';
  }

  var MAIS = '<div class="lic-mais" hidden><button type="button" data-a="desce">Tem mais embaixo ' + ic('baixo', 20) + '</button></div>';
  function telaPergunta() {
    var v = variar(), q = v.q, r = st.resposta, eOrdem = q.tipo === 'ordem';
    var pronta = eOrdem ? st.sequencia.length === 4 : st.escolha !== null;
    var rotulo = st.revendo ? '<p class="lic-tema de-novo">' + ic('volta', 19) + '<span>' + (q.tipo === 'cena' ? 'De novo. As letras dos carros mudaram.' : 'De novo. As opções mudaram de lugar.') + '</span></p>' : '<p class="lic-tema">' + esc(q.tema) + '</p>';
    var pe = r ? painel(q, eOrdem)
      : '<div class="lic-pe"><button type="button" class="lic-sec" data-a="naosei">Não sei</button><button type="button" class="trilho" data-a="conferir"' + (pronta ? '' : ' aria-disabled="true"') + '><span class="trilho-txt">Conferir</span></button></div>';
    return topo() + '<div class="lic-rola' + (r ? ' lic-foi' : '') + '" id="lic-rola">' + (r ? '' : rotulo) + '<h1 class="lic-perg" id="lic-h1" tabindex="-1">' + esc(q.pergunta) + '</h1>' + (eOrdem && !r ? '<p class="lic-dica">' + esc(D.dica) + '</p>' : '') + (q.cena ? cenaHtml(v, r) : '') + opcoesHtml(v) + '</div>' + MAIS + pe;
  }
  /** o desenho do meio da tela: bola em relevo com papel picado em volta */
  var festa = function (cor, base, dentro, papel) {
    return '<svg class="lic-festa" viewBox="0 0 260 136" aria-hidden="true">' + (papel ? '<g><rect x="30" y="30" width="12" height="12" rx="3" fill="#FF4B4B" transform="rotate(20 36 36)"/><circle cx="62" cy="84" r="6" fill="#1CB0F6"/><rect x="18" y="92" width="16" height="7" rx="3.500" fill="#FFC800" transform="rotate(-24 26 95)"/><circle cx="58" cy="16" r="5" fill="#FF9600"/><rect x="216" y="24" width="16" height="7" rx="3.500" fill="#1CB0F6" transform="rotate(28 224 28)"/><circle cx="200" cy="80" r="6" fill="#FFC800"/><rect x="224" y="88" width="12" height="12" rx="3" fill="#FF9600" transform="rotate(-18 230 94)"/><circle cx="196" cy="18" r="5" fill="#FF4B4B"/></g>' : '') +
      '<circle cx="130" cy="72" r="56" fill="' + base + '"/><circle cx="130" cy="62" r="56" fill="' + cor + '"/><g transform="translate(94 26) scale(3)" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + dentro + '</g></svg>';
  };
  function telaAviso() {
    var n = st.fila.length;
    return topo() + '<div class="lic-rola lic-meio"><div class="lic-meio-in">' + festa('#FF9600', '#D97B00', D.ic.volta, false) + '<h1 id="lic-h1" tabindex="-1">Falta acertar ' + n + '</h1><p>' + (n === 1 ? 'É a pergunta que você ainda não acertou. Acerte e a lição fica pronta.' : 'São as perguntas que você ainda não acertou. Acerte e a lição fica pronta.') + '</p></div></div>' + MAIS + '<div class="lic-pe lic-pe-col">' + trilho('Tentar de novo', 'data-a="avisoOk"') + '</div>';
  }
  function telaFim() {
    var de = st.primeira.filter(Boolean).length, noFim = TOTAL - de, tudo = de === TOTAL;
    var placar = '<div class="lic-placar"><div class="lic-pl ok"><span>Certas de primeira</span><b>' + ic('ok', 28) + de + '</b></div>' + (noFim ? '<div class="lic-pl ref"><span>Refeitas no fim</span><b>' + ic('volta', 28) + noFim + '</b></div>' : '') + '</div>';
    var guardar = '<div class="lic-guardar"><div data-matr="nao" hidden><button type="button" class="segunda" data-matricular="cnh"><span>Guardar na minha Área do Aluno</span>' + ic('ir', 20) + '</button></div><div data-matr="sim" hidden><p tabindex="-1">Guardado na sua Área do Aluno.</p></div></div>';
    return '<div class="lic-rola lic-meio"><div class="lic-meio-in">' + festa('#58CC02', '#46A302', D.ic.ok, true) + '<h1 id="lic-h1" tabindex="-1">' + (tudo ? 'Tudo certo de primeira!' : 'Você terminou!') + '</h1><p>' + (tudo ? 'Você acertou as seis sem errar nenhuma.' : 'No fim, você acertou as seis.') + '</p>' + placar + guardar + '</div></div>' + MAIS +
      '<div class="lic-pe lic-pe-col"><a class="trilho" href="' + D.url.simulado + '"><span class="trilho-txt">' + esc(D.texto.simulado) + '</span></a><div class="lic-duplo"><a class="lic-sec" href="' + D.url.regras + '">Ver as seis regras</a><button type="button" class="lic-sec" data-a="curso">Voltar para o curso</button></div></div>';
  }

  /* ---------- desenhar ---------- */
  function render(o) {
    o = o || {};
    if (!aberta || !A) return;
    var m = $('#lic-miolo', A), rola = $('.lic-rola', A), topoRolagem = rola ? rola.scrollTop : 0;
    m.innerHTML = st.tela === 'pergunta' ? telaPergunta() : st.tela === 'aviso' ? telaAviso() : telaFim();
    ajusta();
    if (st.tela === 'fim') E.arruma(A);
    var nova = $('.lic-rola', A);
    if (o.manter && nova) nova.scrollTop = topoRolagem;
    if (nova) nova.addEventListener('scroll', veMais);
    veMais();
    if (o.foco === 'resposta') {
      var r = $('#resposta', A);
      if (r) r.focus({ preventScroll: true });
      var boa = $('.lic-ops>.lic-errada~.lic-certa,.lic-ops>.lic-certa', A); if (boa) rolaAte(variar().q.tipo === 'ordem' ? $('.lic-ops', A) : boa);
      fala.textContent = st.resposta.certa ? 'Resposta certa.' : st.resposta.naoSei ? 'Veja o certo.' : 'Resposta errada. Veja o certo.';
    } else if (o.foco === 'titulo') {
      var h = $('#lic-h1', A); if (h) h.focus({ preventScroll: true });
      if (nova) nova.scrollTop = 0;
      fala.textContent = '';
    }
    setTimeout(veMais, 80);
  }
  function rolaAte(r) {
    var a = $('.lic-rola', A); if (!a) return;
    setTimeout(function () {
      var x = r.getBoundingClientRect(), y = a.getBoundingClientRect(), cabe = x.height + 20 <= y.height;
      var z = a.currentCSSZoom || 1, falta = cabe ? x.bottom - y.bottom + 14 : x.top - y.top - 8;
      if (falta > 1 || x.top < y.top) a.scrollBy({ top: (cabe && x.top < y.top ? x.top - y.top - 8 : falta) / z, behavior: 'auto' });
      veMais();
    }, 60);
  }

  /* ---------- o que a pessoa faz ---------- */
  function responder(naoSei) {
    if (st.resposta) return;
    var q = variar().q, eOrdem = q.tipo === 'ordem';
    if (!naoSei && !(eOrdem ? st.sequencia.length === 4 : st.escolha !== null)) return;
    var certa = !naoSei && (eOrdem ? st.sequencia.every(function (v, k) { return v === k; }) : !!q.opcoes[st.escolha].certa);
    st.primeira = st.revendo ? st.primeira : st.primeira.concat([certa]);
    st.seguidas = certa ? st.seguidas + 1 : 0;
    st.resposta = { certa: certa, naoSei: !!naoSei };
    st.lei = false; st.leu = false;
    render({ foco: 'resposta' });
  }
  function continuar() {
    var i = atual(), r = st.resposta;
    if (!r) return;
    var vezes = st.vezes.map(function (v, k) { return k === i ? v + 1 : v; });
    st.escolha = null; st.sequencia = []; st.resposta = null; st.lei = false; st.vezes = vezes;
    if (!st.revendo) {
      var fila = r.certa ? st.fila : st.fila.concat([i]);
      st.fila = fila;
      if (st.pos + 1 < TOTAL) { st.pos += 1; }
      else if (fila.length) { st.revendo = true; st.revFeitas = []; st.tela = 'aviso'; }
      else { st.tela = 'fim'; }
    } else {
      var f2 = r.certa ? st.fila.slice(1) : st.fila.slice(1).concat([i]);
      st.revFeitas = st.revFeitas.concat([r.certa]); st.fila = f2;
      if (!f2.length) { st.tela = 'fim'; st.revendo = false; }
    }
    depoisDeAvancar();
  }
  function depoisDeAvancar() {
    if (st.tela === 'fim') {
      var refeitas = [];
      st.primeira.forEach(function (ok, k) { if (!ok) refeitas.push(P[k].id); });
      guarda({ fez: true, em: E.hoje, acertos: st.primeira.filter(Boolean).length, parou: null, refeitas: refeitas });
    } else guardaParou();
    render({ foco: 'titulo' });
  }
  function atualizaConferir() {
    var q = variar().q, pronta = q.tipo === 'ordem' ? st.sequencia.length === 4 : st.escolha !== null;
    var b = $('[data-a="conferir"]', A); if (!b) return;
    if (pronta) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true');
  }
  function muda(ev) {
    var t = ev.target;
    if (!t || t.name !== 'lic-op' || st.resposta) return;
    st.escolha = +t.value;
    $$('.lic-opc', A).forEach(function (l) {
      var inp = $('input', l), on = inp && inp.checked;
      l.classList.toggle('lic-marcada', !!on);
    });
    atualizaConferir();
  }
  function tocaOrdem(i) {
    if (st.resposta) return;
    var s = st.sequencia;
    st.sequencia = s.indexOf(i) >= 0 ? s.filter(function (x) { return x !== i; }) : s.concat([i]);
    var q = variar().q;
    $$('[data-i]', A).forEach(function (b) {
      var k = +b.getAttribute('data-i'), p = st.sequencia.indexOf(k), nome = q.itens[k];
      b.classList.toggle('lic-marcada', p >= 0);
      b.setAttribute('aria-pressed', p >= 0 ? 'true' : 'false');
      b.setAttribute('aria-label', nome + (p >= 0 ? '. Escolhido em ' + (p + 1) + 'º lugar. Toque para tirar.' : '. Toque para escolher.'));
      $('.lic-mk', b).textContent = p >= 0 ? p + 1 : '';
    });
    atualizaConferir();
    fala.textContent = st.sequencia.length === 4 ? 'Os quatro estão escolhidos. Toque em Conferir.' : '';
  }
  function folha() {
    var f = document.createElement('div');
    f.className = 'lic-folha'; f.id = 'lic-folha';
    f.innerHTML = '<div class="lic-folha-in" role="alertdialog" aria-modal="true" aria-labelledby="lic-folha-t" aria-describedby="lic-folha-d"><h2 id="lic-folha-t">Parar por aqui?</h2><p id="lic-folha-d">O que você já fez fica guardado neste aparelho. Depois é só continuar.</p>' + trilho('Continuar a lição', 'data-a="ficar"') + '<button type="button" class="lic-sec" data-a="parar">Parar e guardar</button></div>';
    A.appendChild(f);
    $('#lic-miolo', A).setAttribute('inert', '');
    $('[data-a="ficar"]', f).focus();
  }
  function fechaFolha() {
    var f = $('#lic-folha', A); if (!f) return;
    f.parentNode.removeChild(f);
    var m = $('#lic-miolo', A); m.removeAttribute('inert');
    var x = $('[data-a="sair"]', m); if (x) x.focus();
  }
  function clica(ev) {
    var t = ev.target.closest('[data-a],[data-i]');
    if (!t || !A.contains(t)) return;
    if (t.hasAttribute('data-i')) { tocaOrdem(+t.getAttribute('data-i')); return; }
    var a = t.getAttribute('data-a');
    if (a === 'sair') folha();
    else if (a === 'ficar') fechaFolha();
    else if (a === 'parar') sai();
    else if (a === 'naosei') responder(true);
    else if (a === 'conferir') {
      if (t.getAttribute('aria-disabled') === 'true') { fala.textContent = variar().q.tipo === 'ordem' ? 'Toque nos quatro, do mais forte ao mais fraco.' : 'Escolha uma resposta primeiro.'; var p = $('.lic-opc input, .lic-opc[data-i]', A); if (p) p.focus(); return; }
      responder(false);
    } else if (a === 'continuar') continuar();
    else if (a === 'avisoOk') { st.tela = 'pergunta'; guardaParou(); render({ foco: 'titulo' }); }
    else if (a === 'lei') { st.lei = !st.lei; st.leu = true; render({ manter: true }); var b = $('[data-a="lei"]', A); if (b) b.focus({ preventScroll: true }); var l = $('#lic-lei', A), pn = $('#resposta', A); if (l && pn) pn.scrollTop = l.offsetTop - pn.offsetTop - 4; }
    else if (a === 'desce') { var rola = $('.lic-rola', A); if (rola) rola.scrollTo({ top: rola.scrollHeight, behavior: 'smooth' }); }
    else if (a === 'curso') sai();
  }
  function tecla(ev) {
    if (st.tela === 'pergunta' && !st.resposta && !$('#lic-folha', A) && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      var rs = $$('input[name="lic-op"]', A);
      if (/^[1-9]$/.test(ev.key) && rs[ev.key - 1]) { ev.preventDefault(); rs[ev.key - 1].focus(); rs[ev.key - 1].click(); return; }
      if (ev.key === 'Enter' && ev.target.name === 'lic-op' && st.escolha !== null) { ev.preventDefault(); responder(false); return; }
    }
    if (ev.key !== 'Escape') return;
    ev.preventDefault();
    if ($('#lic-folha', A)) fechaFolha(); else if (st.tela !== 'fim') folha(); else sai();
  }

  /* ---------- começo da página ---------- */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-lic-comecar]');
    if (b) { ev.preventDefault(); inicia(!!salvo().parou); return; }
    var r = ev.target.closest('[data-lic-recomeca]');
    if (r) { ev.preventDefault(); guarda({ parou: null }); pinta(); inicia(false); }
  });
  pinta();
  if (location.hash === '#comecar') {
    try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* segue */ }
    inicia(!!salvo().parou);
  }
}());


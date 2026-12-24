// Calendário (/quando-cai/…): pergunta "que dia cai o MEU", resposta grande, mês em grade, lista do mês,
// dia tocado e "guardar no calendário". Tudo sai de agenda.json (JSON embutido em #cal-dados), no próprio aparelho.
// Sem este arquivo a página continua legível: o HTML já traz o texto, os links e a tabela do ano.
(function () {
  'use strict';
  var E = window.Elphy, raiz = document.getElementById('cal'), dEl = document.getElementById('cal-dados');
  if (!E || !raiz || !dEl) return;
  var D = JSON.parse(dEl.textContent), AGENDA = D.dias, RESUMO = D.meses;
  var HOJE = E.hoje, TIPO = raiz.getAttribute('data-tipo'), PAG = raiz.getAttribute('data-sub');
  var EH_PAG = TIPO === 'dinheiro' && PAG !== 'tudo'; // página de um benefício só
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var BENEF = [['inss', 'INSS'], ['bolsa', 'Bolsa Família'], ['pdm', 'Pé-de-Meia'], ['pis', 'Abono do PIS'], ['fgts', 'FGTS']];
  var PAGINA = { inss: '/quando-cai/inss/', bolsa: '/quando-cai/bolsa-familia/', pdm: '/quando-cai/pe-de-meia/', pis: '/quando-cai/pis/', fgts: '/quando-cai/fgts/' };
  var SUBS = { concurso: [['tudo', 'Todos'], ['inscricao', 'Inscrições'], ['prova', 'Provas']], feriado: [['tudo', 'Todos'], ['certo', 'É feriado'], ['folga', 'Pode ter folga']] };
  var AZUL = 'var(--azul2)', VERDE = 'var(--verde2)', ROXO = '#7C4DBC', LARANJA = '#B85C00', TINTA = 'var(--tinta)', VERM = 'var(--verm)', CINZA = 'var(--cinza)';
  // a marca de cada tipo de data na grade: faixa, bolinha, anel, quadrado ou losango. Cada uma tem a sua e é sempre a mesma.
  var LOS = 'rotate(45deg) scale(.9)';
  var MARCA = {
    inss: { cor: AZUL, faixa: true, esp: 8, letra: '#FFFFFF', passado: 'rgba(10,115,173,.3)' },
    pdm: { cor: VERDE, faixa: true, esp: 5, letra: '#17330A', passado: 'rgba(73,168,0,.32)' },
    bolsa: { cor: ROXO, raio: '50%', gira: 'none' },
    fgts: { cor: AZUL, raio: '50%', gira: 'none', vazio: true },
    pis: { cor: LARANJA, raio: '2px', gira: 'none' },
    inscricao: { cor: TINTA, raio: '2px', gira: LOS, vazio: true },
    prova: { cor: TINTA, raio: '2px', gira: LOS },
    certo: { cor: VERM, raio: '50%', gira: 'none' },
    folga: { cor: VERM, raio: '50%', gira: 'none', vazio: true }
  };
  var NOME_SINAL = [['inss', 'INSS'], ['pdm', 'Pé-de-Meia'], ['bolsa', 'Bolsa Família'], ['fgts', 'FGTS'], ['pis', 'Abono do PIS'], ['inscricao', 'Fim da inscrição'], ['prova', 'Prova'], ['certo', 'Feriado'], ['folga', 'Pode ter folga']];
  var FALTA = { tudo: 'os dias do Pé-de-Meia de quem vai estudar em 2027. Entram aqui quando sair o calendário oficial.', pdm: 'os dias de quem vai estudar em 2027. Entram aqui quando sair o calendário oficial.' };
  var IC_IR = '<svg class="ic" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5.500l6.500 6.500L9 18.500"/></svg>';

  /* ---------- datas (sem new Date de texto: depende do fuso) ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var nb = function (s) { return String(s).replace(/ /g, '\u00a0'); };
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var utc = function (s) { return new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8))); };
  var iso = function (d) { return d.toISOString().slice(0, 10); };
  var soma = function (s, n) { var d = utc(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  var dow = function (s) { return utc(s).getUTCDay(); };
  var ext = function (s) { var d = +s.slice(8); return (d === 1 ? '1º' : d) + ' de ' + MESES[+s.slice(5, 7) - 1]; };
  var extAno = function (s) { return ext(s) + ' de ' + s.slice(0, 4); };
  var kick = function (k) { return k.charAt(0) + k.slice(1).toLowerCase(); };
  var rem = function (px) { return (px / 16) + 'rem'; };
  // o calendário vai de dezembro de 2026 (0) a dezembro de 2027 (12)
  var mesDe = function (s) { return Math.max(0, Math.min(12, (+s.slice(0, 4) - 2026) * 12 + +s.slice(5, 7) - 12)); };
  var chave = function (m) { return m === 0 ? '2026-12' : '2027-' + (m < 10 ? '0' : '') + m; };
  var withHoje = function (u) { var h = new URLSearchParams(location.search).get('hoje'); return h && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? u + (u.indexOf('?') < 0 ? '?' : '&') + 'hoje=' + h : u; };

  /** "Final 1 no dia 22, final 2 no dia 23" vira uma linha por final: "Final 1: dia 22" */
  function linhaTxt(t) {
    var R = /(Final|Finais) (\d(?:, \d)*(?: e \d)?) no dia (\d+º?)/gi;
    return (t || '').split('\n').map(function (l) {
      var ms = Array.from(l.matchAll(R));
      if (ms.length && l.replace(R, '').replace(/[ ,.]/g, '') === '') return ms.map(function (m) { var x = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() + ' ' + m[2] + ': '; return (m[2].length > 8 ? x : nb(x)) + nb('dia ' + m[3]); }).join('\n');
      return l.replace(/\b(final|finais) \d(?:, \d)*(?: e \d)?/gi, function (x) { return nb(x); }).replace(/\bdia (\d+º?)/g, 'dia\u00a0$1');
    }).join('\n');
  }

  /* ---------- estado ---------- */
  var S = { m: mesDe(HOJE), dia: null, filtro: 'tudo', b: null, f: null, e: null };
  var q = new URLSearchParams(location.search), dQ = q.get('dia');
  var temDQ = dQ && /^\d{4}-\d\d-\d\d$/.test(dQ);
  if (temDQ) { S.m = mesDe(dQ); S.dia = dQ; }
  var okEscolha = function (c) {
    if (!c || typeof c !== 'object' || !PAGINA[c.b]) return false;
    if (c.b === 'bolsa') return typeof c.e === 'number' && c.e >= 0 && c.e <= 9;
    if (c.b === 'inss') return (c.f === 'min' || c.f === 'mais') && typeof c.e === 'number' && c.e >= 0 && c.e <= 9;
    return typeof c.e === 'number' && c.e >= 1 && c.e <= 12;
  };
  var salvo = E.le('meu-calendario', null);
  if (okEscolha(salvo) && (!EH_PAG || salvo.b === PAG)) { S.b = salvo.b; S.f = salvo.f || null; S.e = typeof salvo.e === 'number' ? salvo.e : null; }
  if (EH_PAG) S.b = PAG;

  var benef = function () { return S.b; };
  var pronto = function () { var b = benef(); return !!b && S.e !== null && (b !== 'inss' || !!S.f); };
  var subAtual = function () { return TIPO === 'dinheiro' ? PAG : (TIPO === 'tudo' ? 'tudo' : S.filtro); };
  var serve = function (e) { var s = subAtual(); return (TIPO === 'tudo' || e.tipo === TIPO) && (s === 'tudo' || e.sub === s); };
  var nomeBenef = function (k) { return BENEF.filter(function (x) { return x[0] === k; })[0][1]; };
  var guarda = function () { E.grava('meu-calendario', pronto() ? { b: S.b, f: S.f, e: S.e } : null); };

  /* ---------- a resposta: a próxima data de quem escolheu, da mesma agenda da grade ---------- */
  function fim(tit, linha, mais, d) { return { tit: tit, linha: linha, mais: mais || '', d: d || '' }; }
  function resposta(b, f, e) {
    var ls = AGENDA.filter(function (x) { return x.sub === b; });
    var no = function (d) { var w = SEMANA[dow(d)]; return d === HOJE ? 'hoje, ' + nb(ext(d)) : (/^s.bado|^domingo/.test(w) ? 'no ' : 'na ') + w + ', ' + nb(ext(d)); };
    var x1 = function (d) { return nb(ext(d)); };
    var mes = MESES[e - 1];
    var meus = ls.filter(function (x) { return (b === 'inss' ? x.q[f] : b === 'bolsa' ? x.q.nis : x.q.m).indexOf(e) >= 0; });
    var p = meus.filter(function (x) { return x.d >= HOJE; })[0], u = meus.filter(function (x) { return x.d < HOJE; }).pop();
    var dp = p && meus.filter(function (x) { return x.d > p.d; })[0];
    if (b === 'inss') {
      var quem = 'Final ' + e + ', ' + (f === 'min' ? 'até 1 salário mínimo.' : 'mais que 1 salário mínimo.');
      return p ? fim('Seu INSS cai ' + no(p.d) + '.', p.nome + '. ' + quem, dp && 'Depois, em ' + x1(dp.d) + '.', p.d) : fim('Ainda não temos a sua próxima data.', quem, 'O calendário do ano seguinte ainda não está aqui.');
    }
    if (b === 'bolsa') {
      return p ? fim('Seu Bolsa Família cai ' + no(p.d) + '.', 'Final ' + e + ' do NIS.', dp && 'Depois, em ' + x1(dp.d) + '.', p.d) : fim('Ainda não temos a sua próxima data.', 'Final ' + e + ' do NIS.', 'O calendário do ano seguinte ainda não está aqui.');
    }
    if (b === 'pdm') {
      var per = ls.filter(function (x) { return !x.q.m.length && x.d >= HOJE; })[0];
      var meio = u && ls.some(function (x) { return !x.q.m.length && x.d > u.d && x.d < HOJE && (!per || x.linha !== per.linha); });
      var ant = u && !meio ? 'O anterior caiu em ' + x1(u.d) + '.' : '';
      var faixa = per && / De (\d.*) a (.*)\.$/.exec(per.linha);
      var vai = faixa ? 'vai de ' + nb(faixa[1]) + ' a ' + nb(faixa[2]) + '.' : '';
      var saindo = per && ls.filter(function (x) { return x.linha === per.linha; })[0].d <= HOJE;
      return p ? fim('Seu Pé-de-Meia cai ' + no(p.d) + '.', p.linha, ant, p.d)
        : per ? fim((saindo ? 'O pagamento está saindo: ' : 'O próximo pagamento ') + vai, per.linha.replace(/ De \d.*$/, ''), ant, per.d)
          : fim('Ainda não temos a próxima data do Pé-de-Meia.', 'Conferimos em ' + nb(extAno(D.conf)) + '.', ant);
    }
    if (b === 'pis') {
      var velho = ls.filter(function (x) { return !x.q.m.length && x.d >= HOJE; })[0];
      var extra = velho ? 'O abono de ' + velho.d.slice(0, 4) + (velho.d.slice(0, 4) === HOJE.slice(0, 4) && !u ? ' ainda' : '') + ' pode ser sacado até ' + x1(velho.d) + '.' : '';
      return p ? fim('Seu abono começa a ser pago ' + no(p.d) + '.', 'Para quem tem direito e nasceu em ' + mes + '.', extra, p.d)
        : fim('Seu abono já foi liberado.', u ? 'Quem nasceu em ' + mes + ' pode sacar desde ' + x1(u.d) + '.' : 'Quem nasceu em ' + mes + ' já pode sacar.', velho ? 'O último dia para sacar é ' + x1(velho.d) + '.' : 'Confira no aplicativo da Carteira de Trabalho Digital até quando dá para sacar.');
    }
    var ult = meus.filter(function (x) { return /LTIMO/.test(x.kick) && x.d >= HOJE; })[0], ab = meus.filter(function (x) { return /ABRE/.test(x.kick) && x.d >= HOJE; })[0], regra = 'Só para quem escolheu o saque-aniversário.';
    if (ult && (!ab || ab.d > ult.d)) return fim('Quem nasceu em ' + mes + ' pode sacar até ' + (ult.d === HOJE ? 'hoje, ' : SEMANA[dow(ult.d)] + ', ') + x1(ult.d) + '.', regra, '', ult.d);
    return ab ? fim('O seu saque abre ' + no(ab.d) + '.', 'Quem nasceu em ' + mes + ' pode sacar até ' + ((/Até (.*)\.$/.exec(ab.linha) || ['', ''])[1]) + '.', regra, ab.d) : fim('Ainda não temos a sua próxima data.', regra, '');
  }
  /** todas as próximas datas da pessoa, para o arquivo do calendário do celular */
  function eventos(b, f, e) {
    var ls = AGENDA.filter(function (x) { return x.sub === b && x.d >= HOJE; }), url = location.origin + location.pathname, out = [], vistos = {};
    var poe = function (dia, titulo, texto) { var k = dia + titulo; if (!vistos[k]) { vistos[k] = 1; out.push({ dia: dia, titulo: titulo, texto: texto, url: url }); } };
    ls.forEach(function (x) {
      if (b === 'inss') { if (x.q[f].indexOf(e) >= 0) poe(x.d, x.nome + ', final ' + e, x.linha); }
      else if (b === 'bolsa') { if (x.q.nis.indexOf(e) >= 0) poe(x.d, x.nome + ', final ' + e, x.linha); }
      else if (x.q.m.length) { if (x.q.m.indexOf(e) >= 0) poe(x.d, b === 'pdm' ? 'Pé-de-Meia (nascidos em ' + MESES[e - 1] + ')' : x.nome + ': ' + kick(x.kick).charAt(0).toLowerCase() + kick(x.kick).slice(1), x.linha); }
      else if (b === 'pdm') { var m = / De (\d.*) a (.*)\.$/.exec(x.linha); poe(x.d, 'Pé-de-Meia: período de pagamento' + (m ? ' (de ' + m[1] + ' a ' + m[2] + ')' : ''), x.linha.replace(/ De \d.*$/, '')); }
    });
    return out;
  }

  /* ---------- a pergunta e a resposta ---------- */
  var ficha = function (acao, v, texto, on) { return '<button type="button" class="cal-ficha" data-acao="' + acao + '" data-v="' + esc(v) + '" aria-pressed="' + !!on + '">' + esc(texto) + '</button>'; };
  function htmlQ() {
    var b = benef();
    if (pronto()) {
      var r = resposta(b, S.f, S.e), ev = r.d ? eventos(b, S.f, S.e) : [];
      var troca = EH_PAG ? (b === 'inss' || b === 'bolsa' ? 'Trocar o final' : 'Trocar o mês') : 'Trocar o benefício';
      var h = '<section class="cartao ' + (r.d ? 'f-verde' : 'f-gema') + ' cal-resp" data-resposta role="status"><h2 tabindex="-1">' + esc(r.tit) + '</h2><p>' + esc(r.linha) + '</p>' + (r.mais ? '<p>' + esc(r.mais) + '</p>' : '');
      if (r.d) {
        h += '<button type="button" class="segunda" data-acao="ver" data-v="' + esc(r.d) + '"><span>Ver no calendário</span>' + IC_IR + '</button>';
      }
      if (ev.length) {
        h += '<div class="cal-guardar"><button type="button" class="segunda" data-guardar="' + esc(JSON.stringify(ev)) + '" data-nome="elphy-' + b + '"><span>Guardar no meu calendário</span>' + IC_IR + '</button>'
          + '<a class="cal-link" href="' + esc(E.google(ev[0])) + '" target="_blank" rel="noopener">Ou guardar a próxima data no Google Agenda</a>'
          + '<p class="miudo">O arquivo já vem com um aviso para um dia antes, às 9h. Não pede nome nem e-mail.</p><p role="status" hidden></p></div>';
      }
      h += '<button type="button" class="cal-link" data-acao="trocar">' + troca + '</button>';
      return h + '</section>';
    }
    var titulo = EH_PAG && b ? 'Que dia sai o seu ' + nomeBenef(b) + '?' : 'Qual é o seu benefício?';
    var s = '<section class="cartao f-espuma cal-card"><h2 class="cal-h">' + titulo + '</h2>';
    if (!EH_PAG) s += '<div class="cal-fichas">' + BENEF.map(function (x) { return ficha('benef', x[0], x[1], b === x[0]); }).join('') + '</div>';
    if (b === 'inss') {
      var temE = S.e !== null;
      s += '<h3 class="cal-h3">Quanto você recebe?</h3><div class="cal-fichas" id="cal-faixa">' + ficha('faixa', 'min', 'Até 1 salário mínimo', S.f === 'min') + ficha('faixa', 'mais', 'Mais que o mínimo', S.f === 'mais') + '</div>'
        + '<h3 class="cal-h3" id="cal-fim">Qual é o final do seu benefício?</h3><p class="cal-ajuda">É o último número antes do traço. Em 123.456.789-0, o final é 9.</p>'
        + '<div class="cal-g5">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return ficha('num', n, n, S.e === n); }).join('') + '</div>';
      if (temE !== !!S.f) s += '<p class="cal-falta">' + (temE ? 'Falta dizer quanto você recebe.' : 'Agora toque no final.') + '</p>';
    } else if (b === 'bolsa') {
      s += '<h3 class="cal-h3">Qual é o final do seu NIS?</h3><p class="cal-ajuda">É o último número do NIS de quem recebe em nome da família.</p>'
        + '<div class="cal-g5">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return ficha('num', n, n, S.e === n); }).join('') + '</div>';
    } else if (b === 'pdm' || b === 'pis' || b === 'fgts') {
      s += '<h3 class="cal-h3">Em que mês ' + (b === 'pdm' ? 'o estudante' : 'você') + ' nasceu?</h3><div class="cal-gm">' + MESES.map(function (n, k) { return ficha('mes', k + 1, n, S.e === k + 1); }).join('') + '</div>';
    }
    return s + '</section>';
  }
  function renderQ(foco) {
    var el = $('#cal-q'); el.innerHTML = htmlQ();
    if (foco) { var a = $('#cal-q [data-acao="' + foco[0] + '"][data-v="' + foco[1] + '"]'); if (a) a.focus({ preventScroll: true }); else { var h = $('#cal-q [data-resposta] h2'); if (h) h.focus({ preventScroll: true }); } }
  }

  /* ---------- o mês ---------- */
  function mesAtual() { return chave(S.m); }
  var diaSel = function () { return S.dia === null ? (mesAtual() === HOJE.slice(0, 7) ? HOJE : '') : S.dia; };
  function trilhos(semana) { return ['inss', 'pdm'].filter(function (k) { return AGENDA.some(function (e) { return e.sub === k && semana.indexOf(e.d) >= 0 && serve(e); }); }); }
  function celula(s, marcado, semana) {
    var es = AGENDA.filter(function (e) { return e.d === s && serve(e); }), hoje = s === HOJE, foi = s < HOJE, folga = es.some(function (e) { return e.tipo === 'feriado' && !e.vago; });
    var paga = function (sub, d) { return AGENDA.some(function (e) { return e.sub === sub && e.d === d && serve(e); }); };
    var ks = trilhos(semana), n = ks.length, w = dow(s), prox = soma(s, 1), ultimoMes = prox.slice(0, 7) !== s.slice(0, 7);
    var temPt = semana.some(function (d) { return AGENDA.some(function (e) { return e.d === d && serve(e) && !MARCA[e.sub].faixa; }); });
    var fimPx = temPt ? 41 + 11 * n + 9 : n ? 41 + 11 * (n - 1) + 8 : 0, alt = Math.max(62, fimPx + 4), altPc = Math.max(84, 6 + 36 + 3 + n * 27 + (temPt ? 15 : 0) + 8);
    var faixas = '', pcs = '';
    ks.forEach(function (k, i) {
      var tem = es.some(function (e) { return e.sub === k; });
      if (!tem) { pcs += '<span class="cal-pc-t" style="background:transparent"></span>'; return; }
      var a = paga(k, soma(s, -1)), b = paga(k, prox), m = MARCA[k], nome = NOME_SINAL.filter(function (x) { return x[0] === k; })[0][1];
      var raio = (a ? '0 ' : '4px ') + (b ? '0 0 ' : '4px 4px ') + (a ? '0' : '4px');
      faixas += '<span class="cal-fx" data-k="' + k + '" style="top:' + rem(41 + 11 * i + (8 - m.esp) / 2) + ';left:' + (a ? '0' : 'calc(50% - ' + rem(13) + ')') + ';right:' + (b ? '0' : 'calc(50% - ' + rem(13) + ')') + ';height:' + rem(m.esp) + ';border-radius:' + raio + ';background:' + m.cor + '"></span>';
      var texto = (!a || w === 0 || +s.slice(8) === 1) ? nome : '';
      pcs += '<span class="cal-pc-t' + (!a && !b ? ' sozinho' : '') + '" style="z-index:' + (texto ? 2 : 1) + ';margin:0 ' + (b ? (w === 6 || ultimoMes ? '-5px' : '-10px') : '-5px') + ' 0 -5px;border-radius:' + ((a ? '0 ' : '10px ') + (b ? '0 0 ' : '10px 10px ') + (a ? '0' : '10px')) + ';background:' + (foi ? m.passado : m.cor) + ';color:' + (foi ? TINTA : m.letra) + '">' + texto + '</span>';
    });
    var pts = es.filter(function (e) { return !MARCA[e.sub].faixa; }).slice(0, 4).map(function (e) { var m = MARCA[e.sub]; return '<span class="cal-pt" style="border-color:' + m.cor + ';background:' + (e.vago || m.vazio ? 'transparent' : m.cor) + ';border-radius:' + m.raio + ';transform:' + m.gira + '"></span>'; }).join('');
    var nome = SEMANA[w] + ', ' + ext(s) + (hoje ? ', hoje' : '') + (es.length ? '. ' + es.map(function (e) { return e.nome; }).join(', ') : '');
    var num = hoje ? '<span class="cal-n bola">' + (+s.slice(8)) + '</span>' : '<span class="cal-n" style="color:' + (foi ? CINZA : folga ? 'var(--verm2)' : TINTA) + '">' + (+s.slice(8)) + '</span>';
    return '<button type="button" class="cal-dia' + (foi ? ' foi' : '') + (hoje ? ' hoje' : '') + '" data-acao="dia" data-v="' + s + '" aria-pressed="' + marcado + '" aria-label="' + esc(nome) + '" style="--alt:' + rem(alt) + ';--altpc:' + rem(altPc) + '">' + num + faixas
      + '<span class="cal-pcs" aria-hidden="true">' + pcs + '</span>'
      + '<span class="cal-pontos" aria-hidden="true" style="top:' + rem(41 + 11 * n) + ';opacity:' + (foi ? 0.45 : 1) + '">' + pts + '</span></button>';
  }
  function renderGrade() {
    var mes = mesAtual(), total = new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5), 0)).getUTCDate(), sem1 = dow(mes + '-01'), dia = diaSel();
    var dias = []; for (var k = 0; k < total; k++) dias.push(mes + '-' + (k + 1 < 10 ? '0' : '') + (k + 1));
    var html = ''; for (var v = 0; v < sem1; v++) html += '<span></span>';
    dias.forEach(function (d, k2) { var ini = k2 - ((sem1 + k2) % 7); html += celula(d, d === dia, dias.slice(Math.max(0, ini), ini + 7)); });
    $('#cal-grade').innerHTML = html;
    // a legenda diz o nome de cada sinal que aparece neste mês, e só esses
    var noMes = AGENDA.filter(function (e) { return serve(e) && e.d.slice(0, 7) === mes; });
    $('#cal-leg').innerHTML = NOME_SINAL.filter(function (x) { return noMes.some(function (e) { return e.sub === x[0]; }); }).map(function (x) {
      var m = MARCA[x[0]];
      var i = m.faixa ? '<i style="width:' + rem(18) + ';height:' + rem(m.esp) + ';border-width:0;border-radius:4px;background:' + m.cor + '"></i>'
        : '<i style="width:' + rem(9) + ';height:' + rem(9) + ';margin:0 ' + (m.gira === 'none' ? '0' : '2px') + ';border-width:' + rem(2.5) + ';border-color:' + m.cor + ';border-radius:' + m.raio + ';transform:' + m.gira + ';background:' + (m.vazio ? 'transparent' : m.cor) + '"></i>';
      return '<span>' + i + x[1] + '</span>';
    }).join('');
  }
  function renderCab() {
    var mes = mesAtual();
    $('#cal-mes-tit').innerHTML = cap(MESES[+mes.slice(5) - 1]) + ' <span>' + mes.slice(0, 4) + '</span>';
    $('[data-acao="antes"]').disabled = S.m === 0; $('[data-acao="depois"]').disabled = S.m === 12;
    $('[data-acao="hoje"]').hidden = mes === HOJE.slice(0, 7);
  }

  /* ---------- o que cai no dia e no mês ---------- */
  var barra = function (e) { return MARCA[e.sub].cor; };
  var corRotulo = function (tipo) { return tipo === 'feriado' ? ' goiaba' : tipo === 'concurso' ? ' cal-tinta' : ''; };
  function textos(e, linha) { return '<span class="linha-txt"><span class="rotulo' + corRotulo(e.tipo) + '">' + esc(kick(e.kick)) + '</span><b>' + esc(e.nome) + '</b>' + (linha ? '<span class="cal-pre">' + esc(linha) + '</span>' : '') + '</span>'; }
  var aindaDa = function (l) { return l.every(function (e) { return AGENDA.some(function (x) { return x.conc === e.conc && x.kick === 'FIM DA INSCRIÇÃO' && x.d >= HOJE; }); }); };
  function nadaTxt(sub) {
    return ({ inscricao: 'Nenhum fim de inscrição', prova: 'Nenhuma prova', folga: 'Nenhum dia de folga' })[sub] || ({ tudo: 'Nada marcado', concurso: 'Nenhum prazo nem prova', dinheiro: sub === 'fgts' ? 'Nenhuma data do FGTS' : sub === 'tudo' ? 'Nenhum pagamento' : 'Nenhum pagamento do ' + nomeBenefSub(sub), feriado: 'Nenhum feriado' })[TIPO];
  }
  function nomeBenefSub(sub) { return ({ inss: 'INSS', bolsa: 'Bolsa Família', pdm: 'Pé-de-Meia', pis: 'Abono do PIS' })[sub] || sub; }
  function renderDia() {
    var dia = diaSel(), el = $('#cal-dia');
    if (!dia) { el.innerHTML = ''; return; }
    var doDia = AGENDA.filter(function (e) { return e.d === dia && serve(e); }), sub = subAtual();
    var h = '<section class="cartao f-gema"><h2 class="cal-dtit">' + (dia === HOJE ? 'Hoje, ' : cap(SEMANA[dow(dia)]) + ', ') + ext(dia) + '</h2>';
    var provas = doDia.filter(function (e) { return e.kick === 'PROVA PREVISTA'; });
    if (provas.length > 1) h += '<p class="cal-duas">Duas provas no mesmo dia. ' + (aindaDa(provas) ? 'Confira os dois editais antes de pagar as duas inscrições.' : 'Confira o horário e o local de cada uma.') + '</p>';
    if (doDia.length) {
      h += '<div class="cal-itens">' + doDia.map(function (e) {
        var t = '<span class="cal-barra" style="background:' + barra(e) + '"></span>' + textos(e, linhaTxt(e.linha));
        return e.conc ? '<a class="cal-it" href="/concursos/' + esc(e.conc) + '/">' + t + IC_IR + '</a>' : '<div class="cal-it">' + t + '</div>';
      }).join('') + '</div>';
    } else {
      var prox = AGENDA.filter(function (e) { return e.d > dia && serve(e); })[0];
      h += '<p>' + nadaTxt(sub) + ' neste dia.' + (prox ? ' A próxima data é ' + ext(prox.d) + '.' : '') + '</p>';
    }
    if (pronto()) { var r = resposta(benef(), S.f, S.e); if (r.d && r.d !== dia && doDia.some(function (e) { return e.sub === benef(); })) h += '<p>Aqui aparece a data de todo mundo. A sua é ' + ext(r.d) + '.</p>'; }
    if (doDia.some(function (e) { return e.vago; })) h += '<p class="cal-folga">Depende do lugar e da empresa.</p>';
    if (doDia.some(function (e) { return e.sub === 'inss'; })) h += '<button type="button" class="elo" data-acao="final">Qual é o meu final?</button>';
    el.innerHTML = h + '</section>';
  }
  function vizinhas(mes) {
    var foi = AGENDA.filter(function (e) { return serve(e) && e.d.slice(0, 7) === mes && e.d < HOJE; }).pop(), vem = AGENDA.filter(function (e) { return serve(e) && e.d >= HOJE && e.d.slice(0, 7) > mes; })[0];
    return (foi ? (foi.sub === 'bolsa' && foi.linha === 'Todos os finais do NIS no mesmo dia.' ? ' Em ' + MESES[+foi.d.slice(5, 7) - 1] + ', todos os finais caíram no dia ' + (+foi.d.slice(8) === 1 ? '1º' : +foi.d.slice(8)) + '.' : ' A última data foi ' + ext(foi.d) + '.') : '') + (vem ? ' A próxima é ' + ext(vem.d) + '.' : '');
  }
  function itemMes(e) {
    var de = e.de, ate = e.ate || de, todo = e.kick === 'SAQUE ABERTO';
    var dia = todo ? 'mês' : +de.slice(8), sub = todo ? 'todo' : ate === de ? SEMANA[dow(de)].slice(0, 3) : 'a ' + (ate.slice(0, 7) === de.slice(0, 7) ? +ate.slice(8) : (+ate.slice(8) === 1 ? '1º' : +ate.slice(8)) + ' ' + MESES[+ate.slice(5, 7) - 1].slice(0, 3));
    var corpo = '<span class="cal-data t-' + e.tipo + (todo ? ' todo' : '') + '"><b>' + dia + '</b><small>' + esc(sub) + '</small></span>' + textos(e, linhaTxt(e.linha));
    return e.conc ? '<a class="linha" href="/concursos/' + esc(e.conc) + '/">' + corpo + IC_IR + '</a>' : '<div class="linha">' + corpo + '</div>';
  }
  function renderLista() {
    var mes = mesAtual(), atual = mes === HOJE.slice(0, 7), nome = MESES[+mes.slice(5) - 1], tipo = TIPO, sub = subAtual();
    var so = tipo === 'dinheiro' && sub !== 'tudo' ? nomeBenefSub(sub) : '';
    var abriu = function (e) { return atual && e.kick === 'ABRE O SAQUE' && e.de < HOJE ? Object.assign({}, e, { kick: 'SAQUE ABERTO', ate: HOJE }) : e; };
    var doMes = RESUMO.map(abriu).filter(function (e) { return e.de.slice(0, 7) === mes && serve(e) && (!atual || e.ate >= HOJE); });
    var titulo = so ? so + (atual ? ' até o fim de ' : ' em ') + nome : (atual ? 'Até o fim de ' : tipo === 'tudo' ? 'Tudo de ' : tipo === 'dinheiro' ? 'Pagamentos de ' : sub === 'inscricao' ? 'Inscrições que fecham em ' : sub === 'prova' ? 'Provas de ' : tipo === 'concurso' ? 'Concursos de ' : sub === 'folga' ? 'Pode ter folga em ' : 'Feriados de ') + nome;
    // no mês de hoje, avisa o dia do Pé-de-Meia que já passou
    var passou = function (e) { return atual && e.nome === 'Pé-de-Meia' ? Object.assign({}, e, { linha: e.linha.replace(/: dia (\d+)\./g, function (x, d) { return +d < +HOJE.slice(8) ? ': dia ' + d + ' (já passou).' : x; }) }) : e; };
    var h = '<div class="cabeca"><h2 class="t2">' + titulo + '</h2></div>';
    if (doMes.some(function (e) { return e.sub === 'inss'; })) h += '<button type="button" class="elo" data-acao="final">Qual é o meu final?</button>';
    if (doMes.length) {
      h += '<div class="cal-lista-itens ' + (doMes.length === 1 ? 'cal-1c' : 'cal-2c') + '">' + doMes.map(passou).map(itemMes).join('') + '</div>';
    } else {
      var insc = AGENDA.filter(function (e) { return e.d >= HOJE && e.kick === 'FIM DA INSCRIÇÃO'; });
      var abertos = tipo === 'concurso' && sub !== 'prova' && insc.length > 0 && atual;
      var inscTxt = insc.length ? 'A nossa lista tem ' + (insc.length === 1 ? 'uma inscrição aberta. Ela fecha em ' : insc.length + ' inscrições abertas. ' + (insc[1].d === insc[0].d ? 'As primeiras fecham em ' : 'A primeira fecha em ')) + ext(insc[0].d) + '.' : '';
      h += '<p class="cal-vazio">' + (abertos ? inscTxt : nadaTxt(sub) + (atual ? ' até o fim de ' : ' em ') + nome + '.' + (sub === 'tudo' ? '' : vizinhas(mes))) + '</p>';
      if (abertos) h += '<a class="segunda" href="/concursos/"><span>Ver inscrições abertas</span>' + IC_IR + '</a>';
    }
    $('#cal-lista').innerHTML = h;
  }
  function renderProx() {
    var el = $('#cal-prox'), tipo = TIPO, sub = subAtual(), mes = mesAtual(), atual = mes === HOJE.slice(0, 7);
    var dp = AGENDA.filter(function (e) { return e.d >= HOJE && e.kick === 'PROVA PREVISTA'; });
    var temProvas = tipo === 'tudo' || (tipo === 'concurso' && sub !== 'inscricao');
    var circ = function (e, linha) {
      var c = '<span class="cal-data t-' + e.tipo + '"><b>' + (+e.d.slice(8)) + '</b><small>' + MESES[+e.d.slice(5, 7) - 1].slice(0, 3) + '</small></span>' + textos(e, linha);
      return e.conc ? '<a class="linha" href="/concursos/' + esc(e.conc) + '/">' + c + IC_IR + '</a>' : '<div class="linha">' + c + '</div>';
    };
    var h = '';
    if (temProvas) {
      el.setAttribute('data-movel', tipo === 'concurso' && atual && dp.length ? '1' : '0');
      if (!dp.length) { el.innerHTML = ''; return; }
      var ds = dp.map(function (e) { return e.d; }), dup = ds.filter(function (d, k) { return ds.indexOf(d) !== k; });
      h = '<div class="cabeca"><h2 class="t2">Próximas provas</h2></div>';
      if (dup.length) h += '<p class="cal-ajuda" style="color:var(--tinta)">' + (dup.length === 1 ? 'Duas provas no mesmo dia: ' : 'Dias com duas provas cada: ') + dup.map(ext).join(' e ') + '. ' + (dup.every(function (d) { return aindaDa(AGENDA.filter(function (e) { return e.d === d && e.kick === 'PROVA PREVISTA'; })); }) ? 'Confira os editais antes de pagar as duas inscrições.' : 'Confira o horário e o local de cada uma.') + '</p>';
      h += '<div class="linhas">' + dp.map(function (e) { return circ(e, ''); }).join('') + '</div>';
    } else {
      el.setAttribute('data-movel', '0');
      var pd = AGENDA.filter(function (e) { return e.d > HOJE && serve(e); }).slice(0, 5);
      if (!pd.length) { el.innerHTML = ''; return; }
      var tit = ({ dinheiro: 'Próximas datas', concurso: 'Inscrições que fecham', feriado: sub === 'folga' ? 'Pode ter folga' : 'Próximos feriados' })[tipo] || '';
      h = '<div class="cabeca"><h2 class="t2">' + tit + '</h2></div><div class="linhas">' + pd.map(function (e) { return circ(e, linhaTxt(e.linha)); }).join('') + '</div>';
    }
    el.innerHTML = h;
  }
  function renderNotas() {
    var sub = subAtual(), el = $('#cal-notas');
    var inss = TIPO !== 'concurso' && TIPO !== 'feriado' && (sub === 'tudo' || sub === 'inss'), falta = TIPO === 'tudo' || TIPO === 'dinheiro' ? FALTA[sub] || '' : '';
    el.innerHTML = inss || falta ? '<div class="cal-nota">' + (inss ? '<p id="cal-final"><b>Qual é o meu final do INSS?</b> É o último número do benefício antes do traço. Em 123.456.789-0, o final é 9.</p>' : '') + (falta ? '<p><b>O que ainda falta:</b> ' + falta + '</p>' : '') + '</div>' : '';
  }
  function renderPd() { // Pé-de-Meia em dezembro (só na página dele)
    document.querySelectorAll('.cal-pd').forEach(function (li) {
      var d = li.getAttribute('data-d'), s = li.querySelector('.cal-pd-s');
      li.classList.toggle('hoje', d === HOJE); li.classList.toggle('foi', d < HOJE);
      s.innerHTML = d === HOJE ? 'Hoje<span class="cal-hj" aria-hidden="true"></span>' : d < HOJE ? 'Já passou' : '';
    });
  }
  function renderCal() { renderCab(); renderGrade(); renderDia(); renderLista(); renderProx(); renderNotas(); }
  function renderTudo() { renderQ(); renderCal(); renderPd(); }

  /* ---------- rolagem e lugares ---------- */
  function mostraDia() {
    setTimeout(function () {
      var a = $('#cal-dia'); if (!a || a.closest('#cal-lado') || !a.firstChild) return;
      var x = a.getBoundingClientRect(), g = $('#cal-grade [aria-pressed="true"]') || $('#cal-grade');
      var falta = Math.min(x.bottom - (innerHeight - 100) + 14, g.getBoundingClientRect().top - 8);
      if (falta > 0) window.scrollBy({ top: falta, behavior: 'smooth' });
    }, 60);
  }
  var mq = window.matchMedia('(min-width:1280px)');
  function lugar() {
    var lado = $('#cal-lado'); if (!lado) return;
    [['q', 'cal-q'], ['dia', 'cal-dia'], ['prox', 'cal-prox']].forEach(function (p) {
      var el = document.getElementById(p[1]), anc = $('[data-ancora="' + p[0] + '"]'); if (!el || !anc) return;
      if (mq.matches) lado.appendChild(el); else if (el.parentNode !== anc.parentNode) anc.parentNode.insertBefore(el, anc.nextSibling);
    });
  }
  function sobeResposta() { var a = $('#cal-q'); if (a && a.getBoundingClientRect().top < 0 && !a.closest('#cal-lado')) a.scrollIntoView({ behavior: 'smooth', block: 'start' }); }

  /* ---------- toques ---------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-acao],[data-filtro]');
    if (!t || !t.closest('#cal,#cal-lado')) return;
    var acao = t.getAttribute('data-acao'), v = t.getAttribute('data-v');
    if (t.hasAttribute('data-filtro')) {
      S.filtro = t.getAttribute('data-filtro');
      document.querySelectorAll('[data-filtro]').forEach(function (x) { x.setAttribute('aria-pressed', x === t); });
      S.dia = null; renderCal(); return;
    }
    if (acao === 'dia') { S.dia = v; renderGrade(); renderDia(); mostraDia(); return; }
    if (acao === 'antes' || acao === 'depois') { S.m = Math.max(0, Math.min(12, S.m + (acao === 'antes' ? -1 : 1))); S.dia = null; renderCal(); return; }
    if (acao === 'hoje') { S.m = mesDe(HOJE); S.dia = null; renderCal(); return; }
    if (acao === 'final') { var f = $('#cal-final'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (acao === 'benef') { S.b = v; S.f = null; S.e = null; guarda(); renderQ(['benef', v]); renderDia(); return; }
    if (acao === 'faixa') { S.f = v; guarda(); renderQ(['faixa', v]); renderDia(); if (pronto()) sobeResposta(); return; }
    if (acao === 'num' || acao === 'mes') { S.e = +v; guarda(); renderQ([acao, v]); renderDia(); if (pronto()) sobeResposta(); return; }
    if (acao === 'trocar') { S.f = null; S.e = null; if (!EH_PAG) S.b = null; guarda(); renderQ(); renderDia(); sobeResposta(); var c = $('#cal-q .cal-ficha'); if (c) c.focus({ preventScroll: true }); return; }
    if (acao === 'ver') {
      var b = benef();
      if (EH_PAG && PAG === b) { S.m = mesDe(v); S.dia = v; renderCal(); var tt = $('#cal-mes-tit'); if (tt) tt.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else location.href = withHoje(PAGINA[b] + '?dia=' + v) + '#cal-mes-tit';
    }
  });
  /* ---------- começa ---------- */
  document.querySelectorAll('.cal-js').forEach(function (e) { e.hidden = false; });
  renderTudo();
  lugar();
  if (mq.addEventListener) mq.addEventListener('change', lugar); else if (mq.addListener) mq.addListener(lugar);
  if (temDQ) { var tt0 = $('#cal-mes-tit'); if (tt0) setTimeout(function () { tt0.scrollIntoView({ block: 'start' }); }, 80); }
}());

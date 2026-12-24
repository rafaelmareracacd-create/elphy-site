// /cnh/ (próximo passo depois da matrícula) e /cnh/sem-autoescola/ (escolher o estado na tabela de taxas)
(function () {
  'use strict';
  var E = window.Elphy; if (!E) return;

  // /cnh/: quem já fez a lição vê o simulado como próximo passo
  var l = E.le('licao.quem-passa', null), fez = !!(l && l.fez);
  E.$$('[data-licao]').forEach(function (e) { e.hidden = (e.getAttribute('data-licao') === 'sim') !== fez; });
  if (fez) E.$$('[data-licao-botao] span').forEach(function (s) { s.textContent = 'Fazer de novo'; });

  // /cnh/sem-autoescola/: a tabela completa já está na página; com JS a pessoa escolhe o estado
  var sel = document.getElementById('sa-uf'), tab = document.getElementById('sa-tab');
  if (!sel || !tab) return;
  var campo = sel.parentNode, msg = document.querySelector('.sa-uf-msg');
  var linhas = E.$$('tr[data-uf]', tab);
  var mostra = function (uf) {
    var nome = '';
    linhas.forEach(function (tr) { var ok = !uf || tr.getAttribute('data-uf') === uf; tr.hidden = !ok; if (ok && uf) nome = tr.firstElementChild.textContent; });
    E.$$('[data-so-todos]', tab).forEach(function (e) { e.hidden = !!uf; });
    E.$$('.sa-grupo', tab).forEach(function (g) { g.hidden = !E.$$('tr[data-uf]', g).some(function (tr) { return !tr.hidden; }); });
    if (msg) { msg.hidden = !uf; msg.textContent = uf ? 'Mostrando só ' + nome + '. Escolha “Todos os estados” para ver a lista inteira.' : ''; }
  };
  var ufs = linhas.map(function (tr) { return tr.getAttribute('data-uf'); });
  var guardada = E.le('uf', '');
  campo.hidden = false;
  if (ufs.indexOf(guardada) >= 0) { sel.value = guardada; mostra(guardada); }
  sel.addEventListener('change', function () { var uf = sel.value; if (uf) E.grava('uf', uf); mostra(uf); });
}());

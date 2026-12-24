// Área do Aluno: próximo passo conforme a lição; Privacidade: botão de apagar o que ficou no aparelho.
(function () {
  'use strict';
  var E = window.Elphy; if (!E) return;
  function licao() {
    var v = E.le('licao.quem-passa', null);
    var fez = !!v && typeof v === 'object' && v.fez === true;
    E.$$('[data-licao]').forEach(function (e) { e.hidden = (e.getAttribute('data-licao') === 'fez') !== fez; });
  }
  licao();
  document.addEventListener('click', function (ev) {
    var m = ev.target.closest('[data-matricular]'); if (m) licao();
    var b = ev.target.closest('[data-apagar]'); if (!b) return;
    E.esquece(); E.arruma(); licao();
    var ok = document.querySelector('[data-apagar-ok]'); if (ok) { ok.hidden = false; ok.setAttribute('tabindex', '-1'); ok.focus(); }
  });
}());

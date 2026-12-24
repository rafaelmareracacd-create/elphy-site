// Calculadora do 13º salário (cara nova). A conta é a mesma da página que estava no ar (casa/calculadoras/13.mjs):
// as nove funções abaixo, de diasNoMes até valorLongo, foram copiadas sem mudar uma letra. O teste em
// scratchpad/teste-13.mjs compara o texto delas e roda as duas contas lado a lado.
// Nada sai do aparelho: não há envio de dados. Só o botão "Mandar no WhatsApp" abre outro site, e só quando a pessoa toca.
(function () {
  'use strict';
function diasNoMes(ano, mes) {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}
function mesesQueContam(admissao, ano) {
  var p = String(admissao || '').split('-').map(Number);
  var a = p[0], m = p[1], d = p[2];
  if (!a || !m || !d) return null;
  if (a < ano) return { meses: 12, dias: null, conta: true, mes: 0 };
  if (a > ano) return { meses: 0, dias: 0, conta: false, mes: m };
  var dias = diasNoMes(a, m) - d + 1;
  var conta = dias >= 15;
  return { meses: 12 - m + (conta ? 1 : 0), dias: dias, conta: conta, mes: m };
}
function calcula13(salario, variaveis, meses) {
  var base = Math.round(((salario || 0) + (variaveis || 0)) * 100);
  var bruto = Math.round((base * meses) / 12);
  var primeira = Math.round(bruto / 2);
  return { bruto: bruto / 100, primeira: primeira / 100, segunda: (bruto - primeira) / 100 };
}
function lerReais(texto) {
  var s = String(texto || '').replace(/[R$\s]/g, '');
  if (!s) return NaN;
  if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
  return Number(s);
}
function reais(v) {
  var t = (Math.round(v * 100) / 100).toFixed(2).split('.');
  return 'R$ ' + t[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + t[1];
}
function valorDigitado(texto) {
  var s = String(texto || '').replace(/[R$\s]/g, '');
  if (!s) return { n: NaN, tipo: 'vazio' };
  if (s.charAt(0) === '-' || s.charAt(0) === '−') return { n: NaN, tipo: 'menos' };
  if (/[^\d.,]/.test(s)) return { n: NaN, tipo: 'letra' };
  s = s.replace(/[.,]$/, '');
  if (!s || /,.*[.,]/.test(s)) return { n: NaN, tipo: 'formato' };
  var n = lerReais(s);
  if (isNaN(n)) return { n: NaN, tipo: 'formato' };
  return { n: n, tipo: n > 0 ? '' : 'zero' };
}
function erroDoValor(tipo, oQue, exemplo) {
  var ex = ' Exemplo: ' + exemplo;
  if (tipo === 'vazio') return 'Digite ' + oQue + '.' + ex;
  if (tipo === 'zero') return 'Digite um valor maior que zero.' + ex;
  if (tipo === 'menos') return 'Digite o valor sem o sinal de menos.' + ex;
  if (tipo === 'letra') return 'Digite só números.' + ex;
  if (tipo === 'formato') return 'Use ponto no milhar e vírgula nos centavos.' + ex;
  return '';
}
function campoReais(texto) {
  var v = valorDigitado(texto);
  return isNaN(v.n) ? String(texto || '') : reais(v.n).slice(3);
}
function valorLongo(textoEmReais) {
  return String(textoEmReais || '').length > 13;
}

  // para o teste em Node (não atrapalha o navegador)
  var gancho = { diasNoMes: diasNoMes, mesesQueContam: mesesQueContam, calcula13: calcula13, lerReais: lerReais, reais: reais, valorDigitado: valorDigitado, erroDoValor: erroDoValor, campoReais: campoReais, valorLongo: valorLongo };
  if (typeof window !== 'undefined') window.Elphy13 = gancho;

  var D = typeof document !== 'undefined' ? document : null;
  var f = D && D.querySelector('[data-calc13]');
  if (!f) return;
  var fo = f.querySelector('form'), ano = +f.getAttribute('data-ano');
  var sal = D.getElementById('salario'), vr = D.getElementById('variaveis'), adm = D.getElementById('admissao');
  var box = f.querySelector('[data-admissao]'), mt = f.querySelector('[data-meses-texto]');
  var rs = [].slice.call(f.querySelectorAll('input[name="desde"]'));
  var ac = f.querySelector('[data-acoes]'), wa = f.querySelector('[data-whatsapp]'), cp = f.querySelector('[data-copiar]'), lp = f.querySelector('[data-limpar]');
  var vl = f.querySelector('[data-valores]'), mais = f.querySelector('[data-mais]'), ok = f.querySelector('[data-copiado]');
  var txt = '', tf;
  var VZ = '<span aria-hidden="true">R$ —</span><span class="so-leitor">ainda sem valor</span>';
  var NV = 'Use o salário de dezembro, antes dos descontos.';
  var M = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  fo.hidden = false;
  var q = function (k) { return f.querySelector('[data-v="' + k + '"]'); };
  // erro escrito em palavras ao lado do campo; aria-invalid marca o campo
  function er(k, m) {
    var e = f.querySelector('[data-erro="' + k + '"]'), i = D.getElementById(k);
    e.lastChild.textContent = m || ''; e.hidden = !m;
    if (m) { i.setAttribute('aria-invalid', 'true'); if (k === 'variaveis' && mais) mais.open = true; } else i.removeAttribute('aria-invalid');
  }
  function ev(k, t, tudo, oque, ex) { er(k, tudo || t === 'menos' || t === 'letra' || t === 'formato' ? erroDoValor(t, oque, ex) : ''); }
  function entrou() { return rs[1].checked; }
  // o leitor de tela ouve um resumo só quando a pessoa para de digitar
  function fala(t) { clearTimeout(tf); tf = setTimeout(function () { q('falado').textContent = t; }, 800); }
  function limpa(t) {
    vl.classList.add('calc-vazio'); vl.classList.remove('calc-longo');
    ['bruto', 'primeira', 'segunda'].forEach(function (k) { q(k).innerHTML = VZ; });
    q('nota').textContent = t; ac.hidden = true; txt = ''; if (ok) ok.textContent = ''; fala('');
  }
  function sai(i) { i.value = campoReais(i.value); }
  function vai(tudo, foca) {
    var a = valorDigitado(sal.value), b = valorDigitado(vr.value), s = a.n;
    var x = b.tipo === 'vazio' || b.tipo === 'zero' ? 0 : b.n, m, certo = true, falta = '';
    box.hidden = !entrou();
    if (a.tipo) { certo = false; falta = NV; ev('salario', a.tipo, tudo, 'o salário', '1.621,00'); } else er('salario', '');
    if (isNaN(x)) { certo = false; falta = falta || 'Confira a média de horas extras e comissões.'; ev('variaveis', b.tipo, tudo, 'a média', '450,00'); } else er('variaveis', '');
    if (entrou()) {
      m = mesesQueContam(adm.value, ano);
      if (!m) { certo = false; falta = falta || 'Escolha o dia em que você começou.'; mt.hidden = true; if (tudo) er('admissao', 'Escolha o dia em que você começou.'); }
      else {
        er('admissao', '');
        mt.textContent = m.mes ? ('Em ' + M[m.mes - 1] + ' você trabalhou ' + m.dias + ' dia' + (m.dias === 1 ? '' : 's') + ': ' + (m.conta ? 'o mês conta' : 'o mês não conta (menos de 15 dias)') + '. Meses que contam: ' + m.meses + '.') : ('Começou antes de ' + ano + ': os 12 meses contam.');
        mt.hidden = false;
      }
    } else { m = { meses: 12 }; mt.hidden = true; er('admissao', ''); }
    if (!certo) { limpa(falta); if (foca) { var e = f.querySelector('[aria-invalid="true"]'); if (e) e.focus(); } return false; }
    var r = calcula13(s, x, m.meses), tb = reais(r.bruto);
    vl.classList.remove('calc-vazio'); vl.classList.toggle('calc-longo', valorLongo(tb));
    q('bruto').textContent = tb; q('primeira').textContent = reais(r.primeira); q('segunda').textContent = reais(r.segunda);
    var base = 'Salário de ' + reais(s) + (x ? ' + média de ' + reais(x) : '') + ', ' + m.meses + ' ' + (m.meses === 1 ? 'mês que conta' : 'meses que contam') + '.';
    q('nota').textContent = (m.meses ? base + ' ' : 'Com menos de 15 dias trabalhados no ano, ainda não há 13º. ') + 'Valor bruto, antes dos descontos de INSS e imposto de renda.' + (entrou() && m.meses ? ' A sua 1ª parcela pode ter sido menor; o total não muda.' : '');
    txt = '13º bruto: ' + reais(r.bruto) + ' (1ª parcela ' + reais(r.primeira) + ', 2ª parcela ' + reais(r.segunda) + '). ' + base + ' Valor bruto, antes dos descontos. Conta feita em elphy.com.br/calculadoras/13/';
    wa.href = 'https://wa.me/?text=' + encodeURIComponent(txt); ac.hidden = false;
    fala('O seu 13º bruto: ' + reais(r.bruto) + '. 1ª parcela: ' + reais(r.primeira) + '. 2ª parcela: ' + reais(r.segunda) + '.');
    return true;
  }
  [sal, vr].forEach(function (i) {
    i.addEventListener('input', function () { vai(false, false); });
    i.addEventListener('change', function () { sai(i); vai(true, false); });
    i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sai(i); if (vai(true, true)) i.blur(); } });
  });
  adm.addEventListener('input', function () { vai(false, false); });
  adm.addEventListener('change', function () { vai(true, false); });
  rs.forEach(function (r) { r.addEventListener('change', function () { vai(false, false); }); });
  fo.addEventListener('submit', function (e) { e.preventDefault(); vai(true, true); });
  lp.addEventListener('click', function () { sal.value = ''; vr.value = ''; vai(false, false); sal.focus(); });
  cp.addEventListener('click', function () {
    function feito() { if (ok) ok.textContent = 'Resultado copiado.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(feito, function () { if (ok) ok.textContent = 'Não deu para copiar. Toque no WhatsApp ou selecione o texto.'; });
    else { var a = D.createElement('textarea'); a.value = txt; D.body.appendChild(a); a.select(); try { D.execCommand('copy'); feito(); } catch (e) { /* sem copiar */ } D.body.removeChild(a); }
  });
  vai(false, false);
}());

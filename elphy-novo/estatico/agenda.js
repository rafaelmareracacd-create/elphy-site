// "Guardar no calendário": arquivo .ics feito no próprio aparelho, com aviso às 9h da véspera. Nada é enviado.
(function () {
  'use strict';
  var E = window.Elphy;
  // 'AAAA-MM-DD' -> 'AAAA-MM-DD' do dia seguinte (sem new Date de texto, que depende do fuso)
  function diaSeguinte(iso) {
    var p = String(iso).split('-');
    var d = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + 1));
    var a = d.getUTCFullYear();
    var m = d.getUTCMonth() + 1;
    var dia = d.getUTCDate();
    return a + '-' + (m < 10 ? '0' : '') + m + '-' + (dia < 10 ? '0' : '') + dia;
  }
  
  // '2026-12-10' -> '20261210'
  function icsData(iso) {
    return String(iso).split('-').join('');
  }
  
  // Date -> 'AAAAMMDDTHHMMSSZ' em UTC
  function icsCarimbo(agora) {
    var dois = function (n) { return (n < 10 ? '0' : '') + n; };
    return agora.getUTCFullYear() + dois(agora.getUTCMonth() + 1) + dois(agora.getUTCDate()) +
      'T' + dois(agora.getUTCHours()) + dois(agora.getUTCMinutes()) + dois(agora.getUTCSeconds()) + 'Z';
  }
  
  // RFC 5545 TEXT: barra primeiro, depois ; , e quebra de linha
  function icsEscapa(texto) {
    return String(texto)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r\n|\n|\r/g, '\\n');
  }
  
  // Dobra em 75 octetos UTF-8 (RFC 5545 3.1), sem cortar caractere ao meio. Continuação começa com espaço.
  function icsDobra(linha) {
    var texto = String(linha);
    var partes = [];
    var atual = '';
    var octetos = 0;
    var i = 0;
    while (i < texto.length) {
      var c = texto.charCodeAt(i);
      var ch;
      var n;
      if (c >= 0xD800 && c <= 0xDBFF && i + 1 < texto.length) {
        ch = texto.substr(i, 2);
        n = 4;
        i += 2;
      } else {
        ch = texto.charAt(i);
        n = c < 0x80 ? 1 : (c < 0x800 ? 2 : 3);
        i += 1;
      }
      if (octetos + n > 75) {
        partes.push(atual);
        atual = ' ' + ch;
        octetos = 1 + n;
      } else {
        atual += ch;
        octetos += n;
      }
    }
    partes.push(atual);
    return partes.join('\r\n');
  }
  
  /** eventos: [{dia:'2027-01-08', titulo:'…', texto:'…', url:'https://elphy.com.br/…'}] → texto do .ics */
  E.ics = function (eventos) {
    var ls = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Elphy//Calendario//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'], agora = icsCarimbo(new Date());
    eventos.forEach(function (ev) {
      ls.push('BEGIN:VEVENT', 'UID:' + icsData(ev.dia) + '-' + String(ev.titulo).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) + '@elphy.com.br', 'DTSTAMP:' + agora,
        'DTSTART;VALUE=DATE:' + icsData(ev.dia), 'DTEND;VALUE=DATE:' + icsData(diaSeguinte(ev.dia)), 'SUMMARY:' + icsEscapa(ev.titulo), 'DESCRIPTION:' + icsEscapa((ev.texto || '') + ' Confira no site oficial.'), 'URL:' + (ev.url || location.origin + location.pathname), 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscapa(ev.titulo), 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT');
    });
    ls.push('END:VCALENDAR');
    return ls.map(icsDobra).join('\r\n') + '\r\n';
  };
  E.google = function (ev) { return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ev.titulo) + '&dates=' + icsData(ev.dia) + '/' + icsData(diaSeguinte(ev.dia)) + '&details=' + encodeURIComponent((ev.texto || '') + ' ' + (ev.url || '')); };
  E.baixaIcs = function (eventos, nome) {
    var u = URL.createObjectURL(new Blob([E.ics(eventos)], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
    a.href = u; a.download = (nome || 'elphy') + '.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-guardar]'); if (!b) return;
    var evs = JSON.parse(b.getAttribute('data-guardar')).filter(function (x) { return x.dia >= E.hoje; });
    var diz = b.parentNode.querySelector('[role=status]');
    if (evs.length) E.baixaIcs(evs, b.getAttribute('data-nome'));
    if (diz) { diz.hidden = false; diz.textContent = evs.length ? 'Pronto. Abra o arquivo que o celular baixou e toque em salvar.' : 'Estas datas já passaram.'; }
  });
}());

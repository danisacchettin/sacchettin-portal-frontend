/* ==========================================================================================
   Confirmação da DATA antes de dar baixa (pedido da Dani, 08/12/2026 — v5.3).
   Motivo: a Milca baixa pedidos da distribuidora dias depois de o cliente pagar. A data digitada na baixa é a que vale para
   o Caixa/Fechamento de caixa e para o quadro "Recebimentos Distribuidora"; se for a data de hoje em vez da data do
   efetivo pagamento, o dinheiro aparece no dia/mês errado. Antes de gravar, esta janela mostra:
     - em que DIA o valor entra (ou sai) do caixa e em que MÊS tem reflexo financeiro;
     - em que mês fica no DRE (sempre o do VENCIMENTO: a baixa não altera o DRE) e, na baixa de dívida, que ela reduz o saldo devedor;
     - para pedidos da distribuidora, em quais quadros do A receber o valor sai/entra;
     - um aviso amarelo se a baixa está sendo feita mais de 2 dias depois do vencimento;
   e só deixa seguir depois que a pessoa marca "confirmo que esta é a data do efetivo recebimento/pagamento".
   Uso: const r = await confirmarDataBaixa({ tipo:'receber'|'pagar', data:'AAAA-MM-DD', forma, contaNome, parcial,
          valorTotal (opcional), titulos:[{ nome, doc, venc:'AAAA-MM-DD', valor, distribuidora, divida }] });
        r = { ok:boolean, data:'AAAA-MM-DD' } (a pessoa pode corrigir a data dentro da janela).
   Chamada por: index.html (baixa individual, lote por credor, lote por cliente) e dav.js (baixa em lote do DAV).
   O que NÃO faz: não grava nada, não valida forma/conta (isso continua nas telas de baixa) e não sabe a data real do pagamento —
   quem confirma é a pessoa.
   ========================================================================================== */
(function(){
  'use strict';
  var MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  var SEMANA = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
  var LIMITE_ATRASO_AVISO = 2; // dias depois do vencimento a partir dos quais o aviso amarelo aparece

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function brl(v){ return Number(v || 0).toLocaleString('pt-BR', { style:'currency', currency:'BRL' }); }
  function dataBR(iso){ var p = String(iso || '').slice(0,10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
  function hojeLocal(){ var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
  function dias(a, b){ // b - a, em dias, sem depender de fuso
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1]-1, pb[2]) - Date.UTC(pa[0], pa[1]-1, pa[2])) / 86400000);
  }
  function mesRot(ym){ var p = String(ym || '').split('-'); return (p.length >= 2 && MESES[+p[1]-1]) ? MESES[+p[1]-1] + '/' + p[0] : '—'; }
  function diaSemana(iso){ var p = iso.split('-').map(Number); return SEMANA[new Date(p[0], p[1]-1, p[2]).getDay()]; }
  function listaMeses(porMes){ // {'2026-11': 790.28, ...} -> "novembro/2026 (R$ 790,28), dezembro/2026 (R$ ...)"
    var ks = Object.keys(porMes).sort();
    return ks.map(function(k){ return '<b>' + mesRot(k) + '</b>' + (ks.length > 1 ? ' (' + brl(porMes[k]) + ')' : ''); }).join(', ');
  }

  // Função pura (testável): monta os textos de efeito e os avisos para uma data.
  function analisar(o, data, hoje){
    var rec = o.tipo === 'receber';
    var tit = o.titulos || [];
    var total = (o.valorTotal != null) ? Number(o.valorTotal) : tit.reduce(function(s,t){ return s + Number(t.valor || 0); }, 0);
    var res = { linhas: [], avisos: [], bloqueia: false, mesData: '', diasMax: null };
    if(!data){ res.avisos.push({ nivel:'erro', html:'Informe a data do efetivo ' + (rec ? 'recebimento' : 'pagamento') + '.' }); res.bloqueia = true; return res; }
    var mesData = data.slice(0,7); res.mesData = mesData;

    res.linhas.push('<b>Caixa e Fechamento de caixa:</b> o valor ' + (rec ? 'entra' : 'sai') + ' no caixa em <b>' + diaSemana(data) + ', ' + dataBR(data) + '</b>'
      + (o.contaNome ? ' (' + esc(o.contaNome) + (o.forma ? ', ' + esc(o.forma) : '') + ')' : (o.forma ? ' (' + esc(o.forma) + ')' : '')) + '.');
    res.linhas.push('<b>Mês com reflexo financeiro:</b> <b>' + mesRot(mesData) + '</b> (fluxo de caixa e saldo da conta).');

    // vencimentos por mês, separando dívida/empréstimo dos demais
    var porMes = {}, porMesDiv = {}, temDiv = false, temOutros = false, totalDiv = 0, mesesDist = {}, temDist = false;
    tit.forEach(function(t){
      var m = String(t.venc || '').slice(0,7) || 'sem-data', v = Number(t.valor || 0);
      if(t.divida){ temDiv = true; totalDiv += v; porMesDiv[m] = (porMesDiv[m] || 0) + v; } else { temOutros = true; porMes[m] = (porMes[m] || 0) + v; }
      if(rec && t.distribuidora){ temDist = true; mesesDist[m] = (mesesDist[m] || 0) + v; }
    });
    if(temDiv){
      res.linhas.push('<b>Baixa de dívida/empréstimo (' + brl(totalDiv) + '):</b> reduz o saldo devedor e o valor sai do caixa em ' + dataBR(data)
        + '. No DRE fica em “Serviço da Dívida” (informativo, fora do resultado operacional), no mês do vencimento (' + listaMeses(porMesDiv) + '); a baixa não altera o DRE.');
    }
    if(temOutros){
      res.linhas.push('<b>DRE:</b> ' + (rec ? 'a receita' : 'a despesa') + ' continua no mês do <b>vencimento</b> (' + listaMeses(porMes) + '); a baixa não altera o DRE.');
    }
    if(temDist){
      var ks = Object.keys(mesesDist).sort(), outroMes = ks.filter(function(k){ return k !== mesData; }), anteriores = ks.filter(function(k){ return k < mesData; });
      var t = '<b>Quadros do A receber (distribuidora):</b> entra em “Recebimentos Distribuidora” de <b>' + mesRot(mesData) + '</b> e deixa de contar em “A receber no período” de ' + listaMeses(mesesDist) + '.';
      if(outroMes.length){
        t += ' Como o vencimento é de outro mês, o “A receber no período” de ' + mesRot(mesData) + ' <b>não muda</b> por causa desta baixa'
          + (anteriores.length ? '; o que diminui lá é “Vencidos antes do período”.' : '.');
      }
      res.linhas.push(t);
    }
    if(o.parcial) res.linhas.push('<b>Baixa parcial:</b> só o valor informado sai do saldo; o restante continua em aberto.');

    // avisos
    if(data > hoje){ res.avisos.push({ nivel:'erro', html:'A data informada (' + dataBR(data) + ') é <b>futura</b>. Informe o dia em que o dinheiro já ' + (rec ? 'foi recebido' : 'foi pago') + '.' }); res.bloqueia = true; }
    var maxD = null;
    tit.forEach(function(t){ if(t.venc){ var d = dias(String(t.venc).slice(0,10), data); if(maxD === null || d > maxD) maxD = d; } });
    res.diasMax = maxD;
    if(maxD !== null && maxD > LIMITE_ATRASO_AVISO && data <= hoje){
      res.avisos.push({ nivel:'aviso', html:'<b>Atenção:</b> esta baixa está ' + (data === hoje ? 'sendo feita hoje, ' : 'com data de ') + '<b>' + maxD + ' dia(s) depois do vencimento</b>' + (tit.length > 1 ? ' (no título mais atrasado)' : '')
        + '. Confirme que <b>' + dataBR(data) + '</b> é o dia em que o dinheiro foi <b>efetivamente ' + (rec ? 'recebido (o cliente pagou)' : 'pago') + '</b>, e não o dia em que você está lançando. '
        + (data === hoje ? 'Se ' + (rec ? 'o cliente pagou' : 'o pagamento foi feito') + ' em outro dia, corrija a data abaixo.' : '') });
    }
    return res;
  }

  var estiloOk = false;
  function estilo(){
    if(estiloOk) return; estiloOk = true;
    var st = document.createElement('style');
    st.textContent =
      '#bxFundo{position:fixed; inset:0; z-index:95; display:flex; align-items:center; justify-content:center; padding:16px; background:rgba(20,16,18,.55);}' +
      '#bxCaixa{width:100%; max-width:600px; max-height:92vh; overflow:auto; background:var(--surface); color:var(--ink); border:1px solid var(--border); border-radius:16px; box-shadow:0 24px 70px rgba(0,0,0,.4); padding:22px;}' +
      '#bxCaixa h2{margin:0 0 6px; font-size:19px; line-height:1.25;}' +
      '#bxCaixa .bx-intro{margin:0 0 12px; font-size:13px; color:var(--ink-soft); line-height:1.5;}' +
      '#bxCaixa .bx-titulos{border:1px solid var(--border); border-radius:10px; background:var(--paper-2); padding:8px 12px; font-size:12.5px; margin-bottom:12px;}' +
      '#bxCaixa .bx-titulos div{display:flex; justify-content:space-between; gap:12px; padding:3px 0;}' +
      '#bxCaixa label.bx-data{display:flex; flex-direction:column; gap:4px; font-size:12px; color:var(--ink-soft); margin-bottom:12px;}' +
      '#bxCaixa label.bx-data input{max-width:200px; padding:10px 12px; border-radius:10px; border:1px solid var(--border); background:var(--paper-2); font-family:inherit; font-size:14px; color:var(--ink);}' +
      '#bxCaixa .bx-efeitos{border-left:3px solid var(--gold); background:var(--paper-2); border-radius:8px; padding:10px 14px; margin-bottom:12px; font-size:12.5px; line-height:1.55; color:var(--ink);}' +
      '#bxCaixa .bx-efeitos p{margin:0 0 7px;} #bxCaixa .bx-efeitos p:last-child{margin-bottom:0;}' +
      '#bxCaixa .bx-aviso{border:1px solid #d9a400; background:rgba(255,200,0,.14); border-radius:10px; padding:10px 12px; margin-bottom:12px; font-size:12.5px; line-height:1.5; color:var(--ink);}' +
      '#bxCaixa .bx-erro{border:1px solid var(--red); background:rgba(200,0,0,.08); border-radius:10px; padding:10px 12px; margin-bottom:12px; font-size:12.5px; line-height:1.5; color:var(--red);}' +
      '#bxCaixa label.bx-check{display:flex; gap:10px; align-items:flex-start; font-size:13px; line-height:1.45; margin:4px 0 16px; cursor:pointer;}' +
      '#bxCaixa label.bx-check input{margin-top:3px; width:18px; height:18px; flex:none;}' +
      '#bxCaixa .bx-acoes{display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;}' +
      '@media print{#bxFundo{display:none !important;}}';
    document.head.appendChild(st);
  }

  function confirmarDataBaixa(o){
    return new Promise(function(resolve){
      estilo();
      var rec = o.tipo === 'receber', hoje = hojeLocal(), tit = o.titulos || [];
      var anterior = document.activeElement;
      var fundo = document.createElement('div'); fundo.id = 'bxFundo';
      var total = (o.valorTotal != null) ? Number(o.valorTotal) : tit.reduce(function(s,t){ return s + Number(t.valor || 0); }, 0);
      var mostrar = tit.slice(0, 4).map(function(t){
        return '<div><span>' + esc(t.nome || '—') + (t.doc ? ' · ' + esc(t.doc) : '') + (t.venc ? ' · vence ' + dataBR(t.venc) : '') + '</span><span>' + brl(t.valor) + '</span></div>';
      }).join('') + (tit.length > 4 ? '<div><span>… e mais ' + (tit.length - 4) + ' título(s)</span><span></span></div>' : '')
        + (tit.length > 1 || o.valorTotal != null ? '<div style="border-top:1px solid var(--border); margin-top:4px; padding-top:6px;"><strong>Total</strong><strong>' + brl(total) + '</strong></div>' : '');
      fundo.innerHTML =
        '<div id="bxCaixa" role="dialog" aria-modal="true" aria-labelledby="bxTitulo" tabindex="-1">' +
        '<h2 id="bxTitulo">Confirme a data do ' + (rec ? 'recebimento' : 'pagamento') + ' antes de dar baixa</h2>' +
        '<p class="bx-intro">A data abaixo decide <b>em que dia e em que mês</b> o valor aparece no caixa. Use o dia em que o dinheiro foi <b>efetivamente ' + (rec ? 'recebido' : 'pago') + '</b> — não o dia em que você está fazendo o lançamento.</p>' +
        '<div class="bx-titulos">' + mostrar + '</div>' +
        '<label class="bx-data">Data do efetivo ' + (rec ? 'recebimento' : 'pagamento') + '<input type="date" id="bxData" max="' + hoje + '" value="' + esc(o.data || '') + '"></label>' +
        '<div id="bxAvisos"></div><div class="bx-efeitos" id="bxEfeitos"></div>' +
        '<label class="bx-check"><input type="checkbox" id="bxCheck"><span id="bxCheckTxt"></span></label>' +
        '<div class="bx-acoes"><button type="button" class="btn ghost" id="bxVoltar">Voltar e corrigir</button><button type="button" class="btn olive" id="bxOk" disabled>Confirmar data e dar baixa</button></div>' +
        '</div>';
      document.body.appendChild(fundo);
      var caixa = fundo.firstChild, inp = fundo.querySelector('#bxData'), chk = fundo.querySelector('#bxCheck'), ok = fundo.querySelector('#bxOk');

      function pintar(){
        var a = analisar(o, inp.value, hoje);
        fundo.querySelector('#bxAvisos').innerHTML = a.avisos.map(function(x){ return '<div class="' + (x.nivel === 'erro' ? 'bx-erro' : 'bx-aviso') + '" role="alert">' + x.html + '</div>'; }).join('');
        fundo.querySelector('#bxEfeitos').innerHTML = a.linhas.map(function(l){ return '<p>' + l + '</p>'; }).join('') || '<p>Informe a data para ver onde o valor entra.</p>';
        fundo.querySelector('#bxCheckTxt').innerHTML = inp.value
          ? 'Confirmo que <b>' + dataBR(inp.value) + '</b> é a data em que o dinheiro foi efetivamente ' + (rec ? 'recebido' : 'pago') + ', e que o caixa e o mês acima estão corretos.'
          : 'Informe a data para poder confirmar.';
        chk.disabled = a.bloqueia;
        if(a.bloqueia) chk.checked = false;
        ok.disabled = a.bloqueia || !chk.checked;
      }
      var ultima = inp.value;
      inp.addEventListener('input', function(){ if(inp.value !== ultima){ chk.checked = false; ultima = inp.value; } pintar(); });
      chk.addEventListener('change', pintar);

      function fechar(resultado){
        document.removeEventListener('keydown', tecla, true);
        if(fundo.parentNode) fundo.parentNode.removeChild(fundo);
        try{ if(anterior && document.contains(anterior)) anterior.focus(); }catch(e){}
        resolve(resultado);
      }
      function tecla(e){
        if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); fechar({ ok:false, data:inp.value }); return; }
        if(e.key === 'Tab'){
          var f = Array.prototype.slice.call(caixa.querySelectorAll('input,button')).filter(function(b){ return !b.disabled && b.offsetParent !== null; });
          if(!f.length) return;
          var i = f.indexOf(document.activeElement);
          if(e.shiftKey && i <= 0){ f[f.length-1].focus(); e.preventDefault(); }
          else if(!e.shiftKey && (i === -1 || i === f.length-1)){ f[0].focus(); e.preventDefault(); }
        }
      }
      document.addEventListener('keydown', tecla, true);
      fundo.querySelector('#bxVoltar').addEventListener('click', function(){ fechar({ ok:false, data:inp.value }); });
      ok.addEventListener('click', function(){ if(ok.disabled) return; fechar({ ok:true, data:inp.value }); });
      pintar();
      try{ inp.focus({ preventScroll:true }); }catch(e){}
    });
  }

  window.confirmarDataBaixa = confirmarDataBaixa;
  window.__bxAnalisar = analisar;
})();

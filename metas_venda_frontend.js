// metas_venda_frontend.js — Meta de vendas mensal (Balcão/PDV × Distribuidora/DAV)
// Mesmo padrão dos demais módulos: apiFetch, openOverlay/closeOverlay, escapeHtml,
// fmtBRL, campoMenu, ESTILO_INPUT_MENU, API_BASE, USUARIO definidos em index.html.
// Usa Chart.js (já presente no projeto) para o gráfico de colunas mês a mês.
(function () {
  const CORES = { verde: '#1e8e3e', amarelo: '#b8860b', vermelho: '#c0392b', vinho: '#5A2132' };
  const MENSAGEM = {
    verde: 'Está no ritmo da meta',
    amarelo: 'Atenção: precisa acelerar',
    vermelho: null, // montado dinamicamente com o valor de precisa_por_dia
  };

  function metasInteiro(v) {
    if (v == null) return '—';
    return 'R$ ' + Math.round(v).toLocaleString('pt-BR');
  }

  function metasAnelSVG(pct, cor) {
    const p = Math.max(0, Math.min(pct || 0, 100));
    const raio = 42, circ = 2 * Math.PI * raio;
    const preenchido = circ * (p / 100);
    return `
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="${raio}" stroke="#EFE9E9" stroke-width="10" fill="none"/>
        <circle cx="50" cy="50" r="${raio}" stroke="${cor}" stroke-width="10" fill="none"
          stroke-dasharray="${preenchido} ${circ}" stroke-linecap="round" transform="rotate(-90 50 50)"/>
        <text x="50" y="55" text-anchor="middle" font-size="18" font-weight="bold" fill="${cor}">${Math.round(p)}%</text>
      </svg>`;
  }

  function metasBlocoHTML(titulo, bloco, fundo) {
    if (!bloco || bloco.meta == null) {
      return `
        <div style="flex:1;min-width:220px;background:${fundo || '#fff'};border:1px solid #EFE9E9;border-radius:10px;padding:14px">
          <div style="font-weight:bold;color:#5A2132">${titulo}</div>
          <p style="margin:10px 0">Meta não definida.</p>
          <p>Vendido no mês: <b>${metasInteiro(bloco ? bloco.realizado : 0)}</b></p>
          ${USUARIO.papel === 'escritorio' ? `<button onclick="metasAbrirConfiguracao()" style="${ESTILO_INPUT_MENU}cursor:pointer">Definir meta</button>` : ''}
        </div>`;
    }
    const cor = CORES[bloco.status] || CORES.vinho;
    const bateuMeta = bloco.pct >= 100;
    const mensagemRitmo = bateuMeta
      ? `<span style="color:${CORES.verde};font-weight:bold">Meta batida! Excedente de ${metasInteiro(bloco.realizado - bloco.meta)}</span>`
      : (bloco.status === 'vermelho'
          ? `Abaixo do ritmo: faltam ${metasInteiro(bloco.precisa_por_dia)} por dia`
          : (MENSAGEM[bloco.status] || ''));
    return `
      <div style="flex:1;min-width:220px;background:${fundo || '#fff'};border:1px solid #EFE9E9;border-radius:10px;padding:14px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div style="font-weight:bold;color:#5A2132">${titulo}</div>
          <span style="padding:2px 8px;border-radius:10px;font-size:12px;color:#fff;background:${cor}">${bloco.status.toUpperCase()}</span>
        </div>
        <div style="text-align:center;margin:6px 0">${metasAnelSVG(bloco.pct, cor)}</div>
        <p style="margin:2px 0">Vendido&nbsp; <b>${metasInteiro(bloco.realizado)}</b></p>
        <p style="margin:2px 0">Falta&nbsp;&nbsp;&nbsp; <b>${metasInteiro(bloco.falta)}</b></p>
        <p style="margin:2px 0">Meta&nbsp;&nbsp;&nbsp;&nbsp; <b>${metasInteiro(bloco.meta)}</b></p>
        <div style="background:#EFE9E9;border-radius:6px;height:10px;margin:8px 0;position:relative">
          <div style="background:${cor};height:10px;border-radius:6px;width:${Math.min(bloco.pct, 100)}%"></div>
          ${bloco.deveria_estar_hoje != null && bloco.meta ? `<div title="Onde deveria estar hoje" style="position:absolute;top:-3px;left:${Math.min(100, (bloco.deveria_estar_hoje / bloco.meta) * 100)}%;width:2px;height:16px;background:#2D2D2D"></div>` : ''}
        </div>
        <p style="font-size:13px;margin:4px 0">Faltam ${bloco.dias_restantes} dia(s). ${bloco.status !== 'vermelho' ? '' : `Precisa vender ${metasInteiro(bloco.precisa_por_dia)} por dia.`}</p>
        <p style="font-size:13px;margin:4px 0">${mensagemRitmo || ''} ${!bateuMeta ? `— no ritmo atual, fecha o mês em ${metasInteiro(bloco.projecao_fim_mes)} (${Math.round((bloco.projecao_fim_mes / bloco.meta) * 100)}%).` : ''}</p>
      </div>`;
  }

  // O backend devolve no bloco "total" só meta/realizado/pct/projeção/status; dias restantes, quanto
  // precisa vender por dia e onde deveria estar hoje vêm dos blocos PDV e DAV (soma, quando os dois existem).
  function metasTotalCompleto(r) {
    const soma = (a, b) => (a != null && b != null ? a + b : null);
    return Object.assign({}, r.total, {
      dias_restantes: r.pdv ? r.pdv.dias_restantes : null,
      precisa_por_dia: soma(r.pdv && r.pdv.precisa_por_dia, r.dav && r.dav.precisa_por_dia),
      deveria_estar_hoje: soma(r.pdv && r.pdv.deveria_estar_hoje, r.dav && r.dav.deveria_estar_hoje),
    });
  }

  window.metasRenderCartaoMes = async function metasRenderCartaoMes(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = 'Carregando metas do mês...';
    try {
      const r = await apiFetch('/api/metas-venda');
      const nomeMes = new Date(r.ano, r.mes - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });
      el.innerHTML = `
        <h4 style="margin-bottom:6px">Meta de ${nomeMes}</h4>
        <p style="font-size:12px;color:#777;margin-top:0">Atualizado em ${r.atualizado_em ? new Date(r.atualizado_em).toLocaleString('pt-BR') : '—'}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          ${metasBlocoHTML('BALCÃO (PDV)', r.pdv)}
          ${metasBlocoHTML('DISTRIBUIDORA (DAV)', r.dav)}
        </div>
        <div style="margin-top:10px">
          ${metasBlocoHTML('TOTAL DA LOJA', metasTotalCompleto(r), '#F4E9EC')}
          ${r.total.pct_pdv_na_loja != null ? `<p style="font-size:13px;margin-top:6px">Balcão representa ${r.total.pct_pdv_na_loja}% da venda do mês.</p>` : ''}
        </div>`;
    } catch (e) {
      el.innerHTML = `<p style="color:#c0392b">Erro ao carregar a meta: ${escapeHtml(e.message || String(e))}</p>`;
    }
  };

  // Mesmo padrão de abertura dos demais módulos (ver trabalhista_frontend.js,
  // abrirTrabalhista) — overlay único; index.html só precisa de um item de menu
  // "Vendas e metas" chamando abrirMetasVenda(). O cartão do mês sozinho (sem a tabela
  // mês a mês) é usado à parte, embutido no topo da tela inicial do cliente, chamando
  // diretamente metasRenderCartaoMes('algum-id-fixo-na-pagina') — ver item 4 do prompt.
  window.abrirMetasVenda = async function abrirMetasVenda() {
    openOverlay(`
      <div class="panel-head"><div><h2>Vendas e metas</h2><p>Meta mensal do Balcão e da Distribuidora, comparada com o realizado.</p></div><button class="close-x" onclick="closeOverlay()">✕</button></div>
      <div id="metas-cartao-mes"><p>Carregando…</p></div>
      <hr style="margin:16px 0">
      <div id="metas-mes-a-mes"></div>
      <div class="panel-actions" style="margin-top:20px;"><button type="button" class="btn ghost" onclick="closeOverlay()">Fechar</button></div>
    `);
    await metasRenderCartaoMes('metas-cartao-mes');
    await metasRenderMesAMes();
  };

  // Card no topo da tela inicial do papel cliente (ver prompt, item 4.1: "é a primeira
  // coisa que ela vê ao entrar"). Mesmo padrão defensivo de renderSaudeEmpresaCard/
  // atualizarAlertaPDV em index.html — try/catch próprio, nunca trava o resto do
  // carregarDados(); só aparece para o papel 'cliente' (escritório abre pelo menu).
  window.atualizarCartaoMetaHome = async function atualizarCartaoMetaHome() {
    const el = document.getElementById('metasCartaoHome');
    if (!el) return;
    if (!USUARIO || USUARIO.papel !== 'cliente') { el.style.display = 'none'; return; }
    try {
      el.style.display = 'block';
      await metasRenderCartaoMes('metasCartaoHome');
    } catch (e) {
      el.style.display = 'none';
      console.error('Não consegui carregar o card de meta do mês.', e);
    }
  };

  async function metasRenderMesAMes() {
    const el = document.getElementById('metas-mes-a-mes');
    if (!el) return;
    const anoAtual = new Date().getFullYear();
    el.innerHTML = `
      <div style="margin-bottom:10px">
        Ano: <select id="metas-ano-select" style="${ESTILO_INPUT_MENU}" onchange="metasCarregarAno()">
          ${[anoAtual - 1, anoAtual, anoAtual + 1].map((a) => `<option value="${a}" ${a === anoAtual ? 'selected' : ''}>${a}</option>`).join('')}
        </select>
        ${USUARIO.papel === 'escritorio' ? `<button onclick="metasAbrirConfiguracao()" style="${ESTILO_INPUT_MENU}cursor:pointer;margin-left:10px">Configurar meta do mês</button>` : ''}
      </div>
      <canvas id="metas-grafico-ano" height="90"></canvas>
      <div id="metas-tabela-ano" style="margin-top:14px"></div>`;
    await metasCarregarAno();
  }

  window.metasCarregarAno = async function metasCarregarAno() {
    const ano = document.getElementById('metas-ano-select').value;
    const r = await apiFetch('/api/metas-venda/ano?ano=' + ano);
    const nomesMeses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

    const canvas = document.getElementById('metas-grafico-ano');
    if (window.metasChartInstance) window.metasChartInstance.destroy();
    window.metasChartInstance = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: nomesMeses,
        datasets: [
          { label: 'Balcão (PDV)', data: r.meses.map((m) => m.pdv?.realizado || 0), backgroundColor: '#5A2132', stack: 'realizado' },
          { label: 'Distribuidora (DAV)', data: r.meses.map((m) => m.dav?.realizado || 0), backgroundColor: '#B88A94', stack: 'realizado' },
          {
            label: 'Meta total', type: 'line',
            data: r.meses.map((m) => (m.pdv?.meta || 0) + (m.dav?.meta || 0)),
            borderColor: '#2D2D2D', borderDash: [6, 4], fill: false,
          },
        ],
      },
      options: { responsive: true, scales: { x: { stacked: true }, y: { stacked: true } } },
    });

    document.getElementById('metas-tabela-ano').innerHTML = `
      <table style="width:100%;border-collapse:collapse">
        <tr style="background:#EFE9E9;text-align:left">
          <th style="padding:6px">Mês</th><th>Balcão: meta/vendido/%</th><th>Distribuidora: meta/vendido/%</th><th>Total: meta/vendido/%</th>
        </tr>
        ${r.meses.map((m, i) => {
          const pctPdv = m.pdv?.meta ? Math.round((m.pdv.realizado / m.pdv.meta) * 100) : null;
          const pctDav = m.dav?.meta ? Math.round((m.dav.realizado / m.dav.meta) * 100) : null;
          const metaTotal = (m.pdv?.meta || 0) + (m.dav?.meta || 0);
          const realizadoTotal = (m.pdv?.realizado || 0) + (m.dav?.realizado || 0);
          const pctTotal = metaTotal ? Math.round((realizadoTotal / metaTotal) * 100) : null;
          const selo = (p) => p == null ? '—' : `<span style="padding:1px 6px;border-radius:8px;color:#fff;background:${p >= 100 ? CORES.verde : p >= 90 ? CORES.amarelo : CORES.vermelho}">${p}%</span>`;
          return `<tr style="border-bottom:1px solid #eee;cursor:pointer" onclick="metasIrParaMes(${i + 1})">
            <td style="padding:6px">${nomesMeses[i]}</td>
            <td>${metasInteiro(m.pdv?.meta)} / ${metasInteiro(m.pdv?.realizado)} / ${selo(pctPdv)}</td>
            <td>${metasInteiro(m.dav?.meta)} / ${metasInteiro(m.dav?.realizado)} / ${selo(pctDav)}</td>
            <td>${metasInteiro(metaTotal || null)} / ${metasInteiro(realizadoTotal)} / ${selo(pctTotal)}</td>
          </tr>`;
        }).join('')}
      </table>`;
  };

  window.metasIrParaMes = function metasIrParaMes(mes) {
    window.metasMesSelecionado = mes;
    metasAbrirConfiguracao();
  };

  window.metasAbrirConfiguracao = async function metasAbrirConfiguracao() {
    const hoje = new Date();
    const mes = window.metasMesSelecionado || (hoje.getMonth() + 1);
    const ano = Number(document.getElementById('metas-ano-select')?.value) || hoje.getFullYear();
    const atual = await apiFetch(`/api/metas-venda?ano=${ano}&mes=${mes}`);
    openOverlay(`
      <h3>Configurar meta — ${String(mes).padStart(2, '0')}/${ano}</h3>
      ${campoMenu('Meta do Balcão (PDV)', `<input type="number" id="metas-cfg-pdv" value="${atual.pdv.meta ?? ''}" style="${ESTILO_INPUT_MENU}">`)}
      ${campoMenu('Meta da Distribuidora (DAV)', `<input type="number" id="metas-cfg-dav" value="${atual.dav.meta ?? ''}" style="${ESTILO_INPUT_MENU}">`)}
      ${campoMenu('Dias fechados (datas AAAA-MM-DD separadas por vírgula)', `<input type="text" id="metas-cfg-fechados" placeholder="ex.: ${ano}-${String(mes).padStart(2, '0')}-25" style="${ESTILO_INPUT_MENU}">`)}
      <button onclick="metasSugerirMeta(${ano},${mes})" style="${ESTILO_INPUT_MENU}cursor:pointer">Sugerir meta</button>
      <button onclick="metasSalvarConfiguracao(${ano},${mes})" style="${ESTILO_INPUT_MENU}background:#5A2132;color:#fff;cursor:pointer;margin-top:10px">Salvar</button>
      <button onclick="closeOverlay()" style="${ESTILO_INPUT_MENU}margin-top:10px;margin-left:6px">Cancelar</button>
    `);
  };

  window.metasSugerirMeta = async function metasSugerirMeta(ano, mes) {
    const s = await apiFetch(`/api/metas-venda/sugestao?ano=${ano}&mes=${mes}`);
    document.getElementById('metas-cfg-pdv').value = s.meta_venda_pdv ?? '';
    document.getElementById('metas-cfg-dav').value = s.meta_venda_dav ?? '';
    alert(s.fonte === 'ano_anterior_mais_10pct' ? 'Sugestão: mesmo mês do ano anterior + 10%.' : 'Sugestão: média dos últimos 3 meses (sem dado do ano anterior).');
  };

  window.metasSalvarConfiguracao = async function metasSalvarConfiguracao(ano, mes) {
    const meta_venda_pdv = document.getElementById('metas-cfg-pdv').value || null;
    const meta_venda_dav = document.getElementById('metas-cfg-dav').value || null;
    const dias_fechados = document.getElementById('metas-cfg-fechados').value || null;
    await apiFetch('/api/metas-venda', { method: 'PATCH', body: JSON.stringify({ ano, mes, meta_venda_pdv, meta_venda_dav, dias_fechados }) });
    closeOverlay();
    metasInicializarModulo();
  };
})();

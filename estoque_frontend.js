// estoque_frontend.js — Módulo de Estoque, Centro de Custo e CMV (Casa de Carnes Cristal)
// Mesmo padrão dos demais módulos do Portal (ver trabalhista_frontend.js): depende de
// apiFetch, openOverlay/closeOverlay, escapeHtml, fmtBRL, campoMenu, ESTILO_INPUT_MENU,
// API_BASE e USUARIO já definidos em index.html.
(function () {
  const EST_ABAS = ['painel', 'reposicao', 'cmv', 'cmv-mes', 'contagem', 'configuracao'];
  let estAbaAtual = 'painel';

  function corAlerta(severidade) {
    if (severidade === 'critico') return '#c0392b';
    if (severidade === 'atencao') return '#b8860b';
    return '#5A2132';
  }

  function estSeloAlertas(alertas) {
    if (!alertas || !alertas.length) return '';
    return alertas.map((a) => `<span title="${escapeHtml(a.descricao)}" style="display:inline-block;margin:1px;padding:1px 6px;border-radius:10px;font-size:11px;color:#fff;background:${corAlerta(a.severidade)}">${a.codigo}</span>`).join('');
  }

  function estNomeAba(aba) {
    return {
      painel: 'Painel', reposicao: 'Reposição', cmv: 'CMV e margem',
      'cmv-mes': 'CMV do mês', contagem: 'Contagem', configuracao: 'Configuração',
    }[aba];
  }

  // Mesmo padrão de abertura do módulo Trabalhista (ver trabalhista_frontend.js,
  // abrirTrabalhista/trabRenderShell): overlay único com abas, nunca um container fixo
  // na página — index.html só precisa de um item de menu chamando abrirEstoque().
  function estRenderShell() {
    const abas = EST_ABAS.map((a) => `<button type="button" class="btn ${a === estAbaAtual ? 'gold' : 'ghost'}" style="padding:6px 14px; font-size:12.5px; margin:0 6px 6px 0;" onclick="estMudarAba('${a}')">${estNomeAba(a)}</button>`).join('');
    openOverlay(`
      <div class="panel-head"><div><h2>Estoque e CMV</h2><p>Famílias de carne, revenda, custo e margem — atualizado pelas notas e pelas vendas do balcão e da distribuidora.</p></div><button class="close-x" onclick="closeOverlay()">✕</button></div>
      <div style="margin-bottom:10px;">${abas}</div>
      <div id="est-conteudo"><p>Carregando…</p></div>
      <div class="panel-actions" style="margin-top:20px;"><button type="button" class="btn ghost" onclick="closeOverlay()">Fechar</button></div>
    `);
    estRenderAbaAtual();
  }

  window.abrirEstoque = function abrirEstoque(abaInicial) {
    estAbaAtual = abaInicial || 'painel';
    estRenderShell();
  };

  window.estMudarAba = function estMudarAba(aba) {
    estAbaAtual = aba;
    estRenderShell();
  };

  window.estRenderAbaAtual = async function estRenderAbaAtual() {
    const el = document.getElementById('est-conteudo');
    if (!el) return;
    el.innerHTML = 'Carregando...';
    try {
      if (estAbaAtual === 'painel') return await estRenderPainel(el);
      if (estAbaAtual === 'reposicao') return await estRenderReposicao(el);
      if (estAbaAtual === 'cmv') return await estRenderCmvMargem(el);
      if (estAbaAtual === 'cmv-mes') return await estRenderCmvMes(el);
      if (estAbaAtual === 'contagem') return await estRenderContagem(el);
      if (estAbaAtual === 'configuracao') return await estRenderConfiguracao(el);
    } catch (e) {
      el.innerHTML = `<p style="color:#c0392b">Erro ao carregar: ${escapeHtml(e.message || String(e))}</p>`;
    }
  };

  // --------------------------------------------------------------------------------- Painel
  async function estRenderPainel(el) {
    const linhas = await apiFetch('/api/estoque/painel');
    const btnProcessar = USUARIO.papel === 'escritorio'
      ? `<button onclick="estProcessarAgora()" style="${ESTILO_INPUT_MENU}background:#5A2132;color:#fff;cursor:pointer;margin-bottom:10px">Processar notas e vendas agora</button>`
      : '';
    el.innerHTML = `
      ${btnProcessar}
      <table style="width:100%;border-collapse:collapse">
        <tr style="background:#EFE9E9;text-align:left"><th style="padding:6px">Família</th><th>Centro de custo</th><th>Saldo (kg)</th><th>Consumo/dia (kg)</th><th>Cobertura (dias)</th><th>Custo médio/kg</th><th>Sugestão de compra (kg)</th><th>Alertas</th></tr>
        ${linhas.map((l) => `
          <tr style="border-bottom:1px solid #eee">
            <td style="padding:6px">${escapeHtml(l.nome)}</td>
            <td>${escapeHtml(l.centro_custo)}</td>
            <td>${l.saldo_atual_kg}</td>
            <td>${l.consumo_medio_diario_kg}</td>
            <td>${l.cobertura_dias ?? '—'}</td>
            <td>${l.custo_medio_kg != null ? fmtBRL(l.custo_medio_kg) : '—'}</td>
            <td>${l.sugestao_compra_kg}</td>
            <td>${estSeloAlertas(l.alertas)}</td>
          </tr>`).join('')}
      </table>`;
  }

  window.estProcessarAgora = async function estProcessarAgora() {
    try {
      const r = await apiFetch('/api/estoque/processar', { method: 'POST', body: JSON.stringify({}) });
      alert(`Processado: ${r.notas.movimentosGerados} entradas de nota, ${r.varejo.movimentosGerados} dias de venda balcão, ${r.distribuidora.movimentosGerados} dias de venda DAV.` +
        (r.notas.sugestoesNovas ? `\n${r.notas.sugestoesNovas} nova(s) sugestão(ões) de classificação na fila.` : ''));
      estRenderAbaAtual();
    } catch (e) {
      alert('Erro ao processar: ' + (e.message || e));
    }
  };

  // ------------------------------------------------------------------------------ Reposição
  async function estRenderReposicao(el) {
    const linhas = await apiFetch('/api/estoque/reposicao');
    if (!linhas.length) { el.innerHTML = '<p>Nada a repor no momento.</p>'; return; }
    el.innerHTML = `
      <table style="width:100%;border-collapse:collapse">
        <tr style="background:#EFE9E9;text-align:left"><th style="padding:6px">Família</th><th>Saldo (kg)</th><th>Demanda prevista (kg)</th><th>Sugestão de compra (kg)</th><th>Alertas</th></tr>
        ${linhas.map((l) => `<tr style="border-bottom:1px solid #eee"><td style="padding:6px">${escapeHtml(l.nome)}</td><td>${l.saldo_atual_kg}</td><td>${l.demanda_prevista_kg}</td><td><b>${l.sugestao_compra_kg}</b></td><td>${estSeloAlertas(l.alertas)}</td></tr>`).join('')}
      </table>`;
  }

  // ------------------------------------------------------------------------------ CMV/margem
  async function estRenderCmvMargem(el) {
    const linhas = await apiFetch('/api/estoque/cmv-margem');
    el.innerHTML = `
      <table style="width:100%;border-collapse:collapse">
        <tr style="background:#EFE9E9;text-align:left"><th style="padding:6px">Produto</th><th>Família</th><th>Preço de venda</th><th>CMV unitário</th><th>Margem</th><th>Fonte</th></tr>
        ${linhas.map((l) => `
          <tr style="border-bottom:1px solid #eee;${l.margem_pct != null && l.margem_pct < 20 ? 'background:#fdecea' : ''}">
            <td style="padding:6px">${escapeHtml(l.descricao || ('cód. ' + l.pdv_codigo))}</td>
            <td>${escapeHtml(l.familia)}</td>
            <td>${fmtBRL(l.preco_venda)}</td>
            <td>${fmtBRL(l.cmv_unitario)}</td>
            <td>${l.margem_pct != null ? l.margem_pct + '%' : '—'}</td>
            <td>${l.estimado ? '<span style="color:#b8860b">ESTIMATIVA</span>' : escapeHtml(l.fonte)}</td>
          </tr>`).join('')}
      </table>`;
  }

  // ------------------------------------------------------------------------------ CMV do mês
  async function estRenderCmvMes(el) {
    const mesPadrao = new Date().toISOString().slice(0, 7);
    el.innerHTML = `
      <div style="margin-bottom:10px">Mês: <input type="month" id="est-cmv-mes-input" value="${mesPadrao}" style="${ESTILO_INPUT_MENU}" onchange="estCarregarCmvMes()"></div>
      <div id="est-cmv-mes-tabela">Carregando...</div>`;
    await estCarregarCmvMes();
  }

  window.estCarregarCmvMes = async function estCarregarCmvMes() {
    const mes = document.getElementById('est-cmv-mes-input').value;
    const r = await apiFetch('/api/estoque/cmv-mes?mes=' + mes);
    document.getElementById('est-cmv-mes-tabela').innerHTML = `
      <table style="width:100%;border-collapse:collapse">
        <tr style="background:#EFE9E9;text-align:left"><th style="padding:6px">Centro de custo</th><th>CMV teórico</th><th>CMV pelo estoque</th><th>Perda não explicada</th></tr>
        ${r.familias.map((f) => `<tr style="border-bottom:1px solid #eee"><td style="padding:6px">${escapeHtml(f.centro_custo)}</td><td>${fmtBRL(f.cmv_teorico)}</td><td>${fmtBRL(f.cmv_pelo_estoque)}</td><td>${fmtBRL(f.perda_nao_explicada_reais)} (${f.perda_nao_explicada_pct ?? '—'}%)</td></tr>`).join('')}
      </table>`;
  };

  // -------------------------------------------------------------------------------- Contagem
  async function estRenderContagem(el) {
    const contagens = await apiFetch('/api/estoque/contagens');
    el.innerHTML = `
      <button onclick="estNovaContagem()" style="${ESTILO_INPUT_MENU}background:#5A2132;color:#fff;cursor:pointer;margin-bottom:10px">Nova contagem</button>
      <h4>Histórico</h4>
      <table style="width:100%;border-collapse:collapse">
        <tr style="background:#EFE9E9;text-align:left"><th style="padding:6px">Data</th><th>Tipo</th><th>Momento</th><th>Lançado por</th></tr>
        ${contagens.map((c) => `<tr style="border-bottom:1px solid #eee"><td style="padding:6px">${fmtDate(c.data)}</td><td>${escapeHtml(c.tipo)}</td><td>${escapeHtml(c.momento || '—')}</td><td>${escapeHtml(c.criado_por_papel || '—')}</td></tr>`).join('')}
      </table>`;
  }

  window.estNovaContagem = async function estNovaContagem() {
    const hoje = new Date().toISOString().slice(0, 10);
    openOverlay(`
      <h3>Nova contagem</h3>
      <p>Lance a quantidade contada (kg para família de carne, unidade do PDV para revenda). Deixe em branco o que quiser pular.</p>
      ${campoMenu('Tipo', `<select id="est-nova-tipo" style="${ESTILO_INPUT_MENU}"><option value="ciclica">Semanal (cíclica)</option><option value="mensal">Mensal (geral)</option></select>`)}
      ${campoMenu('Data', `<input type="date" id="est-nova-data" value="${hoje}" style="${ESTILO_INPUT_MENU}">`)}
      <div id="est-nova-itens">Carregando itens de maior valor...</div>
      <button onclick="estSalvarContagem()" style="${ESTILO_INPUT_MENU}background:#5A2132;color:#fff;cursor:pointer;margin-top:10px">Salvar contagem</button>
      <button onclick="closeOverlay()" style="${ESTILO_INPUT_MENU}margin-top:10px;margin-left:6px">Cancelar</button>
    `);
    const linhas = await apiFetch('/api/estoque/painel');
    const top20 = linhas.slice(0, 20);
    document.getElementById('est-nova-itens').innerHTML = top20.map((l, i) => `
      <div style="display:flex;align-items:center;gap:8px;margin:4px 0">
        <label style="flex:1">${escapeHtml(l.nome)} <small>(saldo teórico ${l.saldo_atual_kg} kg)</small></label>
        <input type="number" step="0.01" inputmode="decimal" data-familia="${l.familia}" class="est-item-contado" style="${ESTILO_INPUT_MENU}width:100px" placeholder="kg">
      </div>`).join('');
  };

  window.estSalvarContagem = async function estSalvarContagem() {
    const tipo = document.getElementById('est-nova-tipo').value;
    const data = document.getElementById('est-nova-data').value;
    const { id } = await apiFetch('/api/estoque/contagens', { method: 'POST', body: JSON.stringify({ tipo, data, momento: 'fim_do_dia' }) });
    const itens = [...document.querySelectorAll('.est-item-contado')]
      .filter((inp) => inp.value !== '')
      .map((inp) => ({ familia_codigo: inp.dataset.familia, quantidade: Number(inp.value), unidade: 'kg' }));
    if (!itens.length) { alert('Nenhum item preenchido.'); return; }
    const r = await apiFetch(`/api/estoque/contagens/${id}/itens`, { method: 'POST', body: JSON.stringify({ itens }) });
    const alertas = r.itens.filter((i) => i.alerta_E06_perda_alta);
    closeOverlay();
    alert(alertas.length ? `Contagem salva. Atenção: ${alertas.length} família(s) com diferença acima do esperado (E06).` : 'Contagem salva.');
    estRenderAbaAtual();
  };

  // ---------------------------------------------------------------------------- Configuração
  async function estRenderConfiguracao(el) {
    if (USUARIO.papel !== 'escritorio') { el.innerHTML = '<p>Só o escritório acessa a configuração.</p>'; return; }
    const [fila, familias, fornecedores, parametros] = await Promise.all([
      apiFetch('/api/estoque/fila'),
      apiFetch('/api/estoque/configuracao/familias'),
      apiFetch('/api/estoque/configuracao/fornecedor-canal'),
      apiFetch('/api/estoque/configuracao/parametros'),
    ]);
    el.innerHTML = `
      <h4>Fila "a classificar" — notas pendentes (${fila.notas_pendentes.length})</h4>
      <table style="width:100%;border-collapse:collapse">
        <tr style="background:#EFE9E9;text-align:left"><th style="padding:6px">Fornecedor</th><th>Descrição</th><th>Sugestão</th><th></th></tr>
        ${fila.notas_pendentes.map((d) => `
          <tr style="border-bottom:1px solid #eee">
            <td style="padding:6px">${escapeHtml(d.fornecedor_nome)}</td>
            <td>${escapeHtml(d.descricao_nf)}</td>
            <td>${escapeHtml(d.destino_tipo)}${d.familia_id ? ' (família #' + d.familia_id + ')' : ''}${d.pdv_codigo ? ' (código ' + d.pdv_codigo + ')' : ''}</td>
            <td><button onclick="estAceitarDepara(${d.id}, '${d.destino_tipo}')" style="${ESTILO_INPUT_MENU}cursor:pointer">Aceitar</button></td>
          </tr>`).join('')}
      </table>

      <h4 style="margin-top:20px">Produtos vendidos sem classificação (${fila.produtos_nao_classificados.length})</h4>
      <table style="width:100%;border-collapse:collapse">
        <tr style="background:#EFE9E9;text-align:left"><th style="padding:6px">Código</th><th>Descrição</th><th>Classificar como</th></tr>
        ${fila.produtos_nao_classificados.map((p) => `
          <tr style="border-bottom:1px solid #eee">
            <td style="padding:6px">${p.pdv_codigo}</td>
            <td>${escapeHtml(p.descricao || '—')}</td>
            <td>
              <select id="est-cc-familia-${p.pdv_codigo}" style="${ESTILO_INPUT_MENU}">
                <option value="">— Revenda (sem família) —</option>
                ${familias.map((f) => `<option value="${f.codigo}">${escapeHtml(f.nome)}</option>`).join('')}
              </select>
              <button onclick="estClassificarProduto(${p.pdv_codigo})" style="${ESTILO_INPUT_MENU}cursor:pointer">Salvar</button>
            </td>
          </tr>`).join('')}
      </table>

      <h4 style="margin-top:20px">Famílias e premissas</h4>
      <table style="width:100%;border-collapse:collapse">
        <tr style="background:#EFE9E9;text-align:left"><th style="padding:6px">Família</th><th>Perda %</th><th>Fonte</th><th>Cobertura alvo (dias)</th></tr>
        ${familias.map((f) => `<tr style="border-bottom:1px solid #eee"><td style="padding:6px">${escapeHtml(f.nome)}</td><td>${f.perda_pct}%</td><td>${f.fonte_premissa === 'estimativa geral' ? '<span style="color:#b8860b">ESTIMATIVA – ajustar com teste de desossa</span>' : escapeHtml(f.fonte_premissa || '—')}</td><td>${f.cobertura_alvo_dias ?? '—'}</td></tr>`).join('')}
      </table>

      <h4 style="margin-top:20px">Canal dos fornecedores</h4>
      <table style="width:100%;border-collapse:collapse">
        <tr style="background:#EFE9E9;text-align:left"><th style="padding:6px">Fornecedor</th><th>Canal</th><th>% varejo (se misto)</th></tr>
        ${fornecedores.map((f) => `<tr style="border-bottom:1px solid #eee"><td style="padding:6px">${escapeHtml(f.fornecedor_nome)}</td><td>${escapeHtml(f.canal)}</td><td>${f.pct_varejo ?? '—'}</td></tr>`).join('')}
      </table>

      <h4 style="margin-top:20px">Parâmetros gerais</h4>
      <p>Dias de média de consumo: ${parametros.dias_media_consumo} · Prazo de entrega: ${parametros.prazo_entrega_dias} dia(s) · Dias de segurança: ${parametros.dias_seguranca} ·
      Tolerância de divergência: ${parametros.tolerancia_divergencia_pct}% · Margem mínima: ${parametros.margem_minima_pct}%</p>
    `;
  }

  window.estAceitarDepara = async function estAceitarDepara(id, destinoTipo) {
    await apiFetch(`/api/estoque/fila/depara/${id}`, { method: 'PATCH', body: JSON.stringify({ destino_tipo: destinoTipo }) });
    estRenderAbaAtual();
  };

  window.estClassificarProduto = async function estClassificarProduto(pdvCodigo) {
    const familiaCodigo = document.getElementById('est-cc-familia-' + pdvCodigo).value;
    // Quando há família, o centro de custo é derivado dela no backend (BOVINO/SUINO/
    // AVES/etc., conforme a família escolhida) — aqui só precisamos informar um centro
    // de custo quando NÃO há família (revenda); "MERCEARIA" é um padrão razoável que o
    // escritório pode depois ajustar para BEBIDAS reclassificando o produto de novo.
    await apiFetch('/api/estoque/produtos-classificacao', {
      method: 'POST',
      body: JSON.stringify({
        pdv_codigo: pdvCodigo,
        familia_codigo: familiaCodigo || null,
        centro_custo: familiaCodigo ? undefined : 'MERCEARIA',
        canal: 'varejo',
      }),
    });
    estRenderAbaAtual();
  };
})();

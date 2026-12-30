// estoque_frontend.js — Módulo de Estoque, Centro de Custo e CMV (Casa de Carnes Cristal)
// Mesmo padrão dos demais módulos do Portal (ver trabalhista_frontend.js): depende de
// apiFetch, openOverlay/closeOverlay, escapeHtml, fmtBRL, campoMenu, ESTILO_INPUT_MENU,
// API_BASE e USUARIO já definidos em index.html.
(function () {
  const EST_ABAS = ['painel', 'notas', 'reposicao', 'cmv', 'cmv-mes', 'contagem', 'configuracao'];
  let estAbaAtual = 'painel';

  function corAlerta(severidade) {
    if (severidade === 'critico') return '#c0392b';
    if (severidade === 'atencao') return '#b8860b';
    return '#5A2132';
  }

  // Rótulos em português claro (o código E01… fica só no tooltip).
  const EST_ROTULO_ALERTA = {
    E01: 'Repor', E02: 'Estoque em excesso', E03: 'Sem venda há 30 dias', E04: 'Custo subiu',
    E05: 'Margem baixa', E06: 'Perda alta', E07: 'Nota sem classificar', E08: 'Dado faltando',
    E09: 'Estimativa', E10: 'Saldo negativo',
  };

  function estSeloAlertas(alertas) {
    if (!alertas || !alertas.length) return '<span style="color:var(--ink-faint)">Sem alertas</span>';
    return alertas.map((a) => `<span title="${escapeHtml(a.codigo + ' — ' + a.descricao)}" style="display:inline-block;margin:1px 3px 1px 0;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;color:#fff;background:${corAlerta(a.severidade)}">${escapeHtml(EST_ROTULO_ALERTA[a.codigo] || a.codigo)}</span>`).join('');
  }

  // Formatação padrão pt-BR (a tela mostrava 2.1, 268.1, 0 sem unidade).
  function estKg(v) { return v == null ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' kg'; }
  function estNum(v, casas) { return v == null ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: casas == null ? 1 : casas }); }
  function estData(v) { return v ? new Date(v).toLocaleDateString('pt-BR') : '—'; }

  function estNomeAba(aba) {
    return {
      painel: 'Painel', notas: 'Classificar notas', reposicao: 'Reposição', cmv: 'CMV e margem',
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
      if (estAbaAtual === 'notas') return await estRenderNotas(el);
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
    const ehEscritorio = USUARIO.papel === 'escritorio';
    // Faixa de situação: explica POR QUE os números podem estar zerados (notas sem classificar, nenhuma venda processada).
    let avisos = '';
    if (ehEscritorio) {
      try {
        const fila = await apiFetch('/api/estoque/fila');
        const pend = fila.notas_pendentes || [];
        if (pend.length) {
          const valor = pend.reduce((t, d) => t + Number(d.valor_total || 0), 0);
          avisos += `<div style="padding:12px 14px;margin-bottom:10px;border-radius:10px;background:var(--gold-wash);color:var(--ink)"><strong>${pend.length} itens de nota ainda sem classificação</strong> (${fmtBRL(valor)} em compras desde o saldo inicial). Enquanto não forem classificados, o custo médio e o CMV não são calculados. <a href="#" onclick="estMudarAba('notas');return false" style="color:var(--gold);font-weight:600">Classificar agora</a></div>`;
        }
      } catch (_) { /* o painel segue sem o aviso */ }
    }
    if (linhas.length && linhas.every((l) => Number(l.consumo_medio_diario_kg) === 0)) {
      avisos += `<div style="padding:12px 14px;margin-bottom:10px;border-radius:10px;background:var(--paper-2);color:var(--ink)">Nenhuma venda foi processada ainda, por isso o consumo por dia, a duração do estoque e a sugestão de compra aparecem zerados. ${ehEscritorio ? 'Use o botão abaixo depois de classificar as notas.' : ''}</div>`;
    }
    const btnProcessar = ehEscritorio
      ? `<button class="btn gold" style="margin-bottom:12px" onclick="estProcessarAgora()">Processar notas e vendas agora</button>`
      : '';
    el.innerHTML = `
      ${avisos}
      ${btnProcessar}
      <table class="report">
        <tr><th>Família</th><th>Grupo</th><th>Saldo</th><th>Consumo médio por dia</th><th>Estoque dura (dias)</th><th>Custo médio por kg</th><th>Sugestão de compra</th><th>Situação</th></tr>
        ${linhas.map((l) => `
          <tr>
            <td>${escapeHtml(l.nome)}</td>
            <td>${escapeHtml(l.centro_custo)}</td>
            <td>${estKg(l.saldo_atual_kg)}</td>
            <td>${estKg(l.consumo_medio_diario_kg)}</td>
            <td>${l.cobertura_dias != null ? estNum(l.cobertura_dias) : '—'}</td>
            <td>${l.custo_medio_kg != null ? fmtBRL(l.custo_medio_kg) : '—'}</td>
            <td>${Number(l.sugestao_compra_kg) > 0 ? estKg(l.sugestao_compra_kg) : '—'}</td>
            <td>${estSeloAlertas(l.alertas)}</td>
          </tr>`).join('')}
      </table>
      <p style="margin-top:12px;font-size:12px;color:var(--ink-faint)">Como ler: <em>Saldo</em> = o que entrou (contagem inicial + notas) menos o que saiu (vendas). <em>Estoque dura</em> = saldo ÷ consumo médio por dia. <em>Custo médio por kg</em> vem das notas de entrada já classificadas. Passe o mouse sobre a situação para ver a regra.</p>`;
  }

  window.estProcessarAgora = async function estProcessarAgora() {
    try {
      const r = await apiFetch('/api/estoque/processar', { method: 'POST', body: JSON.stringify({}) });
      alert(`Processado: ${r.notas.movimentosGerados} entradas de nota, ${r.varejo.movimentosGerados} dias de venda balcão, ${r.distribuidora.movimentosGerados} dias de venda DAV.` +
        (r.notas.sugestoesNovas ? `\n${r.notas.sugestoesNovas} nova(s) sugestão(ões) de classificação na fila.` : '') +
        (r.notas.aguardandoFator ? `\n${r.notas.aguardandoFator} item(ns) de nota em caixa/unidade aguardam o fator (kg por unidade) na aba Classificar notas.` : ''));
      estRenderAbaAtual();
    } catch (e) {
      alert('Erro ao processar: ' + (e.message || e));
    }
  };

  // ------------------------------------------------------------------------------ Classificar notas
  // Cada linha = um item de nota de compra (fornecedor + descrição). Ao confirmar, TODAS as notas desse item,
  // passadas e futuras, passam a entrar no estoque na família escolhida.
  let estNotasStatus = 'pendentes';
  let estNotasLinhas = [];
  let estNotasFamilias = [];

  function estNotasLinhaHtml(d) {
    const dest = d.destino_tipo === 'item' ? 'item' : d.destino_tipo === 'familia' ? 'familia' : 'ignorar';
    const famAtual = d.familia_codigo || (d.familia_sugerida && d.familia_sugerida.codigo) || '';
    const opcoesFam = estNotasFamilias.map((f) => `<option value="${escapeHtml(f.codigo)}"${f.codigo === famAtual ? ' selected' : ''}>${escapeHtml(f.nome)}</option>`).join('');
    const kg = Number(d.kg_total || 0);
    const volume = d.precisa_fator
      ? `${estNum(d.itens, 0)} lançamento(s) em ${escapeHtml(d.unidade || 'un.')} — a nota não traz o peso`
      : (kg > 0 ? `${estNum(d.itens, 0)} lançamento(s) · ${estKg(kg)} · ${fmtBRL(Number(d.valor_total || 0) / kg)}/kg` : `${estNum(d.itens, 0)} lançamento(s)`);
    const periodo = d.primeira_nota ? `${estData(d.primeira_nota)} a ${estData(d.ultima_nota)}` : 'sem notas após o saldo inicial';
    const dica = d.familia_sugerida && !d.familia_codigo ? `<div style="font-size:11px;color:var(--ink-faint);margin-top:3px">Sugerido: ${escapeHtml(d.familia_sugerida.motivo)}</div>` : '';
    const fatorInicial = Number(d.fator_conversao) !== 1 ? d.fator_conversao : (d.fator_sugerido || '');
    const fator = d.precisa_fator
      ? `<div id="est-n-fatorbox-${d.id}" style="margin-top:6px"><label style="font-size:11px;color:var(--ink-faint)">kg por ${escapeHtml(d.unidade || 'unidade')}</label>
         <input id="est-n-fator-${d.id}" type="text" inputmode="decimal" value="${escapeHtml(String(fatorInicial))}" placeholder="ex.: 20" style="${ESTILO_INPUT_MENU}width:90px;margin-top:2px"></div>`
      : '';
    return `<tr id="est-n-linha-${d.id}">
      <td><strong>${escapeHtml(d.descricao_nf)}</strong><div style="font-size:11px;color:var(--ink-faint)">${escapeHtml(d.fornecedor_nome)}</div></td>
      <td style="white-space:nowrap">${volume}<div style="font-size:11px;color:var(--ink-faint)">${periodo}</div><div><strong>${fmtBRL(Number(d.valor_total || 0))}</strong></div></td>
      <td style="min-width:270px">
        <select id="est-n-dest-${d.id}" onchange="estNotasMudouDestino(${d.id})" style="${ESTILO_INPUT_MENU}margin-top:0">
          <option value="familia"${dest === 'familia' ? ' selected' : ''}>Carne / família de estoque</option>
          <option value="item"${dest === 'item' ? ' selected' : ''}>Revenda (produto do PDV)</option>
          <option value="ignorar"${dest === 'ignorar' ? ' selected' : ''}>Não é estoque (uso e consumo)</option>
        </select>
        <div id="est-n-fambox-${d.id}" style="display:${dest === 'familia' ? 'block' : 'none'}">
          <select id="est-n-fam-${d.id}" style="${ESTILO_INPUT_MENU}"><option value="">— escolha a família —</option>${opcoesFam}</select>${dica}${fator}
        </div>
        <div id="est-n-pdvbox-${d.id}" style="display:${dest === 'item' ? 'block' : 'none'}">
          <input id="est-n-pdv-${d.id}" type="text" inputmode="numeric" value="${d.pdv_codigo || ''}" placeholder="código do produto no PDV" style="${ESTILO_INPUT_MENU}">
          <div style="font-size:11px;color:var(--ink-faint);margin-top:3px">${d.pdv_descricao ? 'Produto: ' + escapeHtml(d.pdv_descricao) : 'Informe o código do produto no PDV'}</div>
        </div>
      </td>
      <td style="white-space:nowrap"><button class="btn gold" style="padding:6px 14px;font-size:12.5px" onclick="estNotasConfirmar(${d.id})">${d.confirmado ? 'Salvar' : 'Confirmar'}</button></td>
    </tr>`;
  }

  async function estRenderNotas(el) {
    if (USUARIO.papel !== 'escritorio') { el.innerHTML = '<p>Só o escritório classifica as notas.</p>'; return; }
    const [fila, familias] = await Promise.all([
      apiFetch('/api/estoque/fila?status=' + estNotasStatus),
      apiFetch('/api/estoque/configuracao/familias'),
    ]);
    estNotasLinhas = fila.notas_pendentes || [];
    estNotasFamilias = familias;
    const total = estNotasLinhas.reduce((t, d) => t + Number(d.valor_total || 0), 0);
    const prontos = estNotasLinhas.filter((d) => !d.confirmado && d.destino_tipo === 'familia' && d.familia_sugerida && !d.precisa_fator);
    const valorProntos = prontos.reduce((t, d) => t + Number(d.valor_total || 0), 0);
    el.innerHTML = `
      <p style="margin:0 0 12px;font-size:13px;color:var(--ink-soft)">Diga em qual família de estoque cada item comprado entra. É isso que permite calcular saldo, custo por kg e CMV. Itens em caixa/unidade sem peso na nota precisam do <em>kg por caixa</em>.</p>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px">
        <select onchange="estNotasTrocarStatus(this.value)" style="${ESTILO_INPUT_MENU}width:auto;margin-top:0">
          <option value="pendentes"${estNotasStatus === 'pendentes' ? ' selected' : ''}>Pendentes</option>
          <option value="confirmadas"${estNotasStatus === 'confirmadas' ? ' selected' : ''}>Já confirmadas</option>
        </select>
        <span style="font-size:13px"><strong>${estNotasLinhas.length}</strong> item(ns) · ${fmtBRL(total)} em compras</span>
        ${prontos.length ? `<button class="btn ghost" onclick="estNotasConfirmarSugestoes()">Confirmar os ${prontos.length} com sugestão (${fmtBRL(valorProntos)})</button>` : ''}
      </div>
      ${estNotasLinhas.length ? `<table class="report">
        <tr><th>Item da nota / fornecedor</th><th>O que representa (desde o saldo inicial)</th><th>Destino no estoque</th><th></th></tr>
        ${estNotasLinhas.map(estNotasLinhaHtml).join('')}
      </table>` : `<p>${estNotasStatus === 'pendentes' ? 'Nenhum item pendente. Agora use "Processar notas e vendas agora" no Painel.' : 'Nenhum item confirmado ainda.'}</p>`}
      <p style="margin-top:12px;font-size:12px;color:var(--ink-faint)">Depois de confirmar, volte ao Painel e use <em>Processar notas e vendas agora</em> para gerar as entradas de estoque e o custo.</p>`;
  }

  window.estNotasTrocarStatus = function (v) { estNotasStatus = v; estRenderAbaAtual(); };

  window.estNotasMudouDestino = function (id) {
    const dest = document.getElementById('est-n-dest-' + id).value;
    document.getElementById('est-n-fambox-' + id).style.display = dest === 'familia' ? 'block' : 'none';
    document.getElementById('est-n-pdvbox-' + id).style.display = dest === 'item' ? 'block' : 'none';
  };

  // Lê os campos da linha e devolve o corpo da requisição (ou lança erro com a mensagem para a usuária).
  function estNotasColetar(id) {
    const d = estNotasLinhas.find((x) => Number(x.id) === Number(id));
    const destino = document.getElementById('est-n-dest-' + id).value;
    const corpo = { id, destino_tipo: destino };
    const nome = d ? d.descricao_nf : 'item ' + id;
    if (destino === 'familia') {
      corpo.familia_codigo = document.getElementById('est-n-fam-' + id).value;
      if (!corpo.familia_codigo) throw new Error(`Escolha a família de "${nome}".`);
      if (d && d.precisa_fator) {
        const f = Number(String(document.getElementById('est-n-fator-' + id).value).replace(',', '.'));
        if (!Number.isFinite(f) || f <= 0) throw new Error(`Informe quantos kg tem cada ${d.unidade || 'unidade'} de "${nome}".`);
        corpo.fator_conversao = f;
      }
    } else if (destino === 'item') {
      const cod = String(document.getElementById('est-n-pdv-' + id).value).replace(/\D/g, '');
      if (!cod) throw new Error(`Informe o código do produto no PDV para "${nome}".`);
      corpo.pdv_codigo = cod;
    }
    return corpo;
  }

  window.estNotasConfirmar = async function (id) {
    try {
      const corpo = estNotasColetar(id);
      await apiFetch(`/api/estoque/fila/depara/${id}`, { method: 'PATCH', body: JSON.stringify(corpo) });
      estRenderAbaAtual();
    } catch (e) { alert(e.message || e); }
  };

  window.estNotasConfirmarSugestoes = async function () {
    try {
      const prontos = estNotasLinhas.filter((d) => !d.confirmado && d.destino_tipo === 'familia' && d.familia_sugerida && !d.precisa_fator);
      const corpos = prontos.map((d) => estNotasColetar(d.id)); // respeita o que ela já alterou na tela
      const valor = prontos.reduce((t, d) => t + Number(d.valor_total || 0), 0);
      if (!confirm(`Confirmar ${corpos.length} itens com a família que está na tela (${fmtBRL(valor)} em compras)?\n\nConfira antes se as famílias estão corretas. Você pode corrigir depois na lista "Já confirmadas".`)) return;
      await apiFetch('/api/estoque/fila/depara/lote', { method: 'POST', body: JSON.stringify({ itens: corpos }) });
      estRenderAbaAtual();
    } catch (e) { alert(e.message || e); }
  };

  // ------------------------------------------------------------------------------ Reposição
  async function estRenderReposicao(el) {
    const linhas = await apiFetch('/api/estoque/reposicao');
    if (!linhas.length) { el.innerHTML = '<p>Nada a repor no momento.</p>'; return; }
    el.innerHTML = `
      <table class="report">
        <tr><th>Família</th><th>Saldo (kg)</th><th>Demanda prevista (kg)</th><th>Sugestão de compra (kg)</th><th>Alertas</th></tr>
        ${linhas.map((l) => `<tr><td>${escapeHtml(l.nome)}</td><td>${l.saldo_atual_kg}</td><td>${l.demanda_prevista_kg}</td><td><b>${l.sugestao_compra_kg}</b></td><td>${estSeloAlertas(l.alertas)}</td></tr>`).join('')}
      </table>`;
  }

  // ------------------------------------------------------------------------------ CMV/margem
  async function estRenderCmvMargem(el) {
    const linhas = await apiFetch('/api/estoque/cmv-margem');
    el.innerHTML = `
      <table class="report">
        <tr><th>Produto</th><th>Família</th><th>Preço de venda</th><th>CMV unitário</th><th>Margem</th><th>Fonte</th></tr>
        ${linhas.map((l) => `
          <tr style="border-bottom:1px solid #eee;${l.margem_pct != null && l.margem_pct < 20 ? 'background:#fdecea' : ''}">
            <td>${escapeHtml(l.descricao || ('cód. ' + l.pdv_codigo))}</td>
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
      <table class="report">
        <tr><th>Centro de custo</th><th>CMV teórico</th><th>CMV pelo estoque</th><th>Perda não explicada</th></tr>
        ${r.familias.map((f) => `<tr><td>${escapeHtml(f.centro_custo)}</td><td>${fmtBRL(f.cmv_teorico)}</td><td>${fmtBRL(f.cmv_pelo_estoque)}</td><td>${fmtBRL(f.perda_nao_explicada_reais)} (${f.perda_nao_explicada_pct ?? '—'}%)</td></tr>`).join('')}
      </table>`;
  };

  // -------------------------------------------------------------------------------- Contagem
  async function estRenderContagem(el) {
    const contagens = await apiFetch('/api/estoque/contagens');
    el.innerHTML = `
      <button onclick="estNovaContagem()" style="${ESTILO_INPUT_MENU}background:#5A2132;color:#fff;cursor:pointer;margin-bottom:10px">Nova contagem</button>
      <h4>Histórico</h4>
      <table class="report">
        <tr><th>Data</th><th>Tipo</th><th>Momento</th><th>Lançado por</th></tr>
        ${contagens.map((c) => `<tr><td>${fmtDate(c.data)}</td><td>${escapeHtml(c.tipo)}</td><td>${escapeHtml(c.momento || '—')}</td><td>${escapeHtml(c.criado_por_papel || '—')}</td></tr>`).join('')}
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
      <p style="margin:0 0 14px">A classificação dos itens das notas de compra agora está na aba <a href="#" onclick="estMudarAba('notas');return false" style="color:var(--gold);font-weight:600">Classificar notas</a>.</p>

      <h4 style="margin-top:8px">Produtos vendidos sem classificação (${fila.produtos_nao_classificados.length})</h4>
      <table class="report">
        <tr><th>Código</th><th>Descrição</th><th>Classificar como</th></tr>
        ${fila.produtos_nao_classificados.map((p) => `
          <tr>
            <td>${p.pdv_codigo}</td>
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
      <table class="report">
        <tr><th>Família</th><th>Perda %</th><th>Fonte</th><th>Cobertura alvo (dias)</th></tr>
        ${familias.map((f) => `<tr><td>${escapeHtml(f.nome)}</td><td>${f.perda_pct}%</td><td>${f.fonte_premissa === 'estimativa geral' ? '<span style="color:#b8860b">ESTIMATIVA – ajustar com teste de desossa</span>' : escapeHtml(f.fonte_premissa || '—')}</td><td>${f.cobertura_alvo_dias ?? '—'}</td></tr>`).join('')}
      </table>

      <h4 style="margin-top:20px">Canal dos fornecedores</h4>
      <table class="report">
        <tr><th>Fornecedor</th><th>Canal</th><th>% varejo (se misto)</th></tr>
        ${fornecedores.map((f) => `<tr><td>${escapeHtml(f.fornecedor_nome)}</td><td>${escapeHtml(f.canal)}</td><td>${f.pct_varejo ?? '—'}</td></tr>`).join('')}
      </table>

      <h4 style="margin-top:20px">Parâmetros gerais</h4>
      <p>Dias de média de consumo: ${parametros.dias_media_consumo} · Prazo de entrega: ${parametros.prazo_entrega_dias} dia(s) · Dias de segurança: ${parametros.dias_seguranca} ·
      Tolerância de divergência: ${parametros.tolerancia_divergencia_pct}% · Margem mínima: ${parametros.margem_minima_pct}%</p>
    `;
  }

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

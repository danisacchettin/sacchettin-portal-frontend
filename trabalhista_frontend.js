/* ==========================================================================================
   MÓDULO TRABALHISTA — escala, jornada e alertas (EC 141/2026).
   Abre a partir do mesmo botão/overlay de "Funcionários" (ver index.html, abrirTrabalhista()),
   com abas: Painel, Cadastro (campos trabalhistas), Escala, Calendário, Ponto, Parâmetros.
   Usa os mesmos utilitários já existentes no index.html: apiFetch, openOverlay, closeOverlay,
   escapeHtml, fmtDate, campoMenu, ESTILO_INPUT_MENU. Não reimplementa nada do cadastro básico
   de RH (nome/cargo/salário/VT/VA/INSS/FGTS) — isso continua na tela "Cadastro" já existente.
   ========================================================================================== */

const TRAB_ABAS = ['painel', 'cadastro', 'escala', 'calendario', 'documentos', 'ponto', 'parametros'];
const TRAB_ROTULOS = { painel: 'Painel', cadastro: 'Cadastro', escala: 'Escala', calendario: 'Calendário', documentos: 'Documentos para assinatura', ponto: 'Ponto', parametros: 'Parâmetros e feriados' };

let _trabAbaAtual = 'painel';
let _trabFuncionarios = [];
let _trabTurnos = [];
let _trabModelos = [];

function trabSeveridadeCor(sev) {
  return sev === 'critico' ? 'var(--red)' : (sev === 'atencao' ? '#b8860b' : 'var(--ink-faint)');
}

async function abrirTrabalhista(abaInicial) {
  _trabAbaAtual = abaInicial || 'painel';
  openOverlay(`<div class="panel-head"><div><h2>Trabalhista</h2><p>Carregando…</p></div><button class="close-x" onclick="closeOverlay()">✕</button></div>`);
  try {
    [_trabFuncionarios, _trabTurnos, _trabModelos] = await Promise.all([
      apiFetch('/api/trabalhista/funcionarios').catch(() => []),
      apiFetch('/api/trabalhista/turnos').catch(() => []),
      apiFetch('/api/trabalhista/escalas').catch(() => []),
    ]);
  } catch (e) { /* segue com listas vazias; cada aba trata o próprio erro de rede */ }
  trabRenderShell();
}

function trabRenderShell() {
  const abas = TRAB_ABAS.map(a => `<button type="button" class="btn ${a === _trabAbaAtual ? 'gold' : 'ghost'}" style="padding:6px 14px; font-size:12.5px; margin:0 6px 6px 0;" onclick="trabMudarAba('${a}')">${TRAB_ROTULOS[a]}</button>`).join('');
  openOverlay(`
    <div class="panel-head">
      <div><h2>Trabalhista</h2><p>Escala, jornada, prazos legais e alertas — EC 141/2026 (42h semanais, 2 repousos).</p></div>
      <button class="close-x" onclick="closeOverlay()">✕</button>
    </div>
    <div style="margin-bottom:10px;">${abas}</div>
    <div id="trabConteudo"><p>Carregando…</p></div>
    <div class="panel-actions" style="margin-top:20px;"><button type="button" class="btn ghost" onclick="closeOverlay()">Fechar</button></div>
  `);
  trabRenderAbaAtual();
}

function trabMudarAba(aba) {
  _trabAbaAtual = aba;
  trabRenderShell();
}

async function trabRenderAbaAtual() {
  const el = document.getElementById('trabConteudo');
  if (!el) return;
  if (_trabAbaAtual === 'painel') return trabRenderPainel(el);
  if (_trabAbaAtual === 'cadastro') return trabRenderCadastro(el);
  if (_trabAbaAtual === 'escala') return trabRenderEscala(el);
  if (_trabAbaAtual === 'calendario') return trabRenderCalendario(el);
  if (_trabAbaAtual === 'documentos') return trabRenderDocumentos(el);
  if (_trabAbaAtual === 'ponto') return trabRenderPonto(el);
  if (_trabAbaAtual === 'parametros') return trabRenderParametros(el);
}

/* ---------------------------------- PAINEL ---------------------------------- */
async function trabRenderPainel(el) {
  el.innerHTML = '<p>Carregando alertas…</p>';
  let dados;
  try { dados = await apiFetch('/api/trabalhista/alertas'); }
  catch (e) { el.innerHTML = `<div class="extract-badge" style="color:var(--red);">Erro ao buscar alertas: ${escapeHtml(e.message)}</div>`; return; }

  const pior = dados.alertas.find(a => a.severidade === 'critico');
  const faixa = pior
    ? `<div style="background:var(--red-wash); border:1px solid var(--red); border-radius:10px; padding:12px 16px; margin-bottom:14px; color:var(--red); font-weight:600;">⚠ ${escapeHtml(pior.mensagem)}</div>`
    : '';

  const linhas = dados.alertas.map(a => `
    <tr>
      <td><span class="tag-status" style="background:transparent; color:${trabSeveridadeCor(a.severidade)}; font-weight:700;">${a.chave.split('|')[0]}</span></td>
      <td>${escapeHtml(a.funcionario || '—')}</td>
      <td>${escapeHtml(a.data_ou_semana || '—')}</td>
      <td>${escapeHtml(a.mensagem)}<div style="font-size:11px; color:var(--ink-faint); margin-top:2px;">${escapeHtml(a.fundamento || '')}</div></td>
      <td><button type="button" class="btn ghost" style="padding:4px 10px; font-size:11.5px;" onclick="trabDarCiencia('${a.chave.replace(/'/g, "\\'")}')">Dar ciência</button></td>
    </tr>`).join('');

  el.innerHTML = `
    ${faixa}
    <div style="display:flex; gap:10px; margin-bottom:14px;">
      <span class="tag-status tag-atraso">Críticos: ${dados.contadores.critico || 0}</span>
      <span class="tag-status" style="background:#fdf3d8; color:#8a6400;">Atenção: ${dados.contadores.atencao || 0}</span>
      <span class="tag-status" style="background:var(--ice,#eaf6f4); color:var(--ink-faint);">Info: ${dados.contadores.info || 0}</span>
    </div>
    <div style="overflow-x:auto;">
      <table class="report"><thead><tr><th>Código</th><th>Funcionário</th><th>Data/semana</th><th>Mensagem</th><th></th></tr></thead>
      <tbody>${linhas || '<tr><td colspan="5">Nenhum alerta no período.</td></tr>'}</tbody></table>
    </div>`;
}

async function trabDarCiencia(chave) {
  const justificativa = prompt('Justificativa (opcional):') || null;
  try {
    await apiFetch('/api/trabalhista/alertas/ciencia', { method: 'POST', body: JSON.stringify({ chave, justificativa }) });
    trabRenderPainel(document.getElementById('trabConteudo'));
  } catch (e) { alert('Erro ao registrar ciência: ' + e.message); }
}

/* ---------------------------------- CADASTRO (campos trabalhistas) ---------------------------------- */
function trabRenderCadastro(el) {
  const linhas = _trabFuncionarios.map(f => {
    const selos = [];
    if (f.registrado === false) selos.push(`<span class="tag-status tag-atraso">NÃO REGISTRADO${f.regularizar_ate ? ' – regularizar até ' + fmtDate(f.regularizar_ate) : ''}</span>`);
    if (f.status === 'Bloqueado (menor)') selos.push('<span class="tag-status tag-atraso">MENOR – BLOQUEADO</span>');
    return `
    <tr data-id="${f.id}">
      <td><div style="font-weight:600;">${escapeHtml(f.nome)}</div><div style="font-size:11px; color:var(--ink-faint);">${escapeHtml(f.funcao_operacional || f.cargo || '—')}</div>${selos.join(' ')}</td>
      <td><span class="tag-status ${f.status === 'Ativo' ? 'tag-aberto' : 'tag-pago'}">${escapeHtml(f.status)}</span></td>
      <td>${f.usa_faca_serra ? 'sim' : 'não'}</td>
      <td>${f.entra_camara_fria ? 'sim' : 'não'}</td>
      <td>${f.ferias_status ? escapeHtml(f.ferias_status) : '—'}</td>
      <td><button type="button" class="btn ghost" style="padding:6px 14px; font-size:12px;" onclick="trabEditarCadastro(${f.id})">Editar dados trabalhistas</button></td>
    </tr>`;
  }).join('');

  el.innerHTML = `
    <p style="font-size:12.5px; color:var(--ink-faint); margin-bottom:10px;">O cadastro básico (nome, salário, VT/VA, INSS/FGTS) continua na tela "Funcionários" de sempre. Aqui ficam só os campos do módulo trabalhista.</p>
    <div style="overflow-x:auto;">
    <table class="report"><thead><tr><th>Nome / função</th><th>Status</th><th>Faca/serra</th><th>Câmara fria</th><th>Férias</th><th></th></tr></thead>
    <tbody id="trabCadastroBody">${linhas || '<tr><td colspan="6">Nenhum funcionário.</td></tr>'}</tbody></table>
    </div>`;
}

function trabEditarCadastro(id) {
  const f = _trabFuncionarios.find(x => String(x.id) === String(id));
  if (!f) return;
  const v = x => (x == null ? '' : escapeHtml(String(x).slice(0, 10)));
  const n = x => (x == null ? '' : escapeHtml(String(x)));
  const dt = (nome, label) => campoMenu(label, `<input type="date" name="${nome}" value="${v(f[nome])}" style="${ESTILO_INPUT_MENU}">`);
  const tx = (nome, label) => campoMenu(label, `<input type="text" name="${nome}" value="${n(f[nome])}" style="${ESTILO_INPUT_MENU}">`);
  const bo = (nome, label) => campoMenu(label, `<select name="${nome}" style="${ESTILO_INPUT_MENU}"><option value="">—</option><option value="true" ${f[nome] === true ? 'selected' : ''}>Sim</option><option value="false" ${f[nome] === false ? 'selected' : ''}>Não</option></select>`);
  const sel = (nome, label, opcoes) => campoMenu(label, `<select name="${nome}" style="${ESTILO_INPUT_MENU}">${opcoes.map(o => `<option value="${o}" ${f[nome] === o ? 'selected' : ''}>${o || '—'}</option>`).join('')}</select>`);

  document.getElementById('trabConteudo').innerHTML = `
    <div class="panel-head" style="padding-top:0;"><div><h2 style="font-size:18px;">Editar dados trabalhistas</h2><p>${escapeHtml(f.nome)}</p></div></div>
    <form id="formTrabCadastro" class="notes-box" style="border-top:none; padding-top:0;">
      ${sel('status', 'Status', ['Ativo', 'Inativo', 'Em aviso prévio', 'Afastado', 'Bloqueado (menor)', 'Desligado'])}
      ${bo('registrado', 'Registrado (CTPS/eSocial)')}
      ${dt('regularizar_ate', 'Prazo para regularizar (se não registrado)')}
      ${dt('data_entrada_real', 'Data de entrada real')}
      ${dt('data_nascimento', 'Data de nascimento')}
      ${tx('responsavel_legal', 'Responsável legal (se menor)')}
      ${tx('funcao_operacional', 'Função operacional')}
      ${bo('usa_faca_serra', 'Usa faca/serra (Lista TIP)')}
      ${bo('entra_camara_fria', 'Entra em câmara fria (Lista TIP)')}
      ${bo('acordo_intervalo_escrito', 'Acordo de intervalo estendido por escrito')}
      ${bo('remuneracao_variavel', 'Remuneração variável/comissão')}
      ${campoMenu('Histórico de alteração salarial', `<textarea name="alteracao_salarial_obs" style="${ESTILO_INPUT_MENU} min-height:60px;">${n(f.alteracao_salarial_obs)}</textarea>`)}
      ${dt('aviso_previo_inicio', 'Início do aviso prévio')}
      ${dt('aviso_previo_fim', 'Fim do aviso prévio')}
      ${sel('tipo_desligamento', 'Tipo de desligamento', ['', 'pedido_demissao', 'sem_justa_causa', 'justa_causa', 'acordo', 'termino_experiencia'])}
      ${dt('data_desligamento', 'Data de desligamento')}
      ${sel('ferias_status', 'Situação das férias', ['nao_informado', 'em_dia', 'programada', 'vencida', 'gozada'])}
      ${dt('ferias_gozo_inicio', 'Início do gozo de férias')}
      ${dt('ferias_gozo_fim', 'Fim do gozo de férias')}
      ${dt('aso_admissional', 'ASO admissional')}
      ${dt('aso_periodico_validade', 'Validade do ASO periódico')}
      <div id="trabCadastroMsg" style="font-size:12px; margin-top:12px; display:none;"></div>
      <div style="margin-top:14px; display:flex; gap:10px;">
        <button type="submit" class="btn gold">Salvar</button>
        <button type="button" class="btn ghost" onclick="trabRenderAbaAtual()">Cancelar</button>
      </div>
    </form>`;

  document.getElementById('formTrabCadastro').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const msg = document.getElementById('trabCadastroMsg');
    msg.style.display = 'none';
    const corpo = {};
    for (const [chave, valor] of fd.entries()) {
      if (valor === '') { corpo[chave] = null; continue; }
      if (valor === 'true') { corpo[chave] = true; continue; }
      if (valor === 'false') { corpo[chave] = false; continue; }
      corpo[chave] = valor;
    }
    try {
      await apiFetch(`/api/trabalhista/funcionarios/${f.id}`, { method: 'PATCH', body: JSON.stringify(corpo) });
      _trabFuncionarios = await apiFetch('/api/trabalhista/funcionarios');
      trabRenderAbaAtual();
    } catch (err) {
      msg.textContent = 'Erro: ' + err.message; msg.style.color = 'var(--red)'; msg.style.display = 'block';
    }
  });
}

/* ---------------------------------- ESCALA ---------------------------------- */
let _trabModeloSelecionadoId = null;

function trabRenderEscala(el) {
  if (!_trabModeloSelecionadoId && _trabModelos.length) _trabModeloSelecionadoId = _trabModelos[0].id;
  const opcoesModelo = _trabModelos.map(m => `<option value="${m.id}" ${m.id === _trabModeloSelecionadoId ? 'selected' : ''}>${escapeHtml(m.codigo)} — ${escapeHtml(m.nome)}</option>`).join('');
  el.innerHTML = `
    <div style="display:flex; gap:12px; align-items:center; margin-bottom:12px; flex-wrap:wrap;">
      <select id="trabSelectModelo" style="${ESTILO_INPUT_MENU} max-width:360px;" onchange="trabModeloMudou(this.value)">${opcoesModelo || '<option>Nenhum modelo cadastrado</option>'}</select>
      <button type="button" class="btn ghost" style="padding:6px 14px; font-size:12px;" onclick="trabImprimirEscala()">Imprimir (mês atual)</button>
    </div>
    <div id="trabGradeEscala"><p>Carregando grade…</p></div>`;
  trabCarregarGrade();
}

function trabModeloMudou(id) {
  _trabModeloSelecionadoId = Number(id);
  trabCarregarGrade();
}

async function trabCarregarGrade() {
  const container = document.getElementById('trabGradeEscala');
  const modelo = _trabModelos.find(m => m.id === _trabModeloSelecionadoId);
  if (!modelo) { container.innerHTML = '<p>Cadastre um modelo de escala em "Parâmetros" / via API para começar.</p>'; return; }

  let itens;
  try { itens = await apiFetch('/api/trabalhista/escala-calendario?de=' + modelo.vigencia_inicio + '&ate=' + (modelo.vigencia_fim || modelo.vigencia_inicio)); }
  catch (e) { container.innerHTML = `<div class="extract-badge" style="color:var(--red);">Erro: ${escapeHtml(e.message)}</div>`; return; }

  // grade semana_ciclo x dia_semana x funcionário, lida da combinação dos itens já salvos via /escalas (fonte de verdade para edição)
  const itensSalvos = await apiFetch(`/api/trabalhista/escalas`).catch(() => []); // placeholder: a edição usa POST .../itens com a grade inteira
  const diasSemana = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const semanas = Array.from({ length: modelo.ciclo_semanas }, (_, i) => i + 1);
  const funcionariosDaEscala = _trabFuncionarios.filter(f => f.status !== 'Bloqueado (menor)' && f.status !== 'Desligado');

  let grade = window._trabGradeEdicao || {};
  if (!window._trabGradeEdicaoModeloId || window._trabGradeEdicaoModeloId !== modelo.id) {
    grade = {}; window._trabGradeEdicaoModeloId = modelo.id; window._trabGradeEdicao = grade;
  }

  let html = `<div style="overflow-x:auto;"><table class="report"><thead><tr><th>Semana</th><th>Pessoa</th>${diasSemana.map(d => `<th>${d}</th>`).join('')}</tr></thead><tbody>`;
  for (const semana of semanas) {
    for (const func of funcionariosDaEscala) {
      html += `<tr><td>${semana}</td><td>${escapeHtml(func.nome)}</td>`;
      for (let dia = 1; dia <= 7; dia++) {
        const chave = `${semana}|${dia}|${func.id}`;
        const opcoes = ['<option value="">Folga</option>'].concat(_trabTurnos.map(t => `<option value="${t.id}">${escapeHtml(t.codigo)}</option>`));
        html += `<td><select data-chave="${chave}" style="font-size:11px; padding:3px;" onchange="trabCelulaEscalaMudou('${chave}', this.value)">${opcoes.join('')}</select></td>`;
      }
      html += '</tr>';
    }
  }
  html += '</tbody></table></div>';
  html += `<div style="margin-top:14px;"><button type="button" class="btn gold" onclick="trabSalvarGradeEscala()">Salvar grade</button></div>
           <div id="trabGradeMsg" style="font-size:12px; margin-top:10px;"></div>`;
  container.innerHTML = html;

  // pré-seleciona os selects conforme itens já existentes
  const porChave = {};
  for (const linha of (itensSalvos.find ? [] : [])) { /* noop — mantido simples: grade começa em branco e é redefinida por completo ao salvar */ }
}

function trabCelulaEscalaMudou(chave, turnoId) {
  window._trabGradeEdicao[chave] = turnoId ? Number(turnoId) : null;
}

async function trabSalvarGradeEscala() {
  const modelo = _trabModelos.find(m => m.id === _trabModeloSelecionadoId);
  const msg = document.getElementById('trabGradeMsg');
  const itens = Object.entries(window._trabGradeEdicao || {}).map(([chave, turnoId]) => {
    const [semana, dia, funcionarioId] = chave.split('|').map(Number);
    return { semana_ciclo: semana, dia_semana: dia, funcionario_id: funcionarioId, turno_id: turnoId };
  });
  try {
    await apiFetch(`/api/trabalhista/escalas/${modelo.id}/itens`, { method: 'POST', body: JSON.stringify({ itens }) });
    msg.textContent = 'Grade salva.'; msg.style.color = 'var(--ink)';
  } catch (e) {
    msg.textContent = 'Erro: ' + e.message + (e.codigo === 'P02_BLOQUEIO_MENOR' ? ' — a grade NÃO foi salva.' : '');
    msg.style.color = 'var(--red)';
  }
}

function trabImprimirEscala() {
  const hoje = new Date();
  const mes = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
  window.open(`${API_BASE || ''}/api/trabalhista/escala-impressao?mes=${mes}`, '_blank');
}

/* ---------------------------------- CALENDÁRIO ---------------------------------- */
async function trabRenderCalendario(el) {
  const hoje = new Date();
  const de = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`;
  const ultimoDia = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
  const ate = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${ultimoDia}`;
  let dados;
  try { dados = await apiFetch(`/api/trabalhista/escala-calendario?de=${de}&ate=${ate}`); }
  catch (e) { el.innerHTML = `<div class="extract-badge" style="color:var(--red);">Erro: ${escapeHtml(e.message)}</div>`; return; }

  const linhas = dados.dias.filter(d => d.fonte === 'excecao').map(d => `
    <tr><td>${escapeHtml(d.data)}</td><td>${escapeHtml(d.funcionario)}</td><td>${d.folga ? 'Folga/falta' : (d.turno_codigo || '—')}</td>
    <td><button type="button" class="btn ghost" style="padding:4px 10px; font-size:11.5px;" onclick="trabExcluirExcecao(${d.funcionario_id},'${d.data}')">Excluir</button></td></tr>`).join('');

  const opcoesFuncionario = _trabFuncionarios.filter(f => f.status !== 'Bloqueado (menor)').map(f => `<option value="${f.id}">${escapeHtml(f.nome)}</option>`).join('');
  const opcoesTurno = ['<option value="">Não trabalha (folga/falta/atestado)</option>'].concat(_trabTurnos.map(t => `<option value="${t.id}">${escapeHtml(t.codigo)}</option>`));

  el.innerHTML = `
    <div class="section-title">Lançar troca de folga / falta / atestado</div>
    <form id="formTrabExcecao" class="notes-box" style="border-top:none; padding-top:0;">
      ${campoMenu('Funcionário', `<select name="funcionario_id" required style="${ESTILO_INPUT_MENU}">${opcoesFuncionario}</select>`)}
      ${campoMenu('Data', `<input type="date" name="data" required style="${ESTILO_INPUT_MENU}">`)}
      ${campoMenu('Motivo', `<select name="motivo" style="${ESTILO_INPUT_MENU}"><option value="troca_folga">Troca de folga (trabalha)</option><option value="falta">Falta</option><option value="atestado">Atestado</option></select>`)}
      ${campoMenu('Turno (se vai trabalhar)', `<select name="turno_id" style="${ESTILO_INPUT_MENU}">${opcoesTurno.join('')}</select>`)}
      <div id="trabExcecaoMsg" style="font-size:12px; margin-top:10px; display:none;"></div>
      <button type="submit" class="btn gold" style="margin-top:12px;">Lançar</button>
    </form>
    <div class="section-title">Exceções do mês</div>
    <div style="overflow-x:auto;"><table class="report"><thead><tr><th>Data</th><th>Funcionário</th><th>O que acontece</th><th></th></tr></thead>
    <tbody>${linhas || '<tr><td colspan="4">Nenhuma exceção lançada neste mês.</td></tr>'}</tbody></table></div>`;

  document.getElementById('formTrabExcecao').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const msg = document.getElementById('trabExcecaoMsg');
    msg.style.display = 'none';
    try {
      await apiFetch('/api/trabalhista/excecoes', {
        method: 'POST', body: JSON.stringify({
          funcionario_id: Number(fd.get('funcionario_id')), data: fd.get('data'), motivo: fd.get('motivo'),
          turno_id: fd.get('turno_id') ? Number(fd.get('turno_id')) : null,
        })
      });
      trabRenderCalendario(document.getElementById('trabConteudo'));
    } catch (err) {
      msg.textContent = 'Erro: ' + err.message; msg.style.color = 'var(--red)'; msg.style.display = 'block';
    }
  });
}

async function trabExcluirExcecao(funcionarioId, data) {
  if (!confirm('Excluir esta exceção?')) return;
  try {
    await apiFetch(`/api/trabalhista/excecoes?funcionario_id=${funcionarioId}&data=${data}`, { method: 'DELETE' });
    trabRenderCalendario(document.getElementById('trabConteudo'));
  } catch (e) { alert('Erro: ' + e.message); }
}

/* ---------------------------------- PONTO (opcional) ---------------------------------- */
function trabRenderPonto(el) {
  const opcoesFuncionario = _trabFuncionarios.filter(f => f.status !== 'Bloqueado (menor)').map(f => `<option value="${f.id}">${escapeHtml(f.nome)}</option>`).join('');
  el.innerHTML = `
    <p style="font-size:12.5px; color:var(--ink-faint); margin-bottom:10px;">Lançamento opcional. Sem ponto, os alertas usam a escala planejada.</p>
    <form id="formTrabPonto" class="notes-box" style="border-top:none; padding-top:0;">
      ${campoMenu('Funcionário', `<select name="funcionario_id" required style="${ESTILO_INPUT_MENU}">${opcoesFuncionario}</select>`)}
      ${campoMenu('Data', `<input type="date" name="data" required style="${ESTILO_INPUT_MENU}">`)}
      ${campoMenu('Entrada 1', `<input type="time" name="e1" style="${ESTILO_INPUT_MENU}">`)}
      ${campoMenu('Saída 1', `<input type="time" name="s1" style="${ESTILO_INPUT_MENU}">`)}
      ${campoMenu('Entrada 2', `<input type="time" name="e2" style="${ESTILO_INPUT_MENU}">`)}
      ${campoMenu('Saída 2', `<input type="time" name="s2" style="${ESTILO_INPUT_MENU}">`)}
      <div id="trabPontoMsg" style="font-size:12px; margin-top:10px; display:none;"></div>
      <button type="submit" class="btn gold" style="margin-top:12px;">Salvar ponto do dia</button>
    </form>`;
  document.getElementById('formTrabPonto').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const msg = document.getElementById('trabPontoMsg');
    msg.style.display = 'none';
    try {
      await apiFetch('/api/trabalhista/ponto', {
        method: 'POST', body: JSON.stringify({
          funcionario_id: Number(fd.get('funcionario_id')), data: fd.get('data'),
          e1: fd.get('e1') || null, s1: fd.get('s1') || null, e2: fd.get('e2') || null, s2: fd.get('s2') || null,
        })
      });
      msg.textContent = 'Salvo.'; msg.style.color = 'var(--ink)'; msg.style.display = 'block';
    } catch (err) {
      msg.textContent = 'Erro: ' + err.message; msg.style.color = 'var(--red)'; msg.style.display = 'block';
    }
  });
}

/* ---------------------------------- PARÂMETROS E FERIADOS ---------------------------------- */
async function trabRenderParametros(el) {
  let parametros, feriados;
  try {
    [parametros, feriados] = await Promise.all([
      apiFetch('/api/trabalhista/parametros'),
      apiFetch('/api/trabalhista/feriados'),
    ]);
  } catch (e) { el.innerHTML = `<div class="extract-badge" style="color:var(--red);">Erro: ${escapeHtml(e.message)}</div>`; return; }
  parametros = parametros || {};

  const num = (nome, label) => campoMenu(label, `<input type="number" name="${nome}" value="${parametros[nome] ?? ''}" style="${ESTILO_INPUT_MENU}">`);
  const dt = (nome, label) => campoMenu(label, `<input type="date" name="${nome}" value="${(parametros[nome] || '').toString().slice(0, 10)}" style="${ESTILO_INPUT_MENU}">`);

  const linhasFeriados = (feriados || []).map(f => `<tr><td>${escapeHtml(f.data)}</td><td>${escapeHtml(f.descricao)}</td><td>${escapeHtml(f.abrangencia)}</td><td>${f.confirmado ? 'sim' : 'não'}</td></tr>`).join('');

  el.innerHTML = `
    <div class="section-title">Parâmetros</div>
    <form id="formTrabParametros" class="notes-box" style="border-top:none; padding-top:0;">
      ${num('limite_semanal_min', 'Limite semanal (min) — 2520 = 42h')}
      ${num('limite_diario_min', 'Limite diário (min) — 504 = 8h24')}
      ${num('intervalo_min_min', 'Intervalo mínimo (min)')}
      ${num('intervalo_max_min', 'Intervalo máximo (min)')}
      ${num('interjornada_min_min', 'Interjornada mínima (min) — 660 = 11h')}
      ${num('repousos_semana', 'Repousos por semana')}
      ${num('domingo_livre_a_cada_semanas', 'Domingo livre a cada (semanas)')}
      ${num('max_dias_consecutivos', 'Máximo de dias seguidos')}
      ${dt('dupla_visita_ate', 'Dupla visita até')}
      ${dt('marco_40h', 'Marco dos 40h')}
      <div id="trabParametrosMsg" style="font-size:12px; margin-top:10px; display:none;"></div>
      <button type="submit" class="btn gold" style="margin-top:12px;">Salvar parâmetros</button>
    </form>

    <div class="section-title">Feriados</div>
    <table class="report"><thead><tr><th>Data</th><th>Descrição</th><th>Abrangência</th><th>Confirmado</th></tr></thead>
    <tbody>${linhasFeriados || '<tr><td colspan="4">Nenhum feriado cadastrado.</td></tr>'}</tbody></table>
    <form id="formTrabFeriado" class="notes-box" style="border-top:none;">
      ${campoMenu('Data', `<input type="date" name="data" required style="${ESTILO_INPUT_MENU}">`)}
      ${campoMenu('Descrição', `<input type="text" name="descricao" required style="${ESTILO_INPUT_MENU}">`)}
      ${campoMenu('Abrangência', `<select name="abrangencia" style="${ESTILO_INPUT_MENU}"><option value="nacional">Nacional</option><option value="estadual">Estadual</option><option value="municipal">Municipal</option></select>`)}
      ${campoMenu('Confirmado', `<select name="confirmado" style="${ESTILO_INPUT_MENU}"><option value="false">Não</option><option value="true">Sim</option></select>`)}
      <button type="submit" class="btn ghost" style="margin-top:12px; padding:6px 14px; font-size:12px;">Adicionar feriado</button>
    </form>`;

  document.getElementById('formTrabParametros').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const msg = document.getElementById('trabParametrosMsg');
    msg.style.display = 'none';
    const corpo = {};
    for (const [chave, valor] of fd.entries()) corpo[chave] = valor === '' ? null : valor;
    try {
      await apiFetch('/api/trabalhista/parametros', { method: 'PATCH', body: JSON.stringify(corpo) });
      msg.textContent = 'Salvo.'; msg.style.color = 'var(--ink)'; msg.style.display = 'block';
    } catch (err) {
      msg.textContent = 'Erro: ' + err.message; msg.style.color = 'var(--red)'; msg.style.display = 'block';
    }
  });

  document.getElementById('formTrabFeriado').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await apiFetch('/api/trabalhista/feriados', {
        method: 'POST', body: JSON.stringify({
          data: fd.get('data'), descricao: fd.get('descricao'), abrangencia: fd.get('abrangencia'), confirmado: fd.get('confirmado') === 'true',
        })
      });
      trabRenderParametros(document.getElementById('trabConteudo'));
    } catch (err) { alert('Erro: ' + err.message); }
  });
}

/* ---------------------------------- DOCUMENTOS PARA ASSINATURA ---------------------------------- */
let _trabDocSubAba = 'pendencias';

function trabRenderDocumentos(el) {
  const ehEscritorio = (typeof USUARIO !== 'undefined' && USUARIO && USUARIO.papel === 'escritorio');
  const subAbas = ['pendencias', 'gerar'].concat(ehEscritorio ? ['modelos'] : []);
  const rotulos = { pendencias: 'Pendências', gerar: 'Gerar documento', modelos: 'Modelos' };
  const botoes = subAbas.map(a => `<button type="button" class="btn ${a === _trabDocSubAba ? 'gold' : 'ghost'}" style="padding:5px 12px; font-size:12px; margin:0 6px 6px 0;" onclick="trabDocMudarSubAba('${a}')">${rotulos[a]}</button>`).join('');
  el.innerHTML = `<div style="margin-bottom:10px;">${botoes}</div><div id="trabDocConteudo"><p>Carregando…</p></div>`;
  trabDocRenderSubAba();
}

function trabDocMudarSubAba(aba) {
  _trabDocSubAba = aba;
  trabDocRenderSubAba();
}

function trabDocRenderSubAba() {
  const el = document.getElementById('trabDocConteudo');
  if (!el) return;
  if (_trabDocSubAba === 'pendencias') return trabDocRenderPendencias(el);
  if (_trabDocSubAba === 'gerar') return trabDocRenderGerar(el);
  if (_trabDocSubAba === 'modelos') return trabDocRenderModelos(el);
}

const TRAB_DOC_ROTULO_STATUS = { pendente: 'Pendente', impresso: 'Impresso', assinado: 'Assinado', vencido: 'Vencido (+7 dias)' };
const TRAB_DOC_COR_STATUS = { pendente: 'var(--ink-faint)', impresso: '#8a6400', assinado: 'var(--teal,#0d9488)', vencido: 'var(--red)' };

async function trabDocRenderPendencias(el) {
  el.innerHTML = '<p>Carregando pendências…</p>';
  let dados;
  try { dados = await apiFetch('/api/trabalhista/documentos/pendencias'); }
  catch (e) { el.innerHTML = `<div class="extract-badge" style="color:var(--red);">Erro: ${escapeHtml(e.message)}</div>`; return; }

  const linhas = dados.funcionarios.map(f => {
    if (f.bloqueado_menor) {
      return `<tr><td>${escapeHtml(f.funcionario)}</td><td colspan="2"><em>Tratar diretamente com o escritório (funcionário menor bloqueado).</em></td></tr>`;
    }
    const pills = f.pendencias.map(p => `<span class="tag-status" style="background:transparent; border:1px solid ${TRAB_DOC_COR_STATUS[p.status]}; color:${TRAB_DOC_COR_STATUS[p.status]}; margin:2px;">${p.codigo} — ${TRAB_DOC_ROTULO_STATUS[p.status]}</span>`).join(' ');
    const temVencido = f.pendencias.some(p => p.status === 'vencido');
    return `<tr>
      <td>${escapeHtml(f.funcionario)}${temVencido ? '<div style="font-size:11px; color:var(--red); margin-top:2px;">⚠ documento(s) impresso(s) há mais de 7 dias sem via assinada</div>' : ''}</td>
      <td>${pills}</td>
      <td><button type="button" class="btn gold" style="padding:5px 12px; font-size:12px;" onclick="trabDocGerarPacote(${f.funcionario_id})">Imprimir pendentes</button></td>
    </tr>`;
  }).join('');

  el.innerHTML = `
    <p style="font-size:12.5px; color:var(--ink-faint); margin-bottom:10px;">Competência: ${escapeHtml(dados.competencia.slice(0, 7))}</p>
    <div style="overflow-x:auto;"><table class="report"><thead><tr><th>Funcionário</th><th>Documentos</th><th></th></tr></thead>
    <tbody>${linhas || '<tr><td colspan="3">Nenhum funcionário.</td></tr>'}</tbody></table></div>`;
}

async function trabDocGerarPacote(funcionarioId) {
  try {
    const resp = await apiFetch('/api/trabalhista/documentos/gerar-pacote', { method: 'POST', body: JSON.stringify({ funcionario_id: funcionarioId }) });
    if (resp.com_pendencia && resp.com_pendencia.length) {
      alert('Alguns documentos não puderam ser gerados — faltam dados no cadastro:\n' + resp.com_pendencia.map(p => `${p.codigo}: ${(p.faltando || [p.erro]).join(', ')}`).join('\n'));
    }
    if (resp.gerados && resp.gerados.length) {
      for (const g of resp.gerados) window.open(`${API_BASE}/api/trabalhista/documentos/emitidos/${g.id}/imprimir`, '_blank');
    }
    trabDocRenderPendencias(document.getElementById('trabDocConteudo'));
  } catch (e) { alert('Erro: ' + e.message); }
}

async function trabDocRenderGerar(el) {
  let modelos;
  try { modelos = await apiFetch('/api/trabalhista/documentos/modelos'); }
  catch (e) { el.innerHTML = `<div class="extract-badge" style="color:var(--red);">Erro: ${escapeHtml(e.message)}</div>`; return; }

  const opcoesFuncionario = _trabFuncionarios.filter(f => f.status !== 'Bloqueado (menor)').map(f => `<option value="${f.id}">${escapeHtml(f.nome)}</option>`).join('');
  const opcoesModelo = modelos.map(m => `<option value="${escapeHtml(m.codigo)}">${escapeHtml(m.codigo)} — ${escapeHtml(m.titulo)}${m.situacao !== 'aprovado' ? ' (rascunho)' : ''}</option>`).join('');

  el.innerHTML = `
    <form id="formTrabDocGerar" class="notes-box" style="border-top:none; padding-top:0;">
      ${campoMenu('Funcionário', `<select name="funcionario_id" required style="${ESTILO_INPUT_MENU}">${opcoesFuncionario}</select>`)}
      ${campoMenu('Modelo', `<select name="modelo_codigo" required style="${ESTILO_INPUT_MENU}">${opcoesModelo}</select>`)}
      ${campoMenu('Competência (se mensal)', `<input type="month" name="competencia" style="${ESTILO_INPUT_MENU}">`)}
      <div style="margin-top:12px; display:flex; gap:10px;">
        <button type="button" class="btn ghost" onclick="trabDocPreVisualizar()">Pré-visualizar</button>
        <button type="submit" class="btn gold">Gerar e imprimir</button>
      </div>
    </form>
    <div id="trabDocPreview" style="margin-top:16px;"></div>`;

  document.getElementById('formTrabDocGerar').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const corpo = { funcionario_id: Number(fd.get('funcionario_id')), modelo_codigo: fd.get('modelo_codigo'), competencia: fd.get('competencia') ? fd.get('competencia') + '-01' : null };
    try {
      const resp = await apiFetch('/api/trabalhista/documentos/gerar', { method: 'POST', body: JSON.stringify(corpo) });
      window.open(`${API_BASE}/api/trabalhista/documentos/emitidos/${resp.id}/imprimir`, '_blank');
    } catch (err) {
      alert(err.message + (err.faltando ? '\nFaltam: ' + err.faltando.join(', ') : ''));
    }
  });
}

async function trabDocPreVisualizar() {
  const form = document.getElementById('formTrabDocGerar');
  const fd = new FormData(form);
  const corpo = { funcionario_id: Number(fd.get('funcionario_id')), modelo_codigo: fd.get('modelo_codigo'), competencia: fd.get('competencia') ? fd.get('competencia') + '-01' : null };
  const container = document.getElementById('trabDocPreview');
  container.innerHTML = '<p>Carregando pré-visualização…</p>';
  try {
    const resp = await apiFetch('/api/trabalhista/documentos/gerar/preview', { method: 'POST', body: JSON.stringify(corpo) });
    const faixa = resp.faltando.length
      ? `<div class="extract-badge" style="color:var(--red); margin-bottom:10px;">Faltam dados: ${resp.faltando.join(', ')} — o botão Imprimir ficará bloqueado até completar o cadastro.</div>`
      : '';
    container.innerHTML = `${faixa}<div style="border:1px solid var(--border); border-radius:10px; padding:16px; background:#fff;">${resp.html}</div>`;
  } catch (e) {
    container.innerHTML = `<div class="extract-badge" style="color:var(--red);">Erro: ${escapeHtml(e.message)}</div>`;
  }
}

async function trabDocRenderModelos(el) {
  let modelos;
  try { modelos = await apiFetch('/api/trabalhista/documentos/modelos'); }
  catch (e) { el.innerHTML = `<div class="extract-badge" style="color:var(--red);">Erro: ${escapeHtml(e.message)}</div>`; return; }
  const linhas = modelos.map(m => `
    <tr><td>${escapeHtml(m.codigo)}</td><td>${escapeHtml(m.titulo)}</td>
    <td><span class="tag-status ${m.situacao === 'aprovado' ? 'tag-aberto' : 'tag-pago'}">${escapeHtml(m.situacao)}</span></td>
    <td>v${m.versao}</td>
    <td><button type="button" class="btn ghost" style="padding:5px 12px; font-size:12px;" onclick="trabDocEditarModelo(${m.id})">Editar</button></td></tr>`).join('');
  el.innerHTML = `<p style="font-size:12.5px; color:var(--ink-faint); margin-bottom:10px;">Modelos em rascunho não podem ser impressos pela cliente. Aprove depois de revisar o texto.</p>
    <table class="report"><thead><tr><th>Código</th><th>Título</th><th>Situação</th><th>Versão</th><th></th></tr></thead>
    <tbody>${linhas}</tbody></table>`;
  window._trabDocModelos = modelos;
}

function trabDocEditarModelo(id) {
  const m = (window._trabDocModelos || []).find(x => x.id === id);
  if (!m) return;
  document.getElementById('trabDocConteudo').innerHTML = `
    <div class="panel-head" style="padding-top:0;"><div><h2 style="font-size:18px;">${escapeHtml(m.codigo)} — ${escapeHtml(m.titulo)}</h2><p>Versão atual: v${m.versao} · Situação: ${escapeHtml(m.situacao)}</p></div></div>
    <form id="formTrabDocModelo" class="notes-box" style="border-top:none; padding-top:0;">
      ${campoMenu('Título', `<input type="text" name="titulo" value="${escapeHtml(m.titulo)}" style="${ESTILO_INPUT_MENU}">`)}
      ${campoMenu('Corpo (HTML, com campos {{...}})', `<textarea name="corpo_html" style="${ESTILO_INPUT_MENU} min-height:260px; font-family:monospace; font-size:12px;">${escapeHtml(m.corpo_html)}</textarea>`)}
      ${campoMenu('Situação', `<select name="situacao" style="${ESTILO_INPUT_MENU}"><option value="rascunho" ${m.situacao === 'rascunho' ? 'selected' : ''}>Rascunho</option><option value="aprovado" ${m.situacao === 'aprovado' ? 'selected' : ''}>Aprovado</option><option value="inativo" ${m.situacao === 'inativo' ? 'selected' : ''}>Inativo</option></select>`)}
      <div id="trabDocModeloMsg" style="font-size:12px; margin-top:10px; display:none;"></div>
      <div style="margin-top:12px; display:flex; gap:10px;">
        <button type="submit" class="btn gold">Salvar</button>
        <button type="button" class="btn ghost" onclick="trabDocRenderModelos(document.getElementById('trabDocConteudo'))">Cancelar</button>
      </div>
    </form>`;
  document.getElementById('formTrabDocModelo').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const msg = document.getElementById('trabDocModeloMsg');
    try {
      await apiFetch(`/api/trabalhista/documentos/modelos/${m.id}`, { method: 'PATCH', body: JSON.stringify({ titulo: fd.get('titulo'), corpo_html: fd.get('corpo_html'), situacao: fd.get('situacao') }) });
      trabDocRenderModelos(document.getElementById('trabDocConteudo'));
    } catch (err) {
      msg.textContent = 'Erro: ' + err.message; msg.style.color = 'var(--red)'; msg.style.display = 'block';
    }
  });
}

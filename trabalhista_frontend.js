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
  try {
    if (_trabAbaAtual === 'painel') return await trabRenderPainel(el);
    if (_trabAbaAtual === 'cadastro') return await trabRenderCadastro(el);
    if (_trabAbaAtual === 'escala') return await trabRenderEscala(el);
    if (_trabAbaAtual === 'calendario') return await trabRenderCalendario(el);
    if (_trabAbaAtual === 'documentos') return await trabRenderDocumentos(el);
    if (_trabAbaAtual === 'ponto') return await trabRenderPonto(el);
    if (_trabAbaAtual === 'parametros') return await trabRenderParametros(el);
  } catch (e) {
    el.innerHTML = `<p style="color:#c0392b">Erro ao carregar: ${escapeHtml(e.message || String(e))}</p>`;
  }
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
/* v5.7 (26/12/2026): a grade agora VEM PREENCHIDA com a escala salva (antes abria toda em "Folga" e o botão Salvar
   apagava a escala do modelo), valida em tempo real contra a EC 141/2026 e sugere uma escala que respeita as regras.
   Regras conferidas só em fontes secundárias (Senado Notícias, CNDL, Abagge, iopoint) — texto oficial da EC não lido;
   convenção coletiva do sindicato NÃO verificada. Os limites vêm de /api/trabalhista/parametros. */
let _trabModeloSelecionadoId = null;
let _trabParametros = null;
let _trabGrade = { modeloId: null, celulas: {}, ocultas: {}, funcs: [], carregada: false, aviso: '', sujo: false };
const TRAB_DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const TRAB_PARAM_PADRAO = { limite_semanal_min: 2520, limite_diario_min: 504, interjornada_min_min: 660, repousos_semana: 2, domingo_livre_a_cada_semanas: 3, max_dias_consecutivos: 6 };
const TRAB_LIMITE_DIARIO_LEGAL_MIN = 480; // 8h (EC 141/2026); 8h24 só por convenção/acordo coletivo

function trabIso(v) { return v ? String(v).slice(0, 10) : null; }
function trabIsoMs(iso) { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d, 12); }
function trabIsoAdd(iso, n) { return new Date(trabIsoMs(iso) + n * 86400000).toISOString().slice(0, 10); }
function trabIsoDiff(a, b) { return Math.round((trabIsoMs(a) - trabIsoMs(b)) / 86400000); }
function trabIsoDow(iso) { const d = new Date(trabIsoMs(iso)).getUTCDay(); return d === 0 ? 7 : d; }
function trabHm(s) { if (!s) return null; const [h, m] = String(s).split(':').map(Number); return h * 60 + m; }
function trabFmtH(min) { return Math.floor(min / 60) + 'h' + String(min % 60).padStart(2, '0'); }
function trabTurnoPorId(id) { return _trabTurnos.find(t => t.id === id) || null; }
function trabTurnoMin(t) {
  if (!t) return 0;
  if (t.minutos != null && !isNaN(Number(t.minutos))) return Number(t.minutos);
  return (trabHm(t.saida1) - trabHm(t.entrada1)) + (t.entrada2 ? trabHm(t.saida2) - trabHm(t.entrada2) : 0);
}
function trabTurnoIni(t) { return trabHm(t.entrada1); }
function trabTurnoFim(t) { return trabHm(t.saida2 || t.saida1); }
function trabEhEscritorio() { return typeof USUARIO !== 'undefined' && USUARIO && USUARIO.papel === 'escritorio'; }

function trabRenderEscala(el) {
  if (!_trabModeloSelecionadoId && _trabModelos.length) _trabModeloSelecionadoId = _trabModelos[0].id;
  const opcoesModelo = _trabModelos.map(m => `<option value="${m.id}" ${m.id === _trabModeloSelecionadoId ? 'selected' : ''}>${escapeHtml(m.codigo)} — ${escapeHtml(m.nome)}</option>`).join('');
  el.innerHTML = `
    <div style="display:flex; gap:12px; align-items:center; margin-bottom:12px; flex-wrap:wrap;">
      <select id="trabSelectModelo" style="${ESTILO_INPUT_MENU} max-width:360px;" onchange="trabModeloMudou(this.value)">${opcoesModelo || '<option>Nenhum modelo cadastrado</option>'}</select>
      ${trabEhEscritorio() ? '<button type="button" class="btn ghost" style="padding:6px 14px; font-size:12px;" onclick="trabAbrirSugestao()">Sugerir escala (EC 141/2026)</button>' : ''}
      <button type="button" class="btn ghost" style="padding:6px 14px; font-size:12px;" onclick="trabCarregarGrade()">Recarregar a escala salva</button>
      <button type="button" class="btn ghost" style="padding:6px 14px; font-size:12px;" onclick="trabImprimirEscala()">Imprimir (mês atual)</button>
    </div>
    <div id="trabEscSugestao"></div>
    <div id="trabEscAlertas"></div>
    <div id="trabGradeEscala"><p>Carregando grade…</p></div>`;
  trabCarregarGrade();
}

function trabModeloMudou(id) {
  _trabModeloSelecionadoId = Number(id);
  trabCarregarGrade();
}

// Lê a escala salva do modelo a partir do calendário (a rota de itens não tem GET). Só aceita dias vindos da escala
// (fonte 'escala'); dias trocados por exceção/ponto são lidos em outra repetição do ciclo.
// Leitura direta dos itens salvos (GET /escalas/:id/itens, backend de 27/12/2026). Só há linhas para os
// dias com turno; o que não está na lista é folga. Devolve null se a rota não existir (backend antigo).
async function trabLerItensDiretos(modelo) {
  let r;
  try { r = await apiFetch(`/api/trabalhista/escalas/${modelo.id}/itens`); } catch (e) { return null; }
  if (!r || !Array.isArray(r.itens)) return null;
  const C = Number(modelo.ciclo_semanas);
  const celulas = {}, noModelo = new Set();
  for (const it of r.itens) noModelo.add(Number(it.funcionario_id));
  noModelo.forEach(fid => { for (let s = 1; s <= C; s++) for (let dia = 1; dia <= 7; dia++) celulas[`${s}|${dia}|${fid}`] = null; });
  for (const it of r.itens) celulas[`${it.semana_ciclo}|${it.dia_semana}|${it.funcionario_id}`] = it.turno_id || null;
  return { celulas, noModelo, faltantes: 0 };
}

async function trabLerItensDoModelo(modelo) {
  const direto = await trabLerItensDiretos(modelo);
  if (direto) return direto;
  // Plano B (backend sem a rota): reconstrói a grade a partir do calendário.
  const ini = trabIso(modelo.vigencia_inicio), ancora = trabIso(modelo.data_ancora), C = Number(modelo.ciclo_semanas);
  const limite = trabIsoAdd(ini, C * 7 * 6 - 1);
  const fim = trabIso(modelo.vigencia_fim);
  const ate = fim && fim < limite ? fim : limite;
  const r = await apiFetch(`/api/trabalhista/escala-calendario?de=${ini}&ate=${ate}`);
  const porCodigo = {}; _trabTurnos.forEach(t => { porCodigo[t.codigo] = t.id; });
  const celulas = {}, noModelo = new Set();
  for (const d of (r.dias || [])) {
    if (d.fonte !== 'escala') continue;
    noModelo.add(d.funcionario_id);
    const semana = ((Math.floor(trabIsoDiff(d.data, ancora) / 7) % C) + C) % C + 1;
    const chave = `${semana}|${trabIsoDow(d.data)}|${d.funcionario_id}`;
    if (chave in celulas) continue;
    celulas[chave] = d.turno_codigo ? (porCodigo[d.turno_codigo] || null) : null;
  }
  let faltantes = 0;
  noModelo.forEach(fid => { for (let s = 1; s <= C; s++) for (let dia = 1; dia <= 7; dia++) if (!(`${s}|${dia}|${fid}` in celulas)) faltantes++; });
  return { celulas, noModelo, faltantes };
}

async function trabCarregarGrade() {
  const container = document.getElementById('trabGradeEscala');
  const modelo = _trabModelos.find(m => m.id === _trabModeloSelecionadoId);
  if (!container) return;
  if (!modelo) { container.innerHTML = '<p>Cadastre um modelo de escala em "Parâmetros" / via API para começar.</p>'; return; }
  container.innerHTML = '<p>Carregando a escala salva…</p>';
  let lido, params;
  try {
    [lido, params] = await Promise.all([trabLerItensDoModelo(modelo), apiFetch('/api/trabalhista/parametros').catch(() => null)]);
  } catch (e) { container.innerHTML = `<div class="extract-badge" style="color:var(--red);">Erro ao ler a escala: ${escapeHtml(e.message)}</div>`; return; }
  _trabParametros = Object.assign({}, TRAB_PARAM_PADRAO, params || {});
  const elegiveis = _trabFuncionarios.filter(f => f.status !== 'Bloqueado (menor)' && f.status !== 'Desligado');
  const funcs = elegiveis.filter(f => lido.noModelo.has(f.id) || f.status === 'Ativo');
  const visiveis = new Set(funcs.map(f => f.id));
  const ocultas = {};
  Object.keys(lido.celulas).forEach(k => { if (!visiveis.has(Number(k.split('|')[2]))) ocultas[k] = lido.celulas[k]; });
  _trabGrade = {
    modeloId: modelo.id, celulas: Object.assign({}, lido.celulas), ocultas, funcs, sujo: false,
    carregada: lido.faltantes === 0,
    aviso: lido.faltantes === 0 ? '' : `Não consegui ler ${lido.faltantes} célula(s) da escala salva (há trocas de folga/ponto no período). Para não sobrescrever a escala, o botão Salvar está bloqueado neste modelo.`,
  };
  trabDesenharGrade();
}

function trabDesenharGrade() {
  const container = document.getElementById('trabGradeEscala');
  const modelo = _trabModelos.find(m => m.id === _trabGrade.modeloId);
  if (!container || !modelo) return;
  const semanas = Array.from({ length: modelo.ciclo_semanas }, (_, i) => i + 1);
  const editavel = trabEhEscritorio();
  const opcoes = sel => ['<option value="">Folga</option>'].concat(_trabTurnos.map(t => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${escapeHtml(t.codigo)}</option>`)).join('');
  let html = `<div style="overflow-x:auto;"><table class="report"><thead><tr><th>Semana</th><th>Pessoa</th>${TRAB_DIAS.map(d => `<th>${d}</th>`).join('')}<th>Horas/sem.</th></tr></thead><tbody>`;
  for (const semana of semanas) {
    for (const func of _trabGrade.funcs) {
      let totalSem = 0;
      let linha = '';
      for (let dia = 1; dia <= 7; dia++) {
        const chave = `${semana}|${dia}|${func.id}`;
        const sel = _trabGrade.celulas[chave] || null;
        totalSem += trabTurnoMin(trabTurnoPorId(sel));
        linha += `<td><select data-chave="${chave}" ${editavel ? '' : 'disabled'} style="font-size:11px; padding:3px; border-radius:4px;" onchange="trabCelulaEscalaMudou('${chave}', this.value)">${opcoes(sel)}</select></td>`;
      }
      html += `<tr data-linha="${semana}|${func.id}"><td>${semana}</td><td>${escapeHtml(func.nome)}</td>${linha}<td data-horas="${semana}|${func.id}" style="white-space:nowrap;">${trabFmtH(totalSem)}</td></tr>`;
    }
  }
  html += '</tbody></table></div>';
  if (editavel) {
    html += `<div style="margin-top:14px;"><button type="button" class="btn gold" ${_trabGrade.carregada ? '' : 'disabled'} onclick="trabSalvarGradeEscala()">Salvar grade</button>
             <span style="font-size:12px; color:var(--ink-faint); margin-left:10px;">Alterações só valem depois de salvar.</span></div>`;
  }
  html += `<div id="trabGradeMsg" style="font-size:12px; margin-top:10px;${_trabGrade.aviso ? ' color:var(--red);' : ''}">${escapeHtml(_trabGrade.aviso)}</div>`;
  container.innerHTML = html;
  trabAtualizarAlertas();
}

function trabCelulaEscalaMudou(chave, turnoId) {
  _trabGrade.celulas[chave] = turnoId ? Number(turnoId) : null;
  _trabGrade.sujo = true;
  const [semana, , fid] = chave.split('|');
  let total = 0;
  for (let d = 1; d <= 7; d++) total += trabTurnoMin(trabTurnoPorId(_trabGrade.celulas[`${semana}|${d}|${fid}`] || null));
  const td = document.querySelector(`[data-horas="${semana}|${fid}"]`);
  if (td) td.textContent = trabFmtH(total);
  trabAtualizarAlertas();
}

/* ---- validação contra a EC 141/2026 (e parâmetros do módulo) ---- */
function trabValidarGrade(p, modelo, funcs, celulas) {
  const C = Number(modelo.ciclo_semanas), N = C * 7, alertas = [];
  const T = id => trabTurnoPorId(id);
  const nomeSem = s => (C > 1 ? `semana ${s}` : 'semana');
  const add = (nivel, func, texto, chaves) => alertas.push({ nivel, func: func ? func.nome : null, texto, chaves: chaves || [] });
  const usados = new Set();
  for (const f of funcs) {
    const arr = [], chv = [];
    for (let s = 1; s <= C; s++) for (let d = 1; d <= 7; d++) { const k = `${s}|${d}|${f.id}`; chv.push(k); arr.push(celulas[k] || null); if (celulas[k]) usados.add(celulas[k]); }
    if (!arr.some(Boolean)) continue; // pessoa sem nenhum turno neste modelo
    for (let s = 1; s <= C; s++) {
      const sem = arr.slice((s - 1) * 7, s * 7);
      const total = sem.reduce((a, id) => a + trabTurnoMin(T(id)), 0);
      const folgas = sem.filter(x => !x).length;
      const chs = chv.slice((s - 1) * 7, s * 7);
      if (total > p.limite_semanal_min) add('critico', f, `${nomeSem(s)}: ${trabFmtH(total)} de trabalho, acima do limite de ${trabFmtH(p.limite_semanal_min)} semanais (EC 141/2026).`, chs);
      if (folgas < p.repousos_semana) add('critico', f, `${nomeSem(s)}: apenas ${folgas} folga(s); a EC 141/2026 prevê ${p.repousos_semana} repousos por semana (média de 2 no mês só por convenção/acordo coletivo).`, chs);
    }
    // dias seguidos (a escala se repete, então o fim do ciclo emenda no começo)
    if (arr.every(Boolean)) add('critico', f, 'trabalha todos os dias do ciclo, sem nenhuma folga.', chv);
    else {
      const ini = arr.findIndex(x => !x); let run = 0, max = 0, runIni = 0;
      for (let i = 1; i <= N; i++) { const idx = (ini + i) % N; if (arr[idx]) { if (run === 0) runIni = idx; run++; if (run > max) { max = run; } } else run = 0; }
      if (max > p.max_dias_consecutivos) add('critico', f, `${max} dias seguidos de trabalho (máximo de ${p.max_dias_consecutivos} sem folga).`, chv.filter((_, i) => arr[i]));
    }
    // intervalo entre jornadas
    for (let i = 0; i < N; i++) {
      const a = T(arr[i]), b = T(arr[(i + 1) % N]);
      if (!a || !b) continue;
      const gap = 1440 - trabTurnoFim(a) + trabTurnoIni(b);
      if (gap < p.interjornada_min_min) add('critico', f, `só ${trabFmtH(gap)} entre o fim de um dia (${a.codigo}) e o início do seguinte (${b.codigo}); mínimo de ${trabFmtH(p.interjornada_min_min)}.`, [chv[i], chv[(i + 1) % N]]);
    }
    // domingo de folga (comércio)
    const k = Number(p.domingo_livre_a_cada_semanas);
    if (k > 0) {
      let ruim = false;
      for (let s = 0; s < C && !ruim; s++) { let todos = true; for (let j = 0; j < k; j++) if (!arr[((s + j) % C) * 7 + 6]) todos = false; if (todos) ruim = true; }
      if (ruim) add('critico', f, `trabalha todos os domingos de ${k} semanas seguidas; no comércio é preciso 1 domingo de folga a cada ${k} semanas (Lei 10.101/2000, art. 6º, parágrafo único — conferir a convenção coletiva).`, chv.filter((_, i) => i % 7 === 6));
    }
  }
  // cobertura: dia sem ninguém
  for (let s = 1; s <= C; s++) for (let d = 1; d <= 7; d++) {
    if (!funcs.some(f => celulas[`${s}|${d}|${f.id}`])) add('atencao', null, `${TRAB_DIAS[d - 1]} (${nomeSem(s)}): ninguém escalado.`, []);
  }
  // turnos acima de 8h/dia
  const longos = [];
  usados.forEach(id => {
    const t = T(id), m = trabTurnoMin(t);
    if (m > p.limite_diario_min) add('critico', null, `Turno ${t.codigo} tem ${trabFmtH(m)}, acima do limite diário cadastrado (${trabFmtH(p.limite_diario_min)}).`, []);
    else if (m > TRAB_LIMITE_DIARIO_LEGAL_MIN) longos.push(`${t.codigo} (${trabFmtH(m)})`);
  });
  if (longos.length) add('atencao', null, `Turno(s) ${longos.join(', ')} passam de 8h por dia: só é regular se a convenção ou o acordo coletivo da categoria permitir (compensação para chegar a 42h em 5 dias). Confirmar com o sindicato.`, []);
  return alertas;
}

function trabAtualizarAlertas() {
  const box = document.getElementById('trabEscAlertas');
  const modelo = _trabModelos.find(m => m.id === _trabGrade.modeloId);
  if (!box || !modelo || !_trabParametros) return;
  const alertas = trabValidarGrade(_trabParametros, modelo, _trabGrade.funcs, _trabGrade.celulas);
  _trabGrade.alertas = alertas;
  document.querySelectorAll('#trabGradeEscala select').forEach(s => { s.style.outline = ''; });
  alertas.forEach(a => a.chaves.forEach(k => { const s = document.querySelector(`#trabGradeEscala select[data-chave="${k}"]`); if (s) s.style.outline = a.nivel === 'critico' ? '2px solid #B03A2E' : '2px solid #C98A00'; }));
  const crit = alertas.filter(a => a.nivel === 'critico'), at = alertas.filter(a => a.nivel !== 'critico');
  const li = a => `<li style="margin:3px 0; color:${a.nivel === 'critico' ? '#B03A2E' : '#8a6200'};">${a.func ? '<b>' + escapeHtml(a.func) + '</b>: ' : ''}${escapeHtml(a.texto)}</li>`;
  box.innerHTML = alertas.length
    ? `<div style="border:1px solid ${crit.length ? '#B03A2E' : '#C98A00'}; border-radius:8px; padding:10px 14px; margin-bottom:12px; font-size:12.5px;">
         <b>${crit.length ? crit.length + ' ponto(s) fora do que a legislação prevê' : 'Sem infrações críticas'}${at.length ? ' · ' + at.length + ' ponto(s) de atenção' : ''}</b>
         <ul style="margin:6px 0 0 18px; padding:0;">${crit.map(li).join('')}${at.map(li).join('')}</ul>
         <div style="margin-top:6px; color:var(--ink-faint);">Base: EC 141/2026 (42h semanais, 2 repousos, intervalo entre jornadas, domingo no comércio). Fontes secundárias; confirmar o texto oficial e a convenção coletiva.</div>
       </div>`
    : '<div style="border:1px solid #2E7D4F; border-radius:8px; padding:8px 14px; margin-bottom:12px; font-size:12.5px; color:#2E7D4F;">Nenhum ponto fora das regras (42h, 2 repousos, 11h entre jornadas, ≤ 6 dias seguidos, domingo de folga).</div>';
}

/* ---- sugestão de escala ---- */
function trabCoberturaPadrao(n) {
  const dom = Math.min(2, n), sab = n, resto = 5 * n - dom - sab;
  const base = Math.floor(resto / 5), extra = resto - base * 5;
  const cob = [base, base, base, base, base, sab, dom];
  // sobras vão de terça a sexta, depois segunda
  const ordem = [1, 2, 3, 4, 0]; for (let i = 0; i < extra; i++) cob[ordem[i % 5]]++;
  return cob;
}

function trabAbrirSugestao() {
  const box = document.getElementById('trabEscSugestao');
  const modelo = _trabModelos.find(m => m.id === _trabGrade.modeloId);
  if (!box || !modelo) return;
  const n = _trabGrade.funcs.filter(f => Array.from({ length: modelo.ciclo_semanas * 7 }).some((_, i) => _trabGrade.celulas[`${Math.floor(i / 7) + 1}|${(i % 7) + 1}|${f.id}`])).length || _trabGrade.funcs.length;
  const cob = trabCoberturaPadrao(n);
  box.innerHTML = `
    <div style="border:1px solid #EFE9E9; border-radius:10px; padding:12px 14px; margin-bottom:12px; font-size:12.5px; background:rgba(0,0,0,.02);">
      <b>Sugerir escala — ${n} pessoa(s), ciclo de ${modelo.ciclo_semanas} semana(s)</b>
      <p style="margin:6px 0;">Informe quantas pessoas precisam trabalhar em cada dia. Cada pessoa trabalha 5 dias e folga 2 por semana (42h), com 1 domingo de folga a cada 3 semanas, no máximo 6 dias seguidos e 11h entre jornadas. A sugestão só preenche a grade; nada é gravado até você clicar em Salvar.</p>
      <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:flex-end;">
        ${TRAB_DIAS.map((d, i) => `<label style="font-size:11px;">${d}<br><input type="number" min="0" max="${n}" id="trabCob${i}" value="${cob[i]}" style="width:56px; ${ESTILO_INPUT_MENU}" oninput="trabAtualizaSomaCob(${n})"></label>`).join('')}
        <span id="trabCobSoma" style="font-size:12px;"></span>
        <button type="button" class="btn gold" style="padding:6px 14px; font-size:12px;" onclick="trabExecutarSugestao()">Gerar sugestão</button>
        <button type="button" class="btn ghost" style="padding:6px 14px; font-size:12px;" onclick="document.getElementById('trabEscSugestao').innerHTML=''">Fechar</button>
      </div>
      <div id="trabSugMsg" style="margin-top:8px;"></div>
    </div>`;
  trabAtualizaSomaCob(n);
}

function trabAtualizaSomaCob(n) {
  const soma = TRAB_DIAS.reduce((a, _, i) => a + (Number(document.getElementById('trabCob' + i).value) || 0), 0);
  const el = document.getElementById('trabCobSoma');
  el.textContent = `Soma: ${soma} (precisa ser ${5 * n})`;
  el.style.color = soma === 5 * n ? '#2E7D4F' : '#B03A2E';
}

// Busca em profundidade: escolhe 2 dias de folga por pessoa e semana atendendo à cobertura; guarda as melhores soluções válidas.
function trabGerarSugestao(funcs, C, cob, p) {
  const n = funcs.length;
  if (cob.reduce((a, b) => a + b, 0) !== 5 * n) return { erro: `A soma da cobertura precisa ser ${5 * n} (${n} pessoa(s) × 5 dias de trabalho).` };
  if (cob.some(c => c < 0 || c > n)) return { erro: 'A cobertura de um dia não pode passar do número de pessoas.' };
  const need = cob.map(c => n - c);
  const opcoesBase = []; for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) opcoesBase.push([a, b]);
  let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const embaralha = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ordens = Array.from({ length: C * n }, () => embaralha(opcoesBase));
  const offs = Array.from({ length: C }, () => Array(n).fill(null));
  const cnt = Array.from({ length: C }, () => Array(7).fill(0));
  const solucoes = []; let nos = 0; const LIM_NOS = 3000000, LIM_SOL = 250;
  const pessoaOk = i => {
    const arr = []; for (let w = 0; w < C; w++) for (let d = 0; d < 7; d++) arr.push(!offs[w][i].includes(d));
    const N = arr.length; if (arr.every(Boolean)) return false;
    const ini = arr.findIndex(x => !x); let run = 0;
    for (let k = 1; k <= N; k++) { if (arr[(ini + k) % N]) { run++; if (run > p.max_dias_consecutivos) return false; } else run = 0; }
    const kd = Number(p.domingo_livre_a_cada_semanas);
    if (kd > 0) for (let s = 0; s < C; s++) { let todos = true; for (let j = 0; j < kd; j++) if (!arr[((s + j) % C) * 7 + 6]) todos = false; if (todos) return false; }
    return true;
  };
  const dfs = k => {
    if (nos++ > LIM_NOS || solucoes.length >= LIM_SOL) return;
    if (k === C * n) { solucoes.push(offs.map(w => w.map(x => x.slice()))); return; }
    const w = Math.floor(k / n), i = k % n;
    for (const [a, b] of ordens[k]) {
      if (cnt[w][a] >= need[a] || cnt[w][b] >= need[b]) continue;
      offs[w][i] = [a, b]; cnt[w][a]++; cnt[w][b]++;
      if (w < C - 1 || pessoaOk(i)) dfs(k + 1);
      cnt[w][a]--; cnt[w][b]--; offs[w][i] = null;
      if (nos > LIM_NOS || solucoes.length >= LIM_SOL) return;
    }
  };
  // a restrição entre semanas só pode ser checada quando a pessoa tem todas as semanas definidas; as semanas anteriores já estão em offs
  dfs(0);
  if (!solucoes.length) return { erro: 'Não achei uma escala que cumpra todas as regras com essa cobertura. Aumente o número de pessoas ou ajuste a cobertura por dia.' };
  const pontua = sol => {
    const dom = Array(n).fill(0); let naoAdj = 0;
    for (let w = 0; w < C; w++) for (let i = 0; i < n; i++) { const [a, b] = sol[w][i]; if (!sol[w][i].includes(6)) dom[i]++; if (!(b - a === 1 || (a === 0 && b === 6))) naoAdj++; }
    return (Math.max(...dom) - Math.min(...dom)) * 10 + naoAdj;
  };
  let melhor = solucoes[0], ms = pontua(melhor);
  for (const s of solucoes) { const sc = pontua(s); if (sc < ms) { ms = sc; melhor = s; } }
  // turnos
  const A = _trabTurnos.find(t => t.codigo === 'A') || _trabTurnos.find(t => /abertura/i.test(t.nome));
  const F = _trabTurnos.find(t => t.codigo === 'F') || _trabTurnos.find(t => /fechamento/i.test(t.nome));
  if (!A || !F) return { erro: 'Não achei os turnos de abertura e de fechamento. Cadastre-os em Parâmetros.' };
  const D = _trabTurnos.filter(t => /domingo|feriado/i.test(t.nome) || /^D\d/.test(t.codigo)).sort((x, y) => x.codigo.localeCompare(y.codigo));
  const celulas = {}; const contA = Array(n).fill(0);
  for (let w = 0; w < C; w++) for (let d = 0; d < 7; d++) {
    const trab = []; for (let i = 0; i < n; i++) if (!melhor[w][i].includes(d)) trab.push(i);
    if (d === 6 && D.length) trab.forEach((i, j) => { celulas[`${w + 1}|7|${funcs[i].id}`] = D[(j + w) % D.length].id; });
    else {
      const nA = trab.length === 1 ? 1 : Math.floor(trab.length / 2);
      const ord = trab.slice().sort((x, y) => contA[x] - contA[y] || x - y);
      ord.forEach((i, j) => { const aberto = j < nA; if (aberto) contA[i]++; celulas[`${w + 1}|${d + 1}|${funcs[i].id}`] = (aberto ? A : F).id; });
    }
  }
  return { celulas, nos };
}

function trabExecutarSugestao() {
  const modelo = _trabModelos.find(m => m.id === _trabGrade.modeloId);
  const msg = document.getElementById('trabSugMsg');
  const C = Number(modelo.ciclo_semanas);
  const ativos = _trabGrade.funcs.filter(f => Array.from({ length: C * 7 }).some((_, i) => _trabGrade.celulas[`${Math.floor(i / 7) + 1}|${(i % 7) + 1}|${f.id}`]));
  const funcs = ativos.length ? ativos : _trabGrade.funcs;
  const cob = TRAB_DIAS.map((_, i) => Number(document.getElementById('trabCob' + i).value) || 0);
  if (funcs.length * 1 && cob.length !== 7) return;
  msg.style.color = 'inherit'; msg.textContent = 'Calculando…';
  setTimeout(() => {
    const r = trabGerarSugestao(funcs, C, cob, _trabParametros || TRAB_PARAM_PADRAO);
    if (r.erro) { msg.style.color = '#B03A2E'; msg.textContent = r.erro; return; }
    const ids = new Set(funcs.map(f => f.id));
    Object.keys(_trabGrade.celulas).forEach(k => { if (ids.has(Number(k.split('|')[2]))) delete _trabGrade.celulas[k]; });
    Object.assign(_trabGrade.celulas, r.celulas);
    _trabGrade.sujo = true;
    trabDesenharGrade();
    const m2 = document.getElementById('trabSugMsg');
    if (m2) { m2.style.color = '#2E7D4F'; m2.textContent = 'Sugestão preenchida na grade (ainda NÃO salva). Confira os alertas e ajuste à mão se precisar; depois clique em Salvar grade.'; }
  }, 30);
}

async function trabSalvarGradeEscala() {
  const modelo = _trabModelos.find(m => m.id === _trabModeloSelecionadoId);
  const msg = document.getElementById('trabGradeMsg');
  if (!_trabGrade.carregada || _trabGrade.modeloId !== modelo.id) { msg.textContent = 'Recarregue a escala salva antes de salvar.'; msg.style.color = 'var(--red)'; return; }
  const crit = (_trabGrade.alertas || []).filter(a => a.nivel === 'critico');
  if (crit.length && !confirm(`A grade tem ${crit.length} ponto(s) fora do que a legislação prevê (listados acima).\n\nSalvar mesmo assim?`)) return;
  const todas = Object.assign({}, _trabGrade.ocultas, _trabGrade.celulas);
  const itens = Object.entries(todas).filter(([, turnoId]) => turnoId).map(([chave, turnoId]) => {
    const [semana, dia, funcionarioId] = chave.split('|').map(Number);
    return { semana_ciclo: semana, dia_semana: dia, funcionario_id: funcionarioId, turno_id: turnoId };
  });
  if (!itens.length && !confirm('A grade está vazia: isso apaga TODA a escala deste modelo. Continuar?')) return;
  try {
    await apiFetch(`/api/trabalhista/escalas/${modelo.id}/itens`, { method: 'POST', body: JSON.stringify({ itens }) });
    _trabGrade.sujo = false;
    msg.textContent = `Grade salva (${itens.length} turno(s)).`; msg.style.color = 'var(--ink)';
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

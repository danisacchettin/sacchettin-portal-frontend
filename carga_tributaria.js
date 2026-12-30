/* ==========================================================================================
     CARGA TRIBUTARIA / DAS MENSAL (pedido da Danielle, 29/09/2026) -- registra, por competencia,
          os dados de apuracao do Simples Nacional extraidos do relatorio mensal da contabilidade
   (Tonolli/Gestta): DAS apurado, aliquota efetiva, composicao por tributo (IRPJ/CSLL/COFINS/
   PIS/CPP/ICMS), receita bruta do mes, entradas fiscais, massa de folha e saldo fiscal do mes.
          Uso gerencial -- acompanhar a evolucao da carga tributaria mes a mes dentro do Portal -- nao
          substitui a apuracao oficial da contabilidade, e so o resumo trazido para ca. Lancar de novo
   uma competencia ja existente atualiza (upsert) os dados daquela competencia. Backend:
   src/routes/cargaTributaria.js.
          ========================================================================================== */
let cargaTributariaHistorico = [];

async function openCargaTributariaPanel(){
  ctAba = 'das';
    openOverlay(`<div class="panel-head"><div><h2>Carga Tributaria / DAS Mensal</h2><p>Carregando...</p></div><button class="close-x" onclick="closeOverlay()">X</button></div>`);
  try{
    await carregarCargaTributaria();
    renderCargaTributariaPanel();
  }catch(err){
    openOverlay(`<div class="panel-head"><div><h2>Carga Tributaria / DAS Mensal</h2><p style="color:var(--red);">Erro ao carregar: ${err.message}</p></div><button class="close-x" onclick="closeOverlay()">X</button></div>`);
                                                                                                                                    }
  }

async function carregarCargaTributaria(){
  cargaTributariaHistorico = await apiFetch('/api/carga-tributaria') || [];
}

function fmtCompetencia(iso){
    if(!iso) return '-';
  const partes = String(iso).substring(0,7).split('-');
  const ano = partes[0], mes = partes[1];
  const meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  return `${meses[Number(mes)-1]}/${ano}`;
}

function renderCargaTributariaPanel(){
  if(ctAba==="reforma"){ openOverlay(rfReformaHtml()); ctLigarAbas(); document.getElementById("rfCalcular").addEventListener("click", rfCalcularCenario); return; }
  renderCtDas();
}

function renderCtDas(){
  const linhasOrdenadas = [...cargaTributariaHistorico].sort((a,b)=> String(b.competencia).localeCompare(String(a.competencia)));
  const linhas = linhasOrdenadas.map(r => `
    <tr data-id="${r.id}">
      <td>${fmtCompetencia(r.competencia)}</td>
      <td style="text-align:right;">${r.receita_bruta_mes!=null?fmtBRL(r.receita_bruta_mes):'-'}</td>
      <td style="text-align:right;">${fmtBRL(r.das_apurado)}</td>
      <td style="text-align:right;">${r.das_percentual_efetivo!=null?Number(r.das_percentual_efetivo).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:4})+'%':'-'}</td>
      <td style="text-align:right;">${r.saldo_fiscal_mes!=null?fmtBRL(r.saldo_fiscal_mes):'-'}</td>
      <td>${escapeHtml(r.fonte||'-')}</td>
      <td><button type="button" class="btn-mini ct-excluir" data-id="${r.id}" title="Excluir">X</button></td>
    </tr>`).join('');

  openOverlay(`
    <div class="panel-head">
      <div><h2>Carga Tributaria / DAS Mensal</h2><p>Registro mensal da apuracao do Simples Nacional, extraido do relatorio da contabilidade (Tonolli/Gestta) -- acompanhamento gerencial, nao substitui a apuracao oficial.</p></div>
      <button class="close-x" onclick="closeOverlay()">X</button>
    </div>
    ${ctTabsHtml()}
    <div style="overflow-x:auto;">
      <table class="report">
        <thead><tr><th>Competencia</th><th>Receita bruta</th><th>DAS apurado</th><th>% efetivo</th><th>Saldo fiscal do mes</th><th>Fonte</th><th></th></tr></thead>
        <tbody id="ctHistBody">${linhas || '<tr><td colspan="7">Nenhuma competencia registrada ainda.</td></tr>'}</tbody>
      </table>
    </div>
    <div class="section-title">Lancar / atualizar competencia</div>
    <p style="font-size:12px; color:var(--ink-soft); margin-top:-6px;">Lancar novamente uma competencia ja existente substitui os dados daquela competencia.</p>
    <div class="form-grid">
      <div class="field"><label>Competencia *</label><input type="month" id="ctCompetencia"></div>
      <div class="field"><label>Receita bruta do mes (R$)</label><input type="number" step="0.01" min="0" id="ctReceitaBruta"></div>
      <div class="field"><label>DAS apurado (R$) *</label><input type="number" step="0.01" min="0" id="ctDasApurado"></div>
      <div class="field"><label>% efetivo (aliquota)</label><input type="number" step="0.0001" min="0" id="ctPercentualEfetivo" placeholder="ex: 6.5"></div>
      <div class="field"><label>IRPJ (R$)</label><input type="number" step="0.01" min="0" id="ctIrpj"></div>
      <div class="field"><label>CSLL (R$)</label><input type="number" step="0.01" min="0" id="ctCsll"></div>
      <div class="field"><label>COFINS (R$)</label><input type="number" step="0.01" min="0" id="ctCofins"></div>
      <div class="field"><label>PIS (R$)</label><input type="number" step="0.01" min="0" id="ctPis"></div>
      <div class="field"><label>CPP (R$)</label><input type="number" step="0.01" min="0" id="ctCpp"></div>
      <div class="field"><label>ICMS (R$)</label><input type="number" step="0.01" min="0" id="ctIcms"></div>
      <div class="field"><label>Entradas fiscais do mes (R$)</label><input type="number" step="0.01" min="0" id="ctEntradasFiscais"></div>
      <div class="field"><label>Massa de folha do mes (R$)</label><input type="number" step="0.01" min="0" id="ctMassaFolha"></div>
      <div class="field"><label>Saldo fiscal do mes (R$)</label><input type="number" step="0.01" id="ctSaldoFiscal"></div>
      <div class="field"><label>Fonte</label><input type="text" id="ctFonte" value="Relatorio contabilidade"></div>
      <div class="field full"><label>Observacoes</label><input type="text" id="ctObservacoes" placeholder="opcional"></div>
    </div>
    <div id="ctMsg" style="font-size:12px; margin-top:8px; display:none;"></div>
    <div class="panel-actions" style="margin-top:14px;"><button type="button" class="btn gold" id="ctSalvar">Salvar competencia</button></div>
  `);

  document.querySelectorAll('.ct-excluir').forEach(btn=>{
    btn.addEventListener('click', ()=>excluirCargaTributaria(btn.dataset.id));
});
  document.getElementById('ctSalvar').addEventListener('click', salvarCargaTributaria);
  ctLigarAbas();
}

async function salvarCargaTributaria(){
  const msg = document.getElementById('ctMsg');
  msg.style.display = 'none';
  const btn = document.getElementById('ctSalvar');
  btn.disabled = true;
  try{
    const competenciaMes = document.getElementById('ctCompetencia').value;
    if(!competenciaMes) throw new Error('Informe a competencia.');
    const competencia = competenciaMes + '-01';
    const dasApurado = parseFloat(document.getElementById('ctDasApurado').value);
    if(!(dasApurado>0)) throw new Error('Informe o DAS apurado.');

    const num = id => { const v = document.getElementById(id).value; return v===''?undefined:parseFloat(v); };
    await apiFetch('/api/carga-tributaria', {method:'POST', body: JSON.stringify({
      competencia,
      das_apurado: dasApurado,
      receita_bruta_mes: num('ctReceitaBruta'),
      das_percentual_efetivo: num('ctPercentualEfetivo'),
      irpj: num('ctIrpj'), csll: num('ctCsll'), cofins: num('ctCofins'), pis: num('ctPis'),
      cpp: num('ctCpp'), icms: num('ctIcms'),
      entradas_fiscais_mes: num('ctEntradasFiscais'),
      massa_folha_mes: num('ctMassaFolha'),
      saldo_fiscal_mes: num('ctSaldoFiscal'),
      fonte: document.getElementById('ctFonte').value.trim() || undefined,
      observacoes: document.getElementById('ctObservacoes').value.trim() || undefined,
})});

    await carregarCargaTributaria();
    msg.textContent = 'Competencia salva com sucesso'; msg.style.color='var(--olive)'; msg.style.display='block';
    renderCargaTributariaPanel();
}catch(err){
    msg.textContent = 'Erro: ' + err.message; msg.style.color='var(--red)'; msg.style.display='block';
    btn.disabled = false;
}
}

async function excluirCargaTributaria(id){
  if(!confirm('Excluir este registro de competencia?')) return;
  try{
    await apiFetch(`/api/carga-tributaria/${id}`, {method:'DELETE'});
    await carregarCargaTributaria();
    renderCargaTributariaPanel();
}catch(err){
    alert('Erro ao excluir: ' + err.message);
}
}

/* ==========================================================================================
   REFORMA TRIBUTÁRIA (IBS/CBS) — aba da Carga tributária (pedido da Dani, 30/12/2026).
   A Cristal é optante do Simples Nacional e, segundo a Dani (30/12/2026), está no regime "híbrido":
   continua no DAS para os demais tributos e apura IBS/CBS pelo regime regular, fora do DAS.
   TUDO nesta aba é informativo/gerencial: nenhum dado é gravado e nenhuma rota é chamada.
   Cada afirmação traz a confiança da fonte: OFICIAL (gov.br/Serpro/CGIBS lidos em 30/12/2026),
   SECUNDÁRIA (escritório/site, não conferida no texto da lei) ou CONFIRMAR (não localizei fonte).
   Quando a lei, uma resolução do CGSN ou uma decisão do STF mudar algo, atualizar RF_* abaixo.
   ========================================================================================== */
let ctAba = 'das';

function ctTabsHtml(){
  const b = (id, rot) => `<button type="button" class="btn-mini ct-aba" data-aba="${id}" style="${ctAba===id?'background:var(--gold-wash);border-color:var(--gold-soft);font-weight:600;':''}">${rot}</button>`;
  return `<div style="display:flex; gap:8px; flex-wrap:wrap; margin:6px 0 14px;">${b('das','DAS mensal')}${b('reforma','Reforma tributária (IBS/CBS)')}</div>`;
}
function ctLigarAbas(){
  document.querySelectorAll('.ct-aba').forEach(btn=>btn.addEventListener('click', ()=>{ ctAba = btn.dataset.aba; renderCargaTributariaPanel(); }));
}

const RF_CONF = {
  of: '<span style="color:var(--olive);font-weight:600;">Oficial</span>',
  sec: '<span style="color:#9a6a00;font-weight:600;">Secundária</span>',
  conf: '<span style="color:var(--red);font-weight:600;">Confirmar</span>'
};

const RF_LINKS = {
  serpro: 'https://www.serpro.gov.br/menu/noticias/noticias-2026/opcao-simples-hibrido',
  cgibs: 'https://www.cgibs.gov.br/embora-os-periodos-sejam-parecidos-tratam-de-escolhas-diferentes-por-isso-e-importante-entender-cada-situacao',
  rfb: 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/setembro/simples-nacional-2027-entenda-os-novos-prazos-e-faca-sua-escolha-com-consciencia-e-tranquilidade',
  manual: 'https://www8.receita.fazenda.gov.br/SimplesNacional/Arquivos/manual/Manual%20op%C3%A7%C3%A3o%20regime%20regular%20IBS%20e%20CBS%20no%20Simples%20Nacional.pdf',
  lc214: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm',
  barbieri: 'https://www.barbieriadvogados.com/regime-regular-ibs-cbs-simples-nacional/',
  anexo1: 'https://www.vriconsulting.com.br/lei-complementar.php?id=853%3Fanexo%3DI%3Fato%3D214%3Fano%3D2025',
  anexo1b: 'https://calculaimpostos.com.br/anexos-lc-214/i',
  audit348: 'https://auditsite.com.br/reforma/lei/lc-214-art-348',
  sonar: 'https://sonarfiscal.com.br/guias/cronograma-da-reforma-tributaria-2026-2033/',
  adeq: 'https://adequacaotributaria.com.br/',
  conjur: 'https://conjur.com.br/2026-mai-18/direito-ao-credito-de-ibs-e-cbs-no-contexto-da-reforma-tributaria-2/'
};
function rfLink(k, t){ return `<a href="${RF_LINKS[k]}" target="_blank" rel="noopener">${t}</a>`; }

function rfReformaHtml(){
  const th = 'style="text-align:left;"';
  const cron = [
    ['2026', 'Ano de teste: CBS 0,9% e IBS 0,1% nas notas, com dispensa de recolhimento (LC 214, arts. 343, 346 e 348). Optantes do Simples não estão sujeitos às alíquotas de teste (art. 348, III, “c”).',
      'Nada a recolher de IBS/CBS em 2026. Só adequação de cadastro e de notas.', 'sec', `${rfLink('audit348','AuditSite (art. 348)')}; ${rfLink('adeq','Adequação Tributária')}. Não li o texto no Planalto.`],
    ['1º/09 a 30/10/2026', 'Janela de opção pelo regime regular de IBS/CBS (efeito em 1º/01/2027). Cancelamento: 3/11 a 20/12/2026. Janelas encerradas.',
      'A Dani informou que a Cristal optou (híbrido). A opção vale para o semestre e, segundo o Serpro, não precisa ser renovada a cada semestre.', 'of', `${rfLink('serpro','Serpro')}; ${rfLink('cgibs','CGIBS')}.`],
    ['2027', 'CBS passa a existir e PIS/Cofins são extintos. Data de início: fontes secundárias recentes falam em 1º/03/2027; uma delas cita liminar do STF (ADI 8053) ainda sujeita a referendo; o guia de outubro diz apenas “a partir de 2027”. Alíquota de referência da CBS em 2027: não confirmei (o site Adequação cita 10,5% — Resolução do Senado 61/2026 — e um comunicado RFB/CGIBS de 24/12/2026 indicando 10,4%).',
      'O DAS deixa de carregar PIS/Cofins e a Cristal passa a apurar CBS (e IBS, na alíquota simbólica) por fora, no regime regular.', 'conf', `${rfLink('sonar','Sonar Fiscal')}; ${rfLink('adeq','Adequação Tributária')}; ${rfLink('barbieri','Barbieri')}. Pedir à Tonolli a data e a alíquota vigentes.`],
    ['2027 e 2028', 'IBS a 0,05% (estadual) + 0,05% (municipal) e CBS com redução de 0,1 ponto percentual (LC 214, arts. 344 e 347).',
      'Alíquota de IBS ainda simbólica; o peso maior é a CBS.', 'sec', `${rfLink('sonar','Sonar Fiscal')}. Não li o texto no Planalto.`],
    ['2029 a 2032', 'ICMS e ISS reduzidos em 10%, 20%, 30% e 40% enquanto o IBS sobe (ADCT, art. 128). As alíquotas de referência do IBS serão fixadas por resolução do Senado.',
      'Mantém o ICMS no DAS, em redução gradual. Conferir com a contabilidade como o Simples tratará o ICMS nesse período.', 'sec', `${rfLink('sonar','Sonar Fiscal')}.`],
    ['2033', 'ICMS e ISS extintos; IBS/CBS em regime pleno.', 'Fim do ICMS na linha do DAS.', 'sec', `${rfLink('sonar','Sonar Fiscal')}.`]
  ].map(r => `<tr><td style="white-space:nowrap;"><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td><td>${RF_CONF[r[3]]}<br><span style="font-size:11px;color:var(--ink-soft);">${r[4]}</span></td></tr>`).join('');

  const matriz = [
    ['Venda de carnes in natura (bovina, suína, aves, ovina, miúdos) — PDV e DAV',
      'Alíquota zero de IBS/CBS, se o NCM constar do item 19 do Anexo I da LC 214 (códigos 02.01, 02.02, 02.03, 02.04, 02.07 e alguns 0206/0209/0210; ficam fora foie gras e 0207.43.00/0207.53.00). Alíquota zero não é isenção: o art. 52 mantém os créditos das compras e o art. 49 impede crédito ao adquirente.',
      'Sem IBS/CBS a recolher sobre essas vendas. Os créditos de insumos tributados são mantidos e podem formar saldo credor (ver ressarcimento abaixo).', 'sec', `${rfLink('anexo1','Anexo I (VRi)')} e ${rfLink('anexo1b','calculaimpostos')} coincidem; texto compilado do Planalto não lido nessa parte.`],
    ['Linguiça, salsicha, hambúrguer, carne temperada, preparações de carne',
      'Não localizei esses itens no Anexo I nas fontes lidas (que listam só códigos NCM, sem descrição). Tratar como tributados até conferir o NCM de cada produto.',
      'Provável débito de IBS/CBS na alíquota padrão sobre esses itens. Pode pesar no mix do açougue e do DAV.', 'conf', 'Conferir NCM por NCM com a Tonolli e o emissor fiscal.'],
    ['Revenda de outros produtos (bebidas, carvão, temperos, descartáveis, mercearia)',
      'Em regra, tributação padrão de IBS/CBS, destacada na nota. Há reduções (60%) e cesta básica em outros itens; não mapeei esses itens.',
      'Débito de IBS/CBS na venda; o preço de venda precisa ser revisto sobre a base sem o tributo.', 'conf', 'Mapear por NCM antes de 2027.'],
    ['Compras de fornecedores com IBS/CBS destacado (embalagens, energia, frete, aluguel de PJ, serviços)',
      'No regime regular há crédito, em regra condicionado à extinção do débito pelo fornecedor (art. 47); o art. 48 dispensa essa condição enquanto não houver split payment (leitura do Conjur). Há controvérsia doutrinária sobre a exigência de extinção.',
      'Guardar a nota de entrada de cada compra. O módulo Notas de entrada já traz o regime do emitente (Simples ou normal).', 'sec', `Art. 47 lido no ${rfLink('lc214','Planalto')}; leitura do art. 48 e a controvérsia vêm de ${rfLink('conjur','Conjur (opinião)')}.`],
    ['Compras de fornecedores do Simples Nacional',
      'Crédito do adquirente depende do regime do fornecedor: o optante que recolhe dentro do DAS transfere crédito limitado ao montante cobrado; o que está no regime regular transfere o valor destacado (LC 214, art. 47, § 3º e § 9º, II).',
      'Parte dos fornecedores de carne é frigorífico/atacadista no regime normal; conferir o CRT na nota de entrada.', 'of', `Art. 47 lido no ${rfLink('lc214','Planalto')} em 30/12/2026; alcance prático em ${rfLink('barbieri','Barbieri')} (secundária).`],
    ['Venda a clientes PJ (DAV: restaurantes, mercados)',
      'Cliente no regime regular credita o IBS/CBS destacado. Como as carnes in natura saem com alíquota zero, não há crédito a transferir nesses itens; nos itens tributados o crédito é integral por estar no regime regular (Serpro).',
      'Vantagem competitiva do híbrido aparece só nos itens tributados do DAV.', 'sec', `${rfLink('serpro','Serpro')} (oficial, descreve a possibilidade); aplicação aos itens da Cristal é minha leitura.`],
    ['Saldo credor e ressarcimento',
      'No regime regular com alíquota zero nas saídas, os créditos de entrada podem superar o débito. O ressarcimento existe, mas quem pede ressarcimento no ano corrente ou no anterior não pode voltar ao DAS (LC 214, art. 41, § 5º). O art. 39, § 10, I suspende os prazos de ressarcimento de quem opta pelo Simples, exceto no caso do art. 41, § 3º (opção pelo regime regular).',
      'Antes de pedir ressarcimento, decidir se a Cristal quer sair do híbrido no futuro.', 'of', `Texto lido no ${rfLink('lc214','Planalto')} em 30/12/2026 (arts. 39, 41 e 47). Prazos e procedimento do ressarcimento: não li.`]
  ].map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td><td>${RF_CONF[r[3]]}<br><span style="font-size:11px;color:var(--ink-soft);">${r[4]}</span></td></tr>`).join('');

  const prov = [
    'Pedir à Tonolli (contabilidade) o comprovante da opção pelo regime regular (recibo do Portal do Simples) e a confirmação do semestre em que ela vale.',
    'Perguntar quem apura e paga o IBS/CBS fora do DAS, em qual guia e com qual vencimento (não localizei essas regras em fonte oficial).',
    'Extrair do AutoPlus/PDV a lista de produtos com NCM e conferir quais constam do Anexo I (alíquota zero) e quais ficam tributados. Esse cruzamento pode ser feito aqui depois, a partir da lista.',
    'Confirmar se o emissor fiscal do PDV/DAV já emite a nota com os campos de IBS/CBS e a classificação tributária de cada item.',
    'Manter todas as notas de entrada (Notas de entrada já guarda o XML) para fundamentar créditos.',
    'Decidir, com a Dani, a política de ressarcimento de saldo credor, por causa da regra do art. 41, § 5º.',
    'Acompanhar a data de início da CBS (1º/01 ou 1º/03/2027) e a alíquota de referência, que ainda estão em movimento nas fontes lidas.'
  ].map(t => `<li style="margin-bottom:6px;">${t}</li>`).join('');

  return `
    <div class="panel-head">
      <div><h2>Carga Tributária / DAS Mensal</h2><p>Reforma tributária do consumo para a Casa de Carnes Cristal (Simples Nacional, regime híbrido: IBS/CBS pelo regime regular, fora do DAS). Quadro gerencial e informativo; não substitui a orientação da contabilidade nem a apuração oficial.</p></div>
      <button class="close-x" onclick="closeOverlay()">X</button>
    </div>
    ${ctTabsHtml()}
    <div style="border:1px solid var(--gold-line); background:var(--gold-wash); padding:10px 14px; font-size:13px; margin-bottom:14px;">
      <b>Situação informada:</b> a Dani confirmou em 30/12/2026 que a Cristal está no regime híbrido. Não tenho o comprovante da opção; confirmar com a Tonolli.
      <br><b>Como ler a coluna de confiança:</b> ${RF_CONF.of} = página do governo (Receita, Serpro, CGIBS) ou texto da LC 214 lido em 30/12/2026; ${RF_CONF.sec} = escritório, portal ou site de software, sem conferência no texto da lei; ${RF_CONF.conf} = não localizei fonte ou as fontes divergem.
    </div>

    <div class="section-title">O que é o regime híbrido</div>
    <p style="font-size:13px;">O optante do Simples pode apurar e recolher IBS e CBS pelo regime regular (LC 214, art. 41, § 3º), separado do DAS, e continua no Simples para os demais tributos. “Híbrido” é expressão de mercado; a lei fala em opção pelo regime regular. A opção é feita nos termos da LC 123 (art. 41, § 4º). Fontes: ${rfLink('serpro','Serpro')}, ${rfLink('cgibs','CGIBS')}, ${rfLink('lc214','LC 214/2025')}. ${RF_CONF.of}</p>

    <div class="section-title">Cronograma 2026–2033 para a Cristal</div>
    <div style="overflow-x:auto;">
      <table class="report"><thead><tr><th ${th}>Quando</th><th ${th}>O que muda</th><th ${th}>Para a Cristal</th><th ${th}>Confiança e fonte</th></tr></thead><tbody>${cron}</tbody></table>
    </div>
    <p style="font-size:12px; color:var(--ink-soft);">Próximas janelas de opção/renúncia: março e setembro de cada ano a partir de 2027 (Serpro). Os dias exatos de março e de cancelamento divergem entre as fontes (Barbieri: 1 a 31/03 e cancelamento até 31/05; Serpro não traz os dias). Conferir nas Resoluções CGSN 194 e 196/2026, que não li. Estando no híbrido, não há providência obrigatória nessas janelas, só se a Cristal quiser mudar.</p>

    <div class="section-title">Efeito por tipo de operação</div>
    <div style="overflow-x:auto;">
      <table class="report"><thead><tr><th ${th}>Operação</th><th ${th}>Regra</th><th ${th}>Efeito provável na Cristal</th><th ${th}>Confiança e fonte</th></tr></thead><tbody>${matriz}</tbody></table>
    </div>

    <div class="section-title">Simulador de cenário (ilustrativo)</div>
    <p style="font-size:12px; color:var(--ink-soft); margin-top:-6px;">Preencha com valores <b>sem</b> o IBS/CBS. A alíquota combinada ainda não é definitiva e varia por produto: use a que a contabilidade indicar. O resultado não é apuração; é só para dimensionar o efeito entre carnes com alíquota zero e itens tributados.</p>
    <div class="form-grid">
      <div class="field"><label>Receita mensal total (R$)</label><input type="number" step="0.01" min="0" id="rfReceita"></div>
      <div class="field"><label>% da receita com alíquota zero (carnes do Anexo I)</label><input type="number" step="0.1" min="0" max="100" id="rfPctZero"></div>
      <div class="field"><label>Alíquota combinada IBS+CBS dos demais itens (%)</label><input type="number" step="0.01" min="0" id="rfAliq"></div>
      <div class="field"><label>Compras mensais com IBS/CBS destacado (R$, base sem imposto)</label><input type="number" step="0.01" min="0" id="rfCompras"></div>
    </div>
    <div class="panel-actions" style="margin-top:10px;"><button type="button" class="btn gold" id="rfCalcular">Calcular cenário</button></div>
    <div id="rfResultado" style="font-size:13px; margin-top:10px;"></div>

    <div class="section-title">Providências sugeridas</div>
    <ol style="font-size:13px; padding-left:20px;">${prov}</ol>

    <div class="section-title">O que não foi verificado</div>
    <p style="font-size:12px; color:var(--ink-soft);">Não li o texto integral do Anexo I nem os arts. 343 a 349 da LC 214 no Planalto (o limite de leitura cortou no art. 57); não li as Resoluções CGSN 190, 194 e 196/2026; não confirmei a alíquota de referência da CBS de 2027, a situação do STF (ADI 8053) nem as obrigações acessórias do regime regular. Atualizado em 30/12/2026; a legislação está em mudança (LC 227/2026 alterou a LC 214). Fonte do Manual da Receita: ${rfLink('manual','Manual da opção pelo regime regular')} (não lido).</p>
  `;
}

function rfCalcularCenario(){
  const n = id => parseFloat(document.getElementById(id).value);
  const rec = n('rfReceita'), pz = n('rfPctZero'), al = n('rfAliq'), comp = n('rfCompras');
  const out = document.getElementById('rfResultado');
  if(!(rec>=0) || !(pz>=0 && pz<=100) || !(al>=0) || !(comp>=0)){
    out.innerHTML = '<span style="color:var(--red);">Preencha os quatro campos com números válidos (percentual de 0 a 100).</span>'; return;
  }
  const baseTrib = rec * (1 - pz/100);
  const debito = baseTrib * al/100;
  const credito = comp * al/100;
  const saldo = debito - credito;
  out.innerHTML = `<table class="report"><tbody>
    <tr><td>Receita sujeita a IBS/CBS (fora da alíquota zero)</td><td style="text-align:right;">${fmtBRL(baseTrib)}</td></tr>
    <tr><td>IBS/CBS devido nas vendas (débito)</td><td style="text-align:right;">${fmtBRL(debito)}</td></tr>
    <tr><td>Crédito sobre compras tributadas (mesma alíquota, por simplificação)</td><td style="text-align:right;">${fmtBRL(credito)}</td></tr>
    <tr><td><b>${saldo>=0?'Saldo a recolher no mês':'Saldo credor no mês'}</b></td><td style="text-align:right;"><b>${fmtBRL(Math.abs(saldo))}</b></td></tr>
    </tbody></table>
    <p style="font-size:12px; color:var(--ink-soft);">${saldo<0?'Saldo credor: pode ser ressarcido ou aproveitado nos meses seguintes, conforme as regras do regime regular (não verifiquei prazos e procedimento). Lembrete: pedir ressarcimento impede a volta ao DAS no mesmo ano e no seguinte (art. 41, § 5º).':'O DAS continua sendo recolhido à parte para os demais tributos.'} Não inclui o DAS, o ICMS dentro do DAS, nem diferenças de alíquota por produto.</p>`;
}

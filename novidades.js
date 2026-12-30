/* ==========================================================================================
   Versão e "Novidades do sistema" (pedido da Dani, 14/10/2026).
   - No rodapé do menu lateral: "Versão X" + botão "Novidades" (com bolinha de quantas ainda não foram vistas).
   - O painel mostra SÓ o que a pessoa ainda não viu; ao abrir, tudo vira "visto" neste navegador.
   - NÃO usa a tela interna (#overlay): é uma janela própria, então não interfere em nenhum módulo aberto.
   TODO DEPLOY QUE A CLIENTE PERCEBE: acrescentar uma entrada NO TOPO de NOVIDADES (id único, texto simples, sem
   jargão, só o que ela enxerga) e subir PORTAL_VERSAO. Itens só do escritório não entram aqui.
   O "visto" fica em localStorage (por navegador e por usuário): em outro aparelho as novidades aparecem de novo.
   ========================================================================================== */
(function(){
  'use strict';
  var PORTAL_VERSAO = '5.9.0';

  // Mais recente primeiro. id = identificador estável (nunca reaproveitar). Texto: frases curtas e simples.
  var NOVIDADES = [
{ id:'2026-12-30-reforma-tributaria-carga', versao:'5.9.0', data:'30/12/2026',
titulo:'Carga tributária: nova aba Reforma tributária (IBS/CBS) para a Cristal no regime híbrido',
texto:'Em Compras e custos > Carga tributária há uma aba nova, Reforma tributária (IBS/CBS). Ela mostra o cronograma de 2026 a 2033, o que muda para cada tipo de venda e compra da Cristal (carnes com alíquota zero, itens tributados, DAV, créditos, ressarcimento), as providências com a contabilidade e um simulador de cenário. Cada informação indica se a fonte é oficial, secundária ou ainda a confirmar. É um quadro gerencial; não substitui a orientação da contabilidade.' },
{ id:'2026-12-30-estoque-classificar-notas', versao:'5.8.0', data:'30/12/2026',
titulo:'Estoque e CMV: nova aba Classificar notas e telas mais claras; Custo de produto saiu do menu',
texto:'Em Estoque e CMV há uma aba nova, Classificar notas, onde cada item comprado é ligado à sua família de estoque (e, quando a nota vem em caixa sem peso, quantos kg tem cada caixa). É isso que libera o custo por kg e o CMV. O Painel ficou com o mesmo visual do restante do portal, com números formatados (kg, R$), avisos em português no lugar dos códigos E01/E03 e um aviso do que falta para os números aparecerem. O item Custo de produto saiu do menu Compras e custos (o histórico continua guardado).' },
{ id:'2026-12-27-metas-unico', versao:'5.7.2', data:'27/12/2026',
titulo:'Tela inicial: um único card de metas; Escala lê a grade direto do servidor',
texto:'Saiu o cartão grande “Meta do mês” que aparecia só para o cliente: ficou o card Metas × vendas do mês (igual para todos), que abre o plano de metas. Na aba Escala do Trabalhista, a grade agora é lida direto do servidor, o que deixa a leitura mais segura. O botão “Processar notas e vendas agora” do Estoque passou a funcionar como tudo-ou-nada: se algo falhar no meio, nada fica pela metade.' },
{ id:'2026-12-26-estoque-erro', versao:'5.7.1', data:'26/12/2026',
titulo:'Estoque e CMV e Metas voltam a carregar; telas passam a mostrar o erro quando algo falha',
texto:'Corrigido um erro no servidor que impedia o Painel de Estoque e o plano de Metas x vendas de carregar. Nas telas de Estoque e Trabalhista, se algo falhar, agora aparece a mensagem de erro em vez de ficar “Carregando…” para sempre.' },
{ id:'2026-12-26-escala-ec141', versao:'5.7', data:'26/12/2026',
titulo:'Trabalhista > Escala: grade preenchida, alertas da nova lei e sugestão de escala',
texto:'A aba Escala agora abre já com a escala salva (antes aparecia toda em Folga). Ao mexer na grade, o portal avisa na hora se algo passa do que a nova regra (EC 141/2026) prevê: mais de 42h na semana, menos de 2 folgas, mais de 6 dias seguidos, menos de 11h entre um dia e outro e domingo sem folga em 3 semanas. O botão “Sugerir escala” monta uma escala que cumpre essas regras; ela só é gravada quando você clicar em Salvar grade.' },
{ id:'2026-12-26-card-metas-inicio', versao:'5.6.2', data:'26/12/2026',
titulo:'Tela inicial: card de Metas × vendas no lugar do Fluxo de caixa projetado',
texto:'O card “Fluxo de caixa projetado” saiu da tela inicial. No lugar entrou “Metas × vendas do mês”, que mostra quanto da meta já foi vendido e, ao clicar, abre o plano de metas (Balcão, Distribuidora e total da loja, mais o mês a mês do ano). Também corrigimos o texto “Faltam undefined dia(s)” que aparecia no total da loja.' },
{ id:'2026-12-26-menu-corrigido', versao:'5.6.1', data:'26/12/2026',
titulo:'Menu lateral corrigido',
texto:'Depois da atualização anterior, o menu lateral podia deixar de aparecer. Já foi corrigido: o menu voltou e os itens novos (Trabalhista, Estoque e CMV, Vendas e metas) ficam dentro de Pessoas, Compras e custos e Vendas. Se o menu ainda não aparecer, recarregue a página (no Mac: Cmd + Shift + R).' },
{ id:'2026-12-26-trabalhista-estoque-metas', versao:'5.6', data:'26/12/2026',
titulo:'Novos módulos: Trabalhista, Estoque e CMV, e Metas de venda',
texto:'No menu Gestão há três itens novos. Trabalhista: painel de alertas, cadastro trabalhista dos funcionários, escala, calendário, ponto e documentos para assinatura (os modelos começam em rascunho até a revisão da Dra. Danielle). Estoque e CMV: contagem inicial de 30/11, famílias de matéria-prima, reposição, CMV e margem. Vendas e metas: a tela inicial mostra a meta do mês com os valores do PDV e do DAV. A classificação de alguns itens de carne do estoque foi sugerida e ainda precisa de conferência.' },
{ id:'2026-12-16-cheque-compras-notas', versao:'5.5', data:'16/12/2026',
titulo:'Cheque pré-datado em Nova compra e nas Notas de entrada',
texto:'Em Compras e custos (Rateio, Lançamento direto e Vários produtos) e na autorização das Notas de entrada, a Forma de pagamento agora tem Cheque. Informe a data de cada cheque (o “bom para”, que passa a ser o vencimento) e o número do primeiro: os seguintes são numerados em sequência e você pode corrigir data e número de qualquer um. Cada cheque vira uma conta a pagar em aberto e só sai do caixa quando você der a baixa, na data em que o cheque compensar.' },
{ id:'2026-12-16-pagar-cheque', versao:'5.4', data:'16/12/2026',
titulo:'Contas a pagar: agora dá para pagar com cheque',
texto:'Na tela de Contas a pagar, a Forma de pagamento ganhou a opção Cheque. Ela aparece ao lançar uma conta nova, ao dar baixa (individual ou em lote), ao editar uma baixa e ao renegociar com um credor. Ao escolher Cheque no lançamento, o campo do boleto vira Nº do cheque, e o vencimento passa a ser a data em que o cheque será descontado da conta (no cheque pré-datado, a data escrita nele). Ao dar baixa, escolha a conta do banco de onde o cheque saiu (por exemplo, Santander) e use a data em que o cheque realmente compensou. Em A receber nada mudou: os cheques recebidos continuam no mesmo lugar de sempre.' },
{ id:'2026-12-08-baixa-confirma-data', versao:'5.3', data:'08/12/2026',
titulo:'Baixas: o portal pede para confirmar a data do pagamento',
texto:'Antes de concluir qualquer baixa (A receber, DAV, A pagar, dívida, e também as baixas em lote), abre uma janela mostrando em que dia o valor vai entrar no caixa e em qual mês aparece nos recebimentos ou pagamentos, e pede que você confirme a data. Use sempre a data em que o dinheiro foi efetivamente recebido ou pago, não a data em que você está lançando. Se a data digitada for mais de 2 dias depois do vencimento, a janela avisa em amarelo para conferir. Data futura não é aceita. Na tela A receber, o quadro ganhou notas explicando o que entra em “A receber no período”, o aviso dos títulos vencidos antes do período, o quadro “Como uma baixa mexe nestes números” e a lista das baixas dos últimos 7 dias. Na aba Resumo do PDV, há agora o quadro “O que compõe o Fechamento do caixa” (por forma de pagamento) e um “?” nos cartões Vendas por itens, Fechamento, Cupons, Ticket médio e Média por dia explicando como cada número é calculado. Também corrigimos a tabela dia a dia do quadro “O que compõe as Vendas por itens”, que mostrava o Fechamento de cada dia de forma incorreta.' },
{ id:'2026-12-08-pdv-compoe-vendas-itens', versao:'5.2', data:'08/12/2026',
titulo:'PDV Resumo: veja o que compõe as Vendas por itens',
texto:'Na aba Resumo do PDV, logo abaixo dos cartões de cima, há um quadro “O que compõe as Vendas por itens”. Toque nele para abrir: mostra mercadorias (por peso e por unidade) mais a taxa de entrega, o que entra e o que não entra na conta, e uma tabela dia a dia comparando com o Fechamento do caixa.' },
{ id:'2026-12-08-busca-credor-pagar', versao:'5.1', data:'08/12/2026',
titulo:'A pagar: a busca agora acha pelo nome do credor',
texto:'Na tela A pagar, o campo de busca passou a procurar também pelo nome do credor e pelo CNPJ, além do número da nota/documento e do boleto. Digite, por exemplo, “condobem” e aparecem todos os títulos dele, de qualquer mês. Pode digitar mais de uma palavra (ex.: “condobem cheque”). A busca ignora acentos e letras maiúsculas e, enquanto há texto digitado, vale para todos os meses.' },
{ id:'2026-12-04-receber-recebido-em', versao:'5.0', data:'04/12/2026',
titulo:'A receber: veja quando e onde cada valor foi recebido',
texto:'Na tela A receber, a lista ganhou a coluna “Recebido em” e, ao abrir um título, aparece o cartão “Onde foi o dinheiro” (vencimento, dia do recebimento, conta, caixa e DRE), igual ao da tela DAV. No quadro “Recebimentos Distribuidora”, os campos de data de início e fim agora ficam sempre visíveis ao lado do seletor de período.' },
{ id:'2026-12-04-dav-onde-foi-o-dinheiro', versao:'4.9', data:'04/12/2026',
titulo:'DAV: veja onde foi parar cada recebimento',
texto:'Na tela DAV, a lista agora tem a coluna “Recebido em” e um filtro por data de recebimento. Ao clicar num pedido, abre o cartão “Onde foi o dinheiro”: vencimento, dia do recebimento, forma, conta em que o valor entrou, o dia em que aparece no caixa e como entra no DRE. Se faltar conta ou data na baixa, o cartão avisa. Depois de dar baixa em vários pedidos, o botão “Ver onde ficaram estes recebimentos” mostra exatamente esses pedidos.' },
{ id:'2026-12-04-recebimentos-calendario', versao:'4.9', data:'04/12/2026',
titulo:'Recebimentos da distribuidora: escolha as datas no calendário',
texto:'Em A receber, no quadro “Recebimentos Distribuidora”, o seletor de período agora tem a opção “Escolher datas no calendário”. Marque a data de início e a data de fim e o quadro mostra quanto foi recebido da distribuidora nesse intervalo (por data de recebimento) e quanto ainda vence nele. O portal guarda os recebimentos do ano corrente.' },
{ id:'2026-11-26-editar-funcionarios', versao:'4.8', data:'26/11/2026',
titulo:'Funcionários: agora dá para editar',
texto:'Em Pessoas > Funcionários, cada funcionário tem um botão “Editar”. Por ele você completa ou corrige cargo, admissão, salário, vale-transporte, vale-alimentação, INSS, FGTS, descontos, férias, observações e a situação (Ativo ou Inativo). Um campo deixado em branco mantém o valor que já estava salvo.' },
{ id:'2026-11-11-dre-a-partir-de-agosto', versao:'4.7', data:'11/11/2026',
titulo:'DRE: mostrado a partir de agosto/2026',
texto:'O DRE agora só pode ser consultado de agosto/2026 em diante, porque o A receber do portal começa em 18/08/2026 e, antes disso, a receita não está lançada (o resultado ficaria errado). Em agosto/2026 o mês é parcial, e o aviso na tela informa isso.' },
    { id:'2026-11-10-dre-por-mes', versao:'4.6', data:'10/11/2026',
      titulo:'DRE: escolha o mês que quer ver',
      texto:'No DRE há um seletor de mês, com setas para o mês anterior e o próximo, e o botão “Mês atual” para voltar. O DRE mostra os lançamentos com vencimento no mês escolhido. Lançamentos cancelados não entram mais no DRE. Quando o mês escolhido é anterior ao início dos lançamentos no portal, aparece um aviso de que a receita ou os custos podem estar incompletos.' },
    { id:'2026-10-27-rateio-contas-pagar', versao:'4.4', data:'27/10/2026',
      titulo:'Compras: o pagamento já vai para o A pagar',
      texto:'Nas telas de Compras e custos (Rateio, Lançamento direto e Vários produtos) há um novo bloco “Pagamento desta compra”. Escolha a forma (PIX, TED, Dinheiro, Boleto ou Cartão) e o portal lança também o título no A pagar, na categoria Compras de mercadorias (COGS). PIX, TED e dinheiro entram como pagos na data da compra; boleto entra em aberto no vencimento e pode ser parcelado; cartão entra em aberto no vencimento da fatura, para o resultado cair no mês certo. Se deixar em branco, tudo continua como antes. Também corrigimos o problema que apagava o fornecedor e o valor total ao incluir uma mercadoria.' },
    { id:'2026-10-27-aviso-duplicidade', versao:'4.4', data:'27/10/2026',
      titulo:'Aviso de lançamento duplicado',
      texto:'Ao lançar uma conta a pagar, uma conta a receber ou uma compra parecida com algo que já existe (mesmo fornecedor ou cliente, mesmo valor e data próxima), o portal mostra o que já está lançado e o efeito que isso teria no resultado (DRE), no caixa e no estoque. Você escolhe cancelar ou gravar mesmo assim; se gravar, fica registrado na observação.' },
    { id:'2026-10-27-dre-detalhado', versao:'4.4', data:'27/10/2026',
      titulo:'DRE: clique para ver cada lançamento',
      texto:'No DRE, clique em um item (por exemplo, Custos Variáveis) ou em uma categoria para abrir os lançamentos que formam o valor: nome, a que se refere, valor e vencimento.' },
    { id:'2026-10-27-notas-sincronizar', versao:'4.4', data:'27/10/2026',
      titulo:'Notas de entrada: busca de hora em hora e botão para você',
      texto:'O portal agora busca notas novas na SEFAZ sozinho, de hora em hora. O botão “Sincronizar agora” também está disponível para você, caso queira buscar na hora. Nos lançamentos que vêm da nota, a categoria já vem como Compras de mercadorias (COGS); você ainda pode trocar.' },
    { id:'2026-10-18-pdv-itens-diversos', versao:'4.3', data:'18/10/2026',
      titulo:'PDV: descreva os itens “diversos”',
      texto:'No PDV há uma nova aba, “Itens diversos”, com o que o caixa registrou como item em cadastro ou item avulso. Descreva o que foi vendido, um a um ou todos de uma vez quando o valor se repete (por exemplo, todos de R$ 8,00). A aba só funciona depois que o escritório ativar a atualização do servidor; até lá ela avisa isso.' },
    { id:'2026-10-18-nota-no-a-pagar', versao:'4.3', data:'18/10/2026',
      titulo:'A pagar: nota fiscal no próprio lançamento',
      texto:'Ao abrir um lançamento do A pagar que veio de uma nota fiscal, o portal mostra a nota em formato de card: número, data da compra, dados do fornecedor, itens, total e o valor de cada parcela, com a parcela deste lançamento destacada.' },
    { id:'2026-10-18-descricao-diversos', versao:'4.3', data:'18/10/2026',
      titulo:'Categoria “diversos” pede descrição',
      texto:'Quando você escolhe uma categoria genérica (por exemplo, Despesas diversas) ao lançar, editar ou autorizar uma nota, abre um campo “Descreva o que é”, obrigatório. O texto fica no começo das observações do lançamento.' },
    { id:'2026-10-17-nova-categoria-na-lista', versao:'4.2', data:'17/10/2026',
      titulo:'Criar categoria direto da lista',
      texto:'Nas listas de categoria (autorização de lançamento das Notas de entrada, renegociação por credor e edição de fornecedores) há agora a opção “+ Adicionar nova categoria” no fim da lista. Informe o nome e o grupo do DRE e a categoria é criada ao confirmar a ação da tela. Se o nome já existir, o portal usa a categoria que já existe, sem duplicar.' },
    { id:'2026-10-17-dre-por-categoria', versao:'4.2', data:'17/10/2026',
      titulo:'DRE com as categorias de cada grupo',
      texto:'No DRE, receitas, custos, despesas e retiradas (sócios, cartão e dívida) agora mostram cada categoria em uma linha, abaixo do seu grupo. Marque “Mostrar categorias sem movimento neste mês” para ver também as que ainda não tiveram lançamento. Os totais e o resultado continuam iguais.' },
    { id:'2026-10-15-notas-busca-automatica', versao:'4.1', data:'15/10/2026',
      titulo:'Notas de entrada: busca automática',
      texto:'Quando a busca automática estiver ativada pelo escritório, o portal procura notas novas na SEFAZ a cada 30 minutos. Como a SEFAZ atende cerca de uma consulta por hora quando não há novidades, uma nota nova pode levar até cerca de 1 hora para aparecer. As notas chegam primeiro só com o resumo (emitente, valor e data).' },
    { id:'2026-10-14-menu-modulos', versao:'4.0', data:'14/10/2026',
      titulo:'Menu novo, em dois grupos',
      texto:'O menu lateral agora está dividido em Operacional (o dia a dia: Financeiro, Notas de entrada e Vendas) e Gestão (Resultado, Dívidas e contratos, Compras e custos, Pessoas e Importar planilha). Todas as telas de antes continuam disponíveis.' },
    { id:'2026-10-14-botoes-topo', versao:'4.0', data:'14/10/2026',
      titulo:'Assuntos de cada módulo em botões',
      texto:'Ao abrir um módulo, os assuntos dele aparecem como botões no alto da tela. Por exemplo, em Financeiro: A pagar, A receber, Caixa e bancos e Contas pagas. A tela agora fica aberta onde você clicou e não volta sozinha para o painel.' },
    { id:'2026-10-14-linha-clicavel', versao:'4.0', data:'14/10/2026',
      titulo:'Clique na linha para abrir',
      texto:'Em A pagar, A receber, Vencidos, Contas pagas, Contratos, Cheques e no extrato do dia (Fechamento de caixa), basta clicar na linha para ver os detalhes ou editar. Para dar baixa, abra a linha e use o botão Pagar ou Receber.' },
    { id:'2026-10-14-ajuda-interrogacao', versao:'4.0', data:'14/10/2026',
      titulo:'Explicações no ícone “?”',
      texto:'Os textos explicativos dos cartões foram para um ícone “?” ao lado do título. Passe o mouse (ou toque, no celular) para ler. Os valores continuam à vista.' },
    { id:'2026-10-14-pdv-datas', versao:'4.0', data:'14/10/2026',
      titulo:'PDV: escolha as datas',
      texto:'No PDV, o seletor de período foi retirado. Use apenas os campos De e Até e clique em Aplicar.' },
    { id:'2026-10-14-dav-baixa-lote', versao:'4.0', data:'14/10/2026',
      titulo:'DAV: dar baixa em vários pedidos de uma vez',
      texto:'Na tela DAV, filtre a coluna Situação (Vencidos, Pagos ou A vencer), marque os pedidos desejados e clique em “Dar baixa nos selecionados”.' },
    { id:'2026-10-14-notas-entrada', versao:'4.0', data:'14/10/2026',
      titulo:'Notas de entrada',
      texto:'Veja as notas fiscais emitidas contra a empresa, confirme o recebimento e autorize o lançamento no A pagar, que já vem preenchido para você conferir.' }
  ];

  var memVistas = {};   // se o navegador não deixar gravar, vale ao menos até recarregar a página
  function usuarioId(){
    try{ if(typeof USUARIO !== 'undefined' && USUARIO) return String(USUARIO.id || USUARIO.email || 'u'); }catch(e){}
    return null;
  }
  function chave(){ var u = usuarioId(); return u ? 'portalNovidadesVistas:' + u : null; }
  function lerVistas(){
    var k = chave(); if(!k) return null;
    var v = memVistas[k] || [];
    try{ var raw = localStorage.getItem(k); if(raw){ var a = JSON.parse(raw); if(Array.isArray(a)) v = v.concat(a); } }catch(e){}
    return v;
  }
  function gravarVistas(ids){
    var k = chave(); if(!k) return;
    memVistas[k] = ids;
    try{ localStorage.setItem(k, JSON.stringify(ids)); }catch(e){}
  }
  function naoVistas(){
    var v = lerVistas(); if(v === null) return [];
    return NOVIDADES.filter(function(n){ return v.indexOf(n.id) === -1; });
  }
  function marcarTodasVistas(){
    var v = lerVistas(); if(v === null) return;
    NOVIDADES.forEach(function(n){ if(v.indexOf(n.id) === -1) v.push(n.id); });
    gravarVistas(v);
  }

  // ---------- estilo ----------
  var st = document.createElement('style');
  st.textContent =
    '.nav-ver{display:flex; align-items:center; justify-content:space-between; gap:8px; margin:10px -4px 0; padding:6px 0 14px;}' +
    '.nav-ver .nav-versao{font-size:11px; color:var(--nav-ink-soft); white-space:nowrap;}' +
    '.nav-novidades{appearance:none; display:inline-flex; align-items:center; gap:6px; background:transparent; border:1px solid var(--nav-line); border-radius:999px; padding:5px 10px; white-space:nowrap; color:var(--nav-ink); font-family:inherit; font-size:11px; font-weight:600; line-height:1; cursor:pointer; transition:background-color .15s ease, border-color .15s ease;}' +
    '.nav-novidades:hover{background:var(--nav-hover); border-color:var(--nav-accent);}' +
    '.nav-novidades:focus-visible{outline:2px solid var(--nav-accent); outline-offset:2px;}' +
    '.nav-novidades .nov-n{display:none; min-width:16px; padding:2px 5px; border-radius:9px; background:var(--nav-accent); color:var(--nav-bg); font-size:10px; font-weight:700; text-align:center;}' +
    '.nav-novidades.tem-novas .nov-n{display:inline-block;}' +
    '#novidadesFundo{position:fixed; inset:0; z-index:90; display:none; align-items:center; justify-content:center; padding:16px; background:rgba(20,16,18,.48);}' +
    '#novidadesFundo.aberto{display:flex;}' +
    '#novidadesCaixa{width:100%; max-width:560px; max-height:min(84vh,720px); display:flex; flex-direction:column; background:var(--surface); color:var(--ink); border:1px solid var(--border); border-radius:16px; box-shadow:0 24px 70px rgba(0,0,0,.35);}' +
    '#novidadesCaixa header{display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:20px 22px 12px;}' +
    '#novidadesCaixa h2{margin:0; font-size:19px; line-height:1.25;}' +
    '#novidadesCaixa header p{margin:4px 0 0; font-size:12px; color:var(--ink-soft);}' +
    '#novidadesCaixa .nov-x{appearance:none; flex:none; width:32px; height:32px; border-radius:50%; border:1px solid var(--border); background:transparent; color:var(--ink-soft); font-size:15px; cursor:pointer;}' +
    '#novidadesCaixa .nov-x:hover{background:var(--gold-wash); color:var(--ink);}' +
    '#novidadesCaixa .nov-lista{overflow:auto; padding:4px 22px 8px; display:flex; flex-direction:column; gap:10px;}' +
    '#novidadesCaixa .nov-item{border:1px solid var(--border); border-left:3px solid var(--gold); border-radius:10px; padding:12px 14px; background:var(--paper-2, transparent);}' +
    '#novidadesCaixa .nov-item h3{margin:0 0 4px; font-size:14px;}' +
    '#novidadesCaixa .nov-item p{margin:0; font-size:13px; line-height:1.5; color:var(--ink-soft);}' +
    '#novidadesCaixa .nov-meta{font-size:10.5px; letter-spacing:.6px; text-transform:uppercase; color:var(--ink-faint); margin-bottom:4px;}' +
    '#novidadesCaixa .nov-vazio{padding:26px 8px; text-align:center; font-size:13.5px; color:var(--ink-soft); line-height:1.6;}' +
    '#novidadesCaixa footer{padding:12px 22px 18px; display:flex; justify-content:flex-end;}' +
    '@media print{ #novidadesFundo{display:none !important;} }';
  document.head.appendChild(st);

  // ---------- botão no rodapé do menu ----------
  var botao = null, verEl = null;
  function montarRodape(){
    var rodape = document.querySelector('#navLateral .nav-rodape');
    if(!rodape || document.getElementById('navNovidades')) return;
    var linha = document.createElement('div'); linha.className = 'nav-ver';
    verEl = document.createElement('span'); verEl.className = 'nav-versao'; verEl.textContent = 'v' + PORTAL_VERSAO; verEl.title = 'Versão ' + PORTAL_VERSAO; verEl.setAttribute('aria-label', 'Versão ' + PORTAL_VERSAO);
    botao = document.createElement('button'); botao.type = 'button'; botao.id = 'navNovidades'; botao.className = 'nav-novidades';
    botao.innerHTML = '<span>Novidades do sistema</span><span class="nov-n" aria-hidden="true"></span>';
    botao.addEventListener('click', abrir);
    linha.appendChild(verEl); linha.appendChild(botao);
    rodape.appendChild(linha);
    atualizarSelo();
  }
  function atualizarSelo(){
    if(!botao) return;
    var n = naoVistas().length;
    var s = botao.querySelector('.nov-n');
    s.textContent = n > 9 ? '9+' : String(n);
    botao.classList.toggle('tem-novas', n > 0);
    botao.setAttribute('aria-label', n > 0 ? 'Novidades do sistema: ' + n + (n === 1 ? ' nova' : ' novas') : 'Novidades do sistema: nenhuma nova');
  }

  // ---------- janela ----------
  var fundo = null, caixa = null, ultimoFoco = null;
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function montarJanela(){
    fundo = document.createElement('div'); fundo.id = 'novidadesFundo';
    fundo.innerHTML = '<div id="novidadesCaixa" role="dialog" aria-modal="true" aria-labelledby="novidadesTitulo" tabindex="-1">' +
      '<header><div><h2 id="novidadesTitulo">Novidades do sistema</h2><p id="novidadesSub"></p></div><button type="button" class="nov-x" aria-label="Fechar">✕</button></header>' +
      '<div class="nov-lista" id="novidadesLista"></div>' +
      '<footer><button type="button" class="btn gold" id="novidadesOk">Entendi</button></footer></div>';
    document.body.appendChild(fundo);
    caixa = fundo.firstChild;
    fundo.addEventListener('mousedown', function(e){ if(e.target === fundo) fechar(); });
    fundo.querySelector('.nov-x').addEventListener('click', fechar);
    fundo.querySelector('#novidadesOk').addEventListener('click', fechar);
    document.addEventListener('keydown', function(e){
      if(!fundo.classList.contains('aberto')) return;
      if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); fechar(); return; }
      if(e.key === 'Tab'){ // mantém o foco dentro da janela
        var f = Array.prototype.slice.call(caixa.querySelectorAll('button')).filter(function(b){ return b.offsetParent !== null; });
        if(!f.length) return;
        var i = f.indexOf(document.activeElement);
        if(e.shiftKey && (i <= 0)){ f[f.length - 1].focus(); e.preventDefault(); }
        else if(!e.shiftKey && (i === -1 || i === f.length - 1)){ f[0].focus(); e.preventDefault(); }
      }
    }, true);
  }
  function abrir(){
    if(!fundo) montarJanela();
    var novas = naoVistas();
    var lista = document.getElementById('novidadesLista');
    document.getElementById('novidadesSub').textContent = novas.length
      ? (novas.length === 1 ? '1 novidade que você ainda não viu' : novas.length + ' novidades que você ainda não viu') + ' · Versão ' + PORTAL_VERSAO
      : 'Versão ' + PORTAL_VERSAO;
    lista.innerHTML = novas.length ? novas.map(function(n){
      return '<div class="nov-item"><div class="nov-meta">Versão ' + esc(n.versao) + ' · ' + esc(n.data) + '</div><h3>' + esc(n.titulo) + '</h3><p>' + esc(n.texto) + '</p></div>';
    }).join('') : '<div class="nov-vazio">Você já viu todas as novidades.<br>Quando houver algo novo no sistema, aparece aqui.</div>';
    ultimoFoco = document.activeElement;
    // no celular o menu é uma gaveta: fecha antes de mostrar a janela
    if(document.body.classList.contains('nav-aberto')){ var t = document.getElementById('navToggle'); if(t) t.click(); }
    fundo.classList.add('aberto');
    try{ caixa.focus({preventScroll:true}); }catch(e){}
    lista.scrollTop = 0;
    marcarTodasVistas(); atualizarSelo();     // abriu = viu (a lista na tela continua até fechar)
  }
  function fechar(){
    if(!fundo) return;
    fundo.classList.remove('aberto');
    var alvo = (ultimoFoco && document.contains(ultimoFoco) && ultimoFoco.offsetParent !== null) ? ultimoFoco : botao;
    try{ if(alvo) alvo.focus(); }catch(e){}
  }

  // ---------- liga ----------
  function iniciar(){
    montarRodape();
    // o usuário só existe depois do login: atualiza o selo quando ele chegar (sem mexer no código do login)
    if(typeof window.setUsuario === 'function' && !window.setUsuario.__novidades){
      var orig = window.setUsuario;
      window.setUsuario = function(){ var r = orig.apply(this, arguments); try{ atualizarSelo(); }catch(e){} return r; };
      window.setUsuario.__novidades = true;
    }
    atualizarSelo();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

  window.__novidadesDiagnostico = function(){ return { versao:PORTAL_VERSAO, total:NOVIDADES.length, naoVistas:naoVistas().map(function(n){ return n.id; }) }; };
})();

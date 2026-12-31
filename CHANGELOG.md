# Changelog

## 3.6.0
- Calendário, visão de semana: cada dia mostra só os gastos que cabem na tela, sem rolagem, e "+ x gastos" logo abaixo da lista diz quantos faltam. Com o mouse em cima, o botão de novo gasto aparece nesse lugar, como no mês.

## 3.5.1
- Abastecimentos: o gráfico de Consumo deixou de mostrar a linha tracejada da média do período; fica só a média móvel.

## 3.5.0
- Abastecimentos: os gráficos de Consumo e de Gasto por mês ganharam a linha da média móvel exponencial (alfa 0,3), calculada sobre todo o histórico. Ao passar o mouse num ponto ou numa barra, o balão mostra também a média naquele ponto.

## 3.4.0
- Precisa da API de abastecimentos 1.1.0 no ar: o nginx encaminha `/api/abastecimentos/` para ela (`ABASTECIMENTOS_URL`) e não sobe sem o serviço.
- Novo app Abastecimentos na central: registra data, km, litros e preço de gasolina e álcool por carro.
- Abastecimentos: a tela tem um resumo (consumo recente, custo por km, gasto no mês e álcool no tanque), gráficos de consumo, gasto por mês, preço do litro e álcool no tanque (um ponto por abastecimento, ligados por uma linha fina; o gasto por mês em barras), e a lista dos abastecimentos, tudo no período escolhido (6 meses, 12 meses ou tudo).
- Abastecimentos: a lista mostra só data, km rodados, litros, total e km/L. O resto aparece ao escolher um abastecimento: num painel ao lado no computador, numa gaveta no celular.
- Abastecimentos: ao lado de "Álcool no tanque", no resumo e no detalhe, um "i" abre a conta daquela porcentagem: o que sobrou no tanque, o álcool abastecido e o álcool que veio na gasolina.
- Abastecimentos: os carros ficam em Configurações > Carros, e o formulário já traz os preços do último abastecimento.
- Abastecimentos: Configurações > Dados e backup baixa um CSV com todos os abastecimentos do carro, nas mesmas colunas da planilha.
- Abastecimentos no computador: mesma base dos Gastos. Barra lateral com "Configurações" e "Voltar ao Fab.io" no pé, e as Configurações em página, com as subtelas na barra lateral, em vez de gaveta.
- A barra lateral passou a receber as seções de cada app, sem mudar nada nos Gastos.

## 3.3.0
- Precisa da API dos gastos 2.13.0.
- Correção: ao editar um gasto à vista no crédito, dá para escolher "Parcelado". O gasto vira a primeira parcela da compra.

## 3.2.0
- Barra lateral dos gastos: "Configurações" e "Voltar ao Fab.io" ficam no pé da barra, nessa ordem, e o ícone do Fab.io virou uma casinha.
- Ícones novos: seta circular nos Recorrentes e recibo nas Faturas, na barra lateral e na barra do celular.

## 3.1.0
- Calendário: os gastos recorrentes têm a ponta direita em seta, nas visões de mês, semana e dia, para diferenciar dos planejados uma única vez. Com o back dos gastos 2.12.0, os já lançados ou vinculados a um recorrente também, e ganham a tag "Recorrente" na visão de dia.

## 3.0.1
- Correção: o calendário não mostra mais os totais do mês e do ano. Eles somavam pela data da compra, sem considerar a fatura.

## 3.0.0
- Precisa da API dos gastos 2.11.0.
- Totais: os meses aparecem em um gráfico de barras, com o realizado e o planejado de cada um.
- Faturas: os gastos não realizados têm borda tracejada, e a parte planejada das barras do gráfico ficou mais escura.

## 2.29.0
- Precisa da API dos gastos 2.10.0.
- Computador: barra lateral no lugar da barra de controles. Mostra só os ícones, com o nome e as subtelas ao passar o mouse, e expande pelo botão de menu.
- Calendário: nova tela principal dos gastos no computador, no lugar da lista, com visões de ano, mês, semana e dia em um baralho de cards. Tem a fatura aberta no topo, a distância até hoje na aba de cada card e o botão "Hoje". Dias com planejado de hoje ou atrasado ficam amarelados. No celular, a lista continua sendo a tela principal.
- Totais: nova tela no computador, com faturas abertas, totais por método e por categoria, a lista dos gastos do mês com busca, período e seleção, e a previsão embaixo.
- Recorrentes: a tela de planejamento passa a ter só os recorrentes e o botão "Novo recorrente". O contador de pendências vai para o Calendário no menu lateral e para Gastos na barra do celular.
- Planejar um gasto sem data em um mês, com qualquer método de pagamento, pelo botão "Sem data" da visão de mês.
- Criar e editar: o cadastro abre em uma janela central no computador, um botão alterna entre realizado e planejado, e os erros aparecem ao lado do nome do campo, sem deslocar a tela.
- Cards de gasto: todos com a mesma altura quando fechados e, no computador, com categoria, instituição e tipo de pagamento em um bloco à esquerda. Sai a etiqueta "Automático".
- Faturas: em duas colunas no computador, com o gráfico mais alto e a parte planejada no mês em destaque.
- Configurações: viram uma página no computador, com tema e tamanho da fonte em lista. No celular continuam na gaveta.
- O aviso de sem conexão segue o back da tela aberta: o dos alongamentos fora do ar não bloqueia mais os gastos, e vice-versa.

## 2.28.0
- Gavetas (em todos os apps): com o conteúdo já no topo, arrastar para baixo em qualquer ponto da gaveta funciona como puxar a barrinha e fecha ou baixa a gaveta. Com o conteúdo já no fim, arrastar para cima a expande. Só vale se o arrasto começar com a rolagem já no limite: quem rola até o topo e continua puxando precisa soltar e arrastar de novo.
- Correção: no alongamentos, arrastar o dedo sobre o cronômetro não rola mais a lista de trás.

## 2.27.0
- Alongamentos: o tempo total da rotina aparece como "aprox. 12 min", na tela da rotina e na lista de rotinas. Com o back do alongamentos 1.3.0, os exercícios por repetições entram na conta (3 s por repetição).

## 2.26.0
- Faturas: o card da fatura não mostra mais o status ("Aberta", "Fechada"). As datas de fechamento e vencimento foram para a direita do card, uma embaixo da outra, com o mês em três letras maiúsculas e o dia grande embaixo, como uma folhinha de calendário.

## 2.25.0
- Gastos em tela larga (a partir de 1440 px): a fatura aberta e os totais ficam juntos na coluna da esquerda, e a da direita vira um card de filtros com a busca por nome, os métodos de pagamento e as categorias. Nessa largura, a busca e a barrinha de filtros ativos saem do topo da lista. O total dos filtrados e dos selecionados continua no card de totais.
- O botão de filtros ao lado da busca agora tem o ícone de funil.

## 2.24.0
- **Precisa do back do gastos 2.9.0 publicado antes.**
- Planejamento: nenhum recorrente é lançado sozinho. Toda data vai para "Precisa de você", e o interruptor "Lançar automaticamente" saiu do formulário. Os gastos já lançados sozinhos continuam com a etiqueta "Automático".
- Calendário: no lugar das setas, rolagem vertical contínua, com o nome do mês fixo no topo. Abre no mês da data escolhida e não mostra mais os dias dos meses vizinhos.
- Lista de gastos e Planejar: botão + na ponta direita de cada dia, que abre o novo gasto ou o planejamento com aquela data preenchida.
- Correção: na aba Recorrentes, "Precisa de você" mostrava também os gastos "uma vez" atrasados, e o número não batia com o da aba. Agora mostra só os recorrentes.

## 2.23.0
- Alongamentos: o cronômetro ficou maior, com cerca de 17% da altura da tela. O tempo aparece grande, numa fonte mais fina, e os botões têm texto ("Zerar" e "Iniciar", "Pausar" ou "Continuar") em vez de ícones.
- Correção: com uma gaveta aberta, arrastar fora da barrinha não rola mais a tela de trás. Vale para todas as gavetas.

## 2.22.1
- Correção: no celular, o botão de filtros ao lado da busca ficava fino. Agora é sempre redondo.

## 2.22.0
- Gastos: botão de filtros ao lado da busca. Ele abre uma gaveta com os métodos de pagamento e as categorias, cada seção com a própria busca e as opções em rolagem lateral. O botão mostra quantos filtros estão ativos.
- Gastos: nova opção "Selecionar" nos três pontos de cada gasto. Com um gasto selecionado, todos os cards ganham a bolinha para marcar. O total dos selecionados aparece no painel de totais e, em telas finas, no mini card de total.

## 2.21.0
- Gastos: o botão de criar saiu da barra inferior e virou o botão "Novo gasto", logo abaixo da busca e dos filtros.
- O card de criar ficou só com o gasto. Planejar continua pela página de planejamento, e método e instituição pelas Configurações.
- Os grupos de gastos (aplicar vários gastos de uma vez) foram removidos. O agrupamento dos recorrentes no planejamento continua.
- Parcelas: no lugar do rolo, um seletor "À vista | Parcelado" com 2x, 3x, 4x, 5x, 6x, 10x, 12x e "Outro" para qualquer número.
- Em todas as gavetas, o botão "Salvar" fica flutuando no rodapé do card, com texto no lugar do ✓.
- As gavetas abrem ocupando 75% da tela, em vez da metade.

## 2.20.1
- Correção: no número de parcelas, a rodinha do mouse anda uma parcela por vez (antes pulava de 2 em 2) e dá para arrastar o rolo com o mouse.
- Correção: no app instalado do iPhone, com o teclado aberto num card flutuante, não aparece mais o conteúdo de trás entre o card e a barra do teclado.
- O botão de salvar ao criar ou editar ficou um pouco maior.

## 2.20.0
- Rotina dos alongamentos: o topo não tem mais o degradê na cor da rotina e fica no fundo do app, igual à barra de status do iPhone, que o Safari e o app instalado deixam escura. A barra compacta que aparece ao rolar também.
- Correção: no "Editar lista" da rotina, arrastar um item perto da borda volta a rolar a lista sozinho.
- Limpeza interna: formulários com o mesmo envio, escolha de foto e arrastar para reordenar compartilhados, DTOs separados das chamadas HTTP e mais testes, com cobertura (`ng test --coverage`). Sem mudança nas outras telas.

## 2.19.0
- Gastos: ao criar ou editar um gasto, o botão de salvar fica sempre visível no topo da gaveta, redondo e com um ✓, por cima do degradê ao rolar.
- O seletor do que criar (Gasto, Planejar, Grupo, Método, Instituição) rola junto com o conteúdo e sai de vista ao rolar para cima.

## 2.18.0
- Precisa da API dos alongamentos 1.2.0.
- Gastos offline: ao abrir o app online, a fatura aberta de cada cartão também fica salva.
- Rotina no estilo Spotify: capa com degradê que encolhe ao rolar, barra compacta no topo e botões flutuantes "Adicionar", "Nome e foto" e "Editar lista". Cada um abre uma gaveta.
- Capa da rotina com foto ou ícone, também na lista de rotinas. Novo ícone "Alongamento" (o bonequinho padrão).
- Editar lista: arrastar pela alça para reordenar, editar ou tirar cada item, e desfazer, refazer, cancelar ou salvar no topo.
- Card do exercício: "Editar" muda foto, nome e descrição só para você, em todas as rotinas (com "Foto original" para voltar), e a medida, os lados e a meta só nesta rotina.
- Catálogo em linhas como a rotina, com filtros, e adicionar à rotina pela gaveta.
- Timer no formato mini player acima da barra, com centésimos e efeito de toque. Ao abrir o card de um exercício, a gaveta sobe e leva o timer junto.
- Cada aba dos alongamentos lembra a última tela, o scroll e os filtros.
- Gavetas em todos os apps: abrem na metade da tela, expandem ao tocar fora dos botões e, abertas por inteiro, param um pouco abaixo do topo para dar para fechar tocando fora. O degradê do topo ao rolar não cria mais faixa escura sobre fotos.
- Barras de controle menores e do mesmo tamanho em todos os apps. "Voltar ao Fab.io" fica nas Configurações.
- Correção: a barra de controles sumia depois de voltar à central e não voltava ao entrar num app.
- Desktop: barra de rolagem própria, flutuante, sem fundo e sem setas.

## 2.17.0
- Offline nos alongamentos: ao abrir o app online (em qualquer tela, inclusive a central), ele salva as rotinas, o catálogo e as fotos dos alongamentos das rotinas. Sem conexão, as rotinas abrem mesmo que a tela não tenha sido aberta antes. Criar ou editar continua precisando do servidor.

## 2.16.0
- Gastos: um planejado só uma vez passa a precisar de atenção já no dia dele, como os recorrentes. Ele conta no número do ícone e aparece listado em "Precisa de você", junto dos recorrentes e na ordem das datas (antes só contava depois que o dia passava, e nunca aparecia na lista).
- O card do planejado do dia ganha a etiqueta "É hoje", com a borda de atenção, igual ao recorrente.

## 2.15.0
- Catálogo dos alongamentos: arrastar o card para a direita edita e para a esquerda adiciona a uma rotina, com o mesmo arco da rotina. O botão "Adicionar à rotina" no card faz o mesmo.
- Adicionar a uma rotina abre um painel com as rotinas (as que já têm o alongamento aparecem como "Já está"). Ao escolher, a linha confirma com "Adicionado" e o painel fecha sozinho. No fim, "Nova rotina" cria a rotina já com o alongamento.
- O formulário de nova rotina é o mesmo na tela de Rotinas e no painel.

## 2.14.0
- Alongamentos em produção: o nginx encaminha `/api/alongamentos` para o `alongamentos-api` (`ALONGAMENTOS_URL`, padrão `http://alongamentos-api:8080`). O cartão da central deixa de abrir com erro.
- Barra de controles própria dos alongamentos (Rotinas, Catálogo e Configurações) com o cronômetro acima dela. Nova rotina fica só na tela de rotinas.
- Configurações também nos alongamentos, com Aparência e Sobre (versões do front e da API).
- Cronômetro com milissegundos e cores por estado: Iniciar verde, Pausar âmbar e Zerar vermelho. O tempo fica verde rodando e âmbar pausado.
- A meta na rotina escolhe a medida: tempo (alongamento) ou repetições (mobilidade).
- Na rotina, arrastar o card para a direita edita a meta e para a esquerda marca como feito. Os feitos vão para o fim da lista e o progresso fica salvo no aparelho, com o botão "Limpar realizados". O card gira em arco ao arrastar, com um selo que enche um anel até o ponto de confirmar.

## 2.13.0
- Offline: o Gastos funciona mesmo quando o servidor não responde, por exemplo com o PC desligado e o celular com internet. As leituras desistem depois de 5 segundos e mostram a última cópia salva. Enquanto estiver offline, as telas abrem direto da cópia, e o app volta sozinho quando o servidor responde.
- Ao abrir o app online, ele salva o planejamento inteiro (planejados, recorrentes, pendentes e os 12 meses da previsão) e a primeira página de gastos (os 50 mais recentes), mesmo sem abrir essas telas.
- Correção: os pendentes do planejamento não apareciam offline no dia seguinte, porque a cópia salva dependia da data de hoje.
- Novo app Alongamentos em /alongamentos, com cartão na central. Precisa do back `alongamentos-backend`, que entrou em produção na 2.14.0.
- Rotinas: lista com o tempo estimado de cada uma, abrindo direto quando só existe uma. Na rotina, cada alongamento aparece com imagem, descrição, lados e meta, e dá para mudar a meta só naquela rotina, tirar da rotina, adicionar do catálogo ou excluir a rotina.
- Catálogo com busca e filtro por área do corpo. Editar um alongamento vale só para você, e dá para voltar ao original.
- Cronômetro flutuante com Iniciar/Pausar e Zerar.

## 2.12.0
- O app passa a se chamar Fab.io, com um ícone novo. No iPhone, remova o app da tela inicial e instale de novo para ver o nome e o ícone.
- Abrir o app leva à central, com um cartão para cada app. Por enquanto só o Gastos, que mostra quantos itens o planejamento tem para resolver.
- O Gastos fica em /gastos, com Planejamento e Faturas em /gastos/planejamento e /gastos/faturas. Os endereços antigos continuam funcionando. O botão "‹ Fab.io" no topo volta para a central.

## 2.11.0
- Em Gasto e em Planejar, o nome fica acima do valor, com letra maior.
- O número de parcelas fica ao lado do valor ("R$ 300,00 em 3 vezes"), num rolo como o do relógio do iPhone, com o valor de cada parcela logo abaixo. Funciona com toque, roda do mouse, setas e clique.
- Correção: dentro das abas, a roda do mouse para cima não rolava elementos roláveis quando a aba estava no topo.
- O cache offline guarda só as contas que você ainda acessa e é apagado se outra pessoa entrar no mesmo aparelho.

## 2.10.0
- A visão Recorrentes do Planejamento tem um filtro de Ativos e Finalizados, com a quantidade de cada um. Começa só com os ativos, e dá para marcar os dois. "Precisa de você" não é filtrado. O cartão de um recorrente sem próximas datas mostra "Finalizado" em vez de "Encerrado".
- Na Previsão, os gastos de cada tipo aparecem num bloco com a cor da legenda, com os cartões um pouco mais estreitos.
- Quando falta espaço no cartão, o valor vai para baixo do nome.

## 2.9.0
- Precisa da API 2.7.0.
- Os cartões de gastos e de recorrentes usam o mesmo componente, com as mesmas opções ao arrastar e no menu. Arrastar até o fim aciona a primeira opção daquele lado.
  - Gasto: Editar, Copiar e, se planejado, Realizar; do outro lado, Excluir.
  - Recorrente numa data: Confirmar ou Lançar (abre o valor antes de lançar), Já lancei e Editar; do outro lado, Pular.
  - Recorrente inteiro: Editar e Copiar; do outro lado, Excluir.
  - Grupo, na aba Criar: Aplicar, Repetir e Editar; do outro lado, Excluir.
- Pular uma data agora pede confirmação.
- Copiar um recorrente abre um novo já preenchido, pedindo a data de início.
- Planejados tem as visões Por data, Recorrentes (por grupo) e Uma vez. Só os recorrentes podem ter grupo.
- Um gasto planejado cujo dia já passou tem borda tracejada e a etiqueta "Atrasado". Ele conta no número do ícone, mas não aparece em "Precisa de você", que continua só com recorrentes. Os seletores do Planejamento também mostram quantos itens precisam de atenção.
- Em Faturas, cada mês do seletor tem uma barra com o total planejado da fatura, proporcional à maior fatura do cartão.
- Correção: em telas estreitas com letra grande, os valores do topo do Planejamento passavam da largura da tela.

## 2.8.1
- Correção: Faturas e a fatura aberta em Gastos agora somam os recorrentes previstos no total planejado, com `~` quando há valor estimado.
- Em Faturas, os recorrentes aparecem numa seção própria, com as mesmas ações do Planejamento, e entram na busca, nas categorias e na soma dos selecionados.

## 2.8.0
- Precisa da API 2.6.0.
- Gastos planejados são criados só em Planejar, que agora abre em "Uma vez" e, no crédito, aceita parcelas, mês da fatura e gasto sem data. A aba Gasto cria só realizados. Ao editar ou copiar um gasto, ainda dá para escolher entre Realizado e Planejado.
- Apagar um gasto lançado por um recorrente deixa a data pendente em vez de pulada, e o Planejamento e o número no ícone são atualizados na hora.
- Planejados por data tem o visual da tela de Gastos, com separação por mês e dia, linha do tempo e o total de cada mês. Os recorrentes usam os mesmos cartões, com as ações no menu e ao arrastar. Os que precisam de você têm borda tracejada e botões no próprio cartão.
- Planejados por grupo começa com as seções fechadas, e "Precisa de você" aparece como um grupo, abaixo do seletor. O seletor não muda mais de lugar ao trocar de visão.
- Previsão: cada mês abre em Realizado, Parcelas, Planejado e Recorrente, com os gastos e recorrentes de cada seção. Dá para usar as ações dos cartões e selecionar itens para somar, até de meses diferentes.
- Data e Mês da fatura, ou a data inicial e o fim dos recorrentes, ficam lado a lado quando há espaço. O campo aberto se junta ao calendário, e só um calendário fica aberto por vez. As datas aparecem em formato curto, como "1 dez 2026".
- As abas do botão + ocupam toda a largura.

## 2.7.0
- Precisa da API 2.5.0.
- Planejamento reúne em Planejados os gastos únicos e os recorrentes, por data (com o total de cada mês e os recorrentes dos próximos 12 meses) ou por grupo. O topo mostra o total dos próximos 30 dias e o custo mensal dos recorrentes. `/gastos/planejados` agora leva ao Planejamento, onde a busca e os filtros da tela de Gastos não se aplicam.
- Grupos com nome livre para organizar gastos planejados avulsos e recorrentes, com o total por mês e o total dos gastos únicos.
- Planejar (antes Recorrente) cria gastos que acontecem uma vez ou se repetem por semana, mês ou ano. O semanal aceita vários dias, como quarta e sábado, ou segunda a sexta a cada 3 semanas, e avisa quando a primeira vez cai em outra data.
- Tornar um grupo planejado recorrente permite escolher a repetição e os dias, e mantém o nome do grupo no Planejamento.
- Os cards de recorrentes mostram a descrição, os dias da semana e a data de fim. A Previsão mostra as descrições e também lista os gastos planejados uma vez.
- A tela de Gastos mostra só os realizados, com a busca por nome sempre visível no lugar do seletor e do botão de busca.
- Mais contraste no ícone de "Outra cor" no cadastro de instituição, e avisos do Sonar resolvidos.

## 2.6.0
- Precisa da API 2.4.0.
- Planejamento, nova tela na barra, com Recorrentes e Previsão. Um número no ícone mostra quantos recorrentes esperam uma ação.
- Recorrentes semanais, mensais ou anuais: os de valor fixo podem ser lançados automaticamente, e os estimados pedem para confirmar o valor. Cada data pode ser lançada, pulada ou ligada a um gasto já lançado. A tela mostra o custo por mês e por ano, as datas pendentes, os próximos 30 dias, o histórico e os aumentos de preço. Também dá para ligar gastos antigos ao histórico.
- Sugestões de recorrentes pelo histórico, que só são criadas se você adicionar, e botão para tornar um grupo planejado recorrente. O botão + ganhou a aba Recorrente.
- Previsão dos próximos 12 meses, com parcelas, planejados e recorrentes, o total, a média, o mês mais alto e destaque para os gastos anuais. O `~` indica que há valores estimados.
- Gastos lançados automaticamente aparecem com a etiqueta "Automático".
- Fatura aberta sempre à vista na tela de Gastos: no celular, ao lado do total do mês; no computador, acima dos totais ou, em telas grandes, numa coluna à esquerda, no lugar da fatura do mês. No celular e nas telas menores, o botão também mostra em quantos dias ela fecha.
- No dia do fechamento, a fatura aberta já é a próxima, como na API.
- Configurações em um único painel, com telas que deslizam e botão voltar. Inclui Métodos de pagamento, que saiu da barra, e Instituições (criar, editar e excluir), e pergunta antes de descartar o que não foi salvo.
- Faturas com mais de 200 gastos realizados ou planejados agora aparecem completas.
- Refatoração interna: seções, filtros e seleção da tela de Faturas em componentes próprios, e campos de valor e categoria compartilhados entre os formulários.

## 2.5.2
- Painéis (Configurações, Criar, Totais e edição): ao rolar, o conteúdo some aos poucos no topo em vez de ser cortado, abaixo da alça ou do cabeçalho fixo. A alça não aparece mais com contorno ao abrir; pelo teclado, o contorno continua.
- App instalado no iPhone: volta a barra de status que mantém o desfoque do iOS no topo, com os 12px a mais da 2.5.1 e uma faixa sempre escura atrás do relógio. Quem reinstalou o app com a 2.5.1 precisa remover o ícone e adicioná-lo de novo.
- Correção: a tela de Gastos não quebra mais quando a busca dos meses falha.
- Refatoração interna: lógica dos formulários, datas, valores, armazenamento e estilos repetidos em código compartilhado.

## 2.5.1
- App instalado no iPhone: o conteúdo fica 12px mais baixo, e a barra de status padrão com uma faixa sólida no topo busca evitar o desfoque do iOS sobre a barra de Gastos. Para a nova barra de status valer, é preciso remover o ícone e adicionar o app de novo à Tela de Início.

## 2.5.0
- Configurações mostram a versão do front que está rodando no aparelho e a versão do back.
- Inclui a correção da 2.4.1, que não chegou a ser publicada em produção.

## 2.4.1
- Correção no app instalado no iPhone: as páginas, a barra de Gastos, a barra lateral de rolagem e os painéis abertos por inteiro não ficam mais embaixo do relógio e da bateria. Uma faixa escura fixa atrás do relógio o mantém legível ao rolar e no tema claro.

## 2.4.0
- Precisa da API 2.3.0.
- O app pode ser instalado no celular e no computador (PWA), com ícone próprio. A instalação e o uso offline exigem HTTPS, como no endereço `.ts.net`.
- Leitura offline: sem conexão com o servidor, o app mostra os últimos dados vistos no aparelho e avisa quando foi a última atualização. Quando a conexão volta, ele se atualiza sozinho. Criar gastos fica bloqueado enquanto está offline.
- Configurações com a seção da conta: ID do usuário com botão de copiar, compartilhamento dos gastos com outras pessoas (só ver ou ver e editar) e troca entre a própria conta e as compartilhadas.
- Aviso no topo ao ver os gastos de outra pessoa; em conta só de leitura, o botão de criar fica bloqueado.

## 2.3.1
- Correção no Safari (iPhone, iPad e Mac): as abas Faturas e Métodos de pagamento não abriam porque a animação de troca de tela travava a página. Nesses navegadores a troca agora é direta, sem animação; no Chrome, Edge e Android continua igual.

## 2.3.0
- Arrastar o card de gasto para a direita mostra Editar, Copiar e, nos planejados, Realizar.
- Realizar um gasto planejado pede confirmação e mantém a data dele (ou usa a de hoje quando não tem data); numa compra parcelada, realiza a compra inteira. Também disponível no menu de ações do card.
- Fatura com as seções Parcelas, Planejados sem data, Planejados com data e Realizados começando recolhidas.
- Criar, editar, excluir ou realizar um gasto na fatura mantém a rolagem, as seções abertas e a fatura escolhida.

## 2.2.4
- Pipeline e Release com as actions do Docker nas versões que rodam em Node 24 (`setup-buildx-action@v4`, `login-action@v4`, `metadata-action@v6`, `build-push-action@v7`), sem o aviso de descontinuação do Node 20. Sem mudança no sistema.

## 2.2.3
- Correção do arredondamento dos seletores em grade (Tipo e Instituição, na criação de método de pagamento): o contorno agora usa a altura real das opções, ficando em pílula com uma linha e com os cantos acompanhando o destaque com duas.

## 2.2.2
- Seletores em grade (Tipo e Instituição, na criação de método de pagamento) arredondados como os demais: pílula com uma linha, cantos acompanhando as opções com duas.
- Opções do seletor de método de pagamento, botão "Baixar backup" e botões de texto ("Limpar", "Ver faturas", "Dividir igualmente") em formato de pílula.

## 2.2.1
- Modais e painéis só fecham quando o clique começa e termina fora deles; arrastar de dentro para fora (ou o contrário) não fecha mais.
- Botão de duplicar ao lado do de remover em cada gasto do grupo planejado; a cópia entra logo abaixo, já com o nome em foco.
- Caixas de texto arredondadas como os seletores.

## 2.2.0
- Grupos de gastos planejados na aba Grupo do botão Criar: criar, editar, excluir e aplicar grupos com vários gastos de uma vez.
- Aplicar um grupo lança os gastos planejados numa fatura (cartão e mês) ou numa data (qualquer método), com revisão antes: dá para desmarcar itens e ajustar o valor só naquele lançamento.
- Fatura com as seções Parcelas, Planejados sem data, Planejados com data (do mais antigo para o mais novo) e Realizados (do mais novo para o mais antigo), cada uma com a soma dos seus gastos ao lado do nome.
- Seleção de gastos na fatura, com um card flutuante acima da barra mostrando quantos estão selecionados e o total.
- Lista de categorias da fatura arrastável com o mouse; o seletor de situação (Todos, Realizados, Planejados) saiu.
- Card da fatura ao lado da lista de gastos com um resumo da fatura anterior e da próxima (mês, realizado e total planejado).
- No celular, as abas do card de criação mostram só o texto, para caberem as quatro.
- A versão aparece no log de inicialização do container; a Pipeline grava a tag na imagem.
- Requer o backend 2.2.0.

## 2.1.0
- Busca de gastos por nome pela lupa no cabeçalho da lista, sem diferenciar maiúsculas nem acentos; o nome buscado vira um filtro removível.
- Com filtros ativos, a lista mostra o total dos gastos filtrados no mês do topo, no painel e no card resumido.
- Em telas largas, a lista ganha uma coluna com a fatura do mês, começando pelo cartão mais usado.
- Fatura com os gastos agrupados em Parcelas, Planejados sem data e Com data (por dia), cada grupo recolhível.
- Fatura com filtros por nome, categoria e situação (realizado ou planejado) e total dos filtrados.
- Totais da fatura no formato do card de totais (realizado de realizado mais planejado), e os gastos da fatura deixam de repetir o método de pagamento.
- Copiar gasto pelo menu de ações: abre a criação preenchida, com a data vazia e o calendário aberto.
- Valor de cada parcela editável na criação e na edição de compras parceladas; o total passa a ser a soma das parcelas.
- Categoria sem o balão de sugestão do navegador: digitar filtra as categorias já usadas.
- No primeiro clique no valor, o cursor vai para o fim do número.
- Seletor de cor próprio para a instituição financeira, com quadrado de cor, barra de matiz e campo hex, além das cores prontas.
- Botão "Baixar backup" nas Configurações, que baixa um zip com um CSV por tabela.
- Corrigido: arrastar um método de pagamento com o mouse não solta mais sozinho.
- Requer o backend 2.1.0.

## 2.0.1
- Compras parceladas mostram "em Nx" à direita do valor na lista de gastos.
- Na fatura, a parcela aparece no fim do nome do gasto, como "2/10".

## 2.0.0
- **Interface refeita do zero**, pensada primeiro para o celular: navegação por uma barra flutuante (Gastos, Métodos de pagamento, Criar, Faturas e Configurações), com transições animadas entre as telas.
- Lista de gastos realizados e planejados com rolagem infinita, separada por mês e dia, com filtros por categoria e método de pagamento e totais do mês (painel lateral no computador, card resumido e gaveta no celular).
- Gastos planejados sem data aparecem no mês da fatura em que foram planejados.
- Métodos de pagamento como cartões empilhados: o mais usado fica no topo e os métodos são ordenados por tipo e frequência de uso, inclusive nos totais.
- Tela de faturas por cartão de crédito, com situação (aberta, fechada ou encerrada), datas de fechamento e vencimento, total lançado e planejado e os gastos de cada fatura.
- Criação de gastos (avulsos, parcelados e planejados), métodos de pagamento e instituições financeiras em um card com abas, com mês da fatura opcional, sugestão das categorias já usadas e prévia do cartão.
- Edição de gastos e métodos de pagamento pelo menu de ações ou arrastando o item para a direita; exclusão arrastando para a esquerda.
- Configurações de tema (sistema, claro ou escuro) e de tamanho de fonte.
- Seletores com indicador deslizante e seletor de datas próprio, no visual do app.
- Requer o backend 2.0.0.

## 1.1.1
- Primeira versão publicada como imagem Docker, servida pelo nginx, que também repassa `/api` para o back.
- Workflows Pipeline (imagem no GHCR) e Release (publica no prod), os dois disparados a partir de uma tag. Sem mudança na tela.

## 1.1.0
- Modais de criação e edição padronizados com os detalhes, com seleção de categorias e pagamentos por tags.
- Valores individuais das parcelas com validação da soma, prévia das faturas e recálculo automático na edição.
- Alteração do estado realizado/planejado para todas as parcelas da compra.
- Campos obrigatórios ou inválidos destacados; parcelamento limitado a cartões de crédito e até 1000 parcelas.
- Datas no formato brasileiro, com calendário e seletor de fatura integrados ao tema.
- Ajustes de tipografia, campos de texto expansíveis, botões de ação, hover e encaixe do apêndice de criação.

## 1.0.0
- Consulta e navegação dos gastos por mês e ano, com detalhes e filtros por categoria ou método de pagamento.
- Resumos de valores planejados e realizados por categoria e método de pagamento.
- Cadastro, edição e exclusão de gastos, incluindo compras parceladas e consulta de suas parcelas.
- Cadastro de métodos de pagamento: crédito, débito, Pix, boleto, DOC e TED.
- Alternância entre temas claro e escuro e indicação de indisponibilidade do servidor.

# Meus jobs

**Eu criei esse pwa pra ajudar um amigo da área de audiovisual, agora to deixando ele disponivel aqui pra quem precisar. Do "tá livre dia 20?" até o dinheiro na conta: cada diária num lugar só, no celular.**

<p align="center">
  <img src="docs/capa.png" width="480" alt="Meus jobs: tela inicial no tema claro e tela de financeiro no tema escuro">
</p>

---

## O problema

Quem trabalha como freelancer no audiovisual (assistente de câmera, operador, fotógrafo) não tem um chefe. Tem **várias produtoras**. Cada uma convoca de um jeito, por mensagem, e cada uma paga num prazo diferente. Entre a diária e o pagamento ainda tem o meio do caminho: esperar a produtora **liberar a nota**, emitir a NF, mandar e esperar mais algumas semanas.

Esse controle costumava ficar numa **planilha grande**, cheia de abas e fórmulas, aberta no computador. No set, com o celular na mão, não dá para saber na hora se o dia 20 está livre. E para descobrir que um pagamento **atrasou**, era preciso ir linha por linha até achar.

## A solução

**Meus jobs** é um app web feito para o celular, que usa a **planilha como banco de dados**. A planilha continua existindo e continua sendo do usuário. O app só mostra o que importa agora:

- o que tem **hoje** e nos próximos dias;
- o que está **esperando uma ação sua** (emitir nota, confirmar se vai ter nota, responder uma sondagem);
- o que já devia ter sido pago e **precisa ser cobrado**.

Ele roda no **Google Apps Script**, dentro da conta Google do próprio usuário: sem servidor, sem mensalidade, sem login extra. Cada job também vira um evento numa agenda **🎬 Jobs** do Google Calendar.

## Telas

<table>
  <tr>
    <td align="center"><img src="docs/jobs.png" width="240" alt="Tela inicial com a agenda dos próximos 3 dias, as sondagens e os avisos"><br><sub><b>Jobs</b>: agenda, sondagens e avisos</sub></td>
    <td align="center"><img src="docs/detalhe.png" width="240" alt="Detalhe de um job atrasado, com as etapas e o botão de copiar cobrança"><br><sub><b>Detalhe</b>: etapas e cobrança</sub></td>
    <td align="center"><img src="docs/novo-job.png" width="240" alt="Formulário de novo job preenchido a partir de uma mensagem colada"><br><sub><b>Novo job</b>: preenchido pela convocação</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/financeiro.png" width="240" alt="Financeiro com o recebido no mês, a meta, o que vai entrar e o prazo médio por produtora"><br><sub><b>Financeiro</b>: mês, meta e prazos</sub></td>
    <td align="center"><img src="docs/historico.png" width="240" alt="Histórico de jobs pagos e cancelados agrupados por mês"><br><sub><b>Histórico</b>: pagos e cancelados</sub></td>
    <td align="center"><img src="docs/jobs-escuro.png" width="240" alt="Tela inicial no tema escuro"><br><sub><b>Tema escuro</b>: segue o celular</sub></td>
  </tr>
</table>

<sub>Telas do modo demonstração. Produtoras, projetos e valores são fictícios.</sub>

## Principais funcionalidades

- 📅 **Agenda dos próximos 3 dias** logo na abertura: hoje, amanhã e depois, com o que está marcado ou "Livre". Também dá para ver por dia, semana e mês.
- 🔔 **Avisos**: o que está atrasado (em vermelho, com um botão que **copia a mensagem de cobrança**) e as notas que dependem de você (em violeta), cada um com a produtora, a data do job e a previsão de pagamento.
- ❔ **Sondagens** sempre no mesmo lugar, logo abaixo do dia, com os botões *Fechou* e *Não rolou*.
- 📋 **Colar convocação**: cole a mensagem da produtora e o formulário se preenche com data, produtora e valor.
- ⚠️ **Aviso de agenda ocupada** ao marcar um job num dia que já tem outro.
- 🧾 **Etapas do job** (convocado → liberado NF → nota gerada → pago), com o **texto da nota fiscal** pronto para copiar e um modelo por produtora.
- 💰 **Financeiro**: recebido no mês, meta, o que ainda vai entrar mês a mês e o **prazo médio de pagamento de cada produtora**.
- 🗂️ **Histórico** de jobs pagos e cancelados, com filtro por produtora e serviço.
- **Detalhes de set**: função, local, câmera, lentes e acessórios de cada job.
- **Reembolsos** (transporte, alimentação, extras), com a opção de entrar no valor da nota. O total em reais fica na coluna *TOTAL REEMBOLSOS* da planilha.
- **Resumo diário** por e-mail às 8h, com o que precisa de ação.
- **Privacidade na tela**: um botão esconde todos os valores, e os dados de cadastro (CNPJ, PIX, banco) ficam na conta Google do usuário, **fora da planilha**.

## Segurança

- **Só você usa o app.** O app é um link criado na sua conta Google. Na instalação, ele é publicado para "Só eu", e o Google bloqueia qualquer outra pessoa. Se mesmo assim ele for publicado por engano como "Qualquer pessoa" e o link circular, o app confere a conta de quem abriu e mostra apenas "Sem permissão". Seus valores, sua agenda e seu PIX continuam só com você.
- **Texto colado não vira fórmula.** Convocações vêm de fora, por mensagem. Um campo que comece com `=`, `+`, `-` ou `@` é gravado como texto, e não como fórmula da planilha.
- **A planilha é protegida contra gravações erradas.** O app recusa gravar no cabeçalho ou fora da tabela.
- **Nenhuma chave nem dado pessoal no código.** Não há API externa: tudo roda dentro da conta Google do usuário. O app fica dentro da própria planilha, então não precisa de ID nem de senha, e os dados de cadastro ficam nas propriedades da conta, fora da planilha. O único arquivo que o app busca de fora é o ícone, neste repositório.

## Bastidores e aprendizados

**A planilha continua no centro.** Em vez de trocar a ferramenta de quem já usava uma planilha, o app foi construído em volta dela. As colunas são encontradas **pelo nome do cabeçalho**, não pela posição, então reorganizar a planilha não quebra o app. Status, tipos de conta e de nota viram listas suspensas na própria planilha, para os dados continuarem consistentes de qualquer um dos dois lados.

**Um arquivo, nenhuma dependência.** O front-end é um único `Index.html`, sem framework nem etapa de build, para que alguém sem experiência com programação consiga atualizar o app colando dois arquivos no editor do Apps Script. Aberto fora do Google, o mesmo arquivo roda em **modo demonstração** com dados fictícios, o que facilitou testar e iterar.

**Design com regras curtas.** A interface usa uma escala fixa de espaçamento e de tipo e **cinco cores-base**, cada uma com um único significado: verde-limão para a ação principal e para o que foi pago, vermelho para o atrasado e violeta para o que depende do usuário. Contraste AA, áreas de toque de no mínimo 44px, tema escuro automático.

**Testado em condições ruins de propósito.** Rede 3G lenta, telas de 320px e navegação só pelo teclado. Isso levou a um esqueleto de carregamento que tem o mesmo tamanho do conteúdo final (para nada pular na tela), a botões que mudam de estado sem mudar de tamanho e a mensagens de erro com opção de tentar de novo. O texto foi enxugado em rodadas de conversa com o usuário real: se uma tela precisava de explicação, o layout é que era mudado.

## Como instalar

Não precisa saber programar nem usar o GitHub. Tudo está numa pasta do Google Drive:

**[Pasta de instalação do Meus jobs](https://drive.google.com/drive/folders/18PgoyGlwpXO_Fio9AlvV0PEL96j1BTFs)**

Lá tem a planilha-modelo e o guia **Meus jobs - como instalar** (PDF ilustrado, uns 10 minutos, no computador). Em resumo:

1. **Fazer uma cópia** da planilha-modelo pelo botão do guia. A cópia já vem com o app dentro.
2. **Autorizar:** na cópia, *Extensões → Apps Script*, escolher `setup` e clicar em *Executar*.
3. **Publicar:** *Implantar → Nova implantação → App da Web*, com *Executar como: eu* e *Quem pode acessar: só eu*.
4. **No celular:** abrir o link do app e adicionar à tela inicial. No Android, o atalho deve sair com o ícone do app. No iPhone, aparece um "G" do Google. O app funciona igual, e o guia mostra como trocar pelo ícone com o app Atalhos, se quiser.

### Atualizar para uma versão nova

Cole os arquivos novos no editor do Apps Script (`Code.gs` no `Código.gs`, e `Index.html` no arquivo `Index`), rode o `setup` mais uma vez (ele não apaga nada, só acerta colunas, listas e totais) e vá em **Implantar → Gerenciar implantações → editar → Nova versão**. O link do app continua o mesmo.

### Se der algum problema

| O que aparece | O que fazer |
|---|---|
| Sem permissão para usar este app | O app só abre na conta que o publicou. Confira se o navegador está nessa conta e se a implantação está com *Executar como: eu*. |
| Nenhum arquivo HTML com o nome Index foi encontrado | No Apps Script, o arquivo HTML precisa se chamar exatamente `Index`. |
| O Google não verificou este app | É o aviso normal para apps pessoais. Clique em *Avançado* e em *Acessar Meus jobs (não seguro)*. |
| Não foi possível abrir o arquivo neste momento | Acontece com mais de uma conta Google no mesmo navegador. Abra numa janela anônima só com a conta do app. |

## Arquivos

| Arquivo | O que é |
|---|---|
| `Code.gs` | Servidor (Apps Script): lê e grava na planilha, cria os eventos na agenda e manda o resumo por e-mail |
| `Index.html` | O app inteiro (telas, estilos e lógica) em um arquivo só |
| `docs/` | Imagens deste README e o ícone do app (`icone.png`) |

Abrindo o `Index.html` direto no navegador, ele roda em **modo demonstração**, com dados de exemplo e sem salvar nada.

### Instalar sem a planilha-modelo

Para quem prefere montar do zero: crie uma planilha com a aba **`TRABALHOS`** e os cabeçalhos `CLIENTE`, `SERVIÇO`, `INFORMAÇÕES`, `VALOR`, `DIÁRIAS`, `DATA DO TRABALHO`, `RECEBI`, `DATA DE RECEBIMENTO`, `PAGOU EM`, `CONTA`, `NOTA` (ordem, acentos e maiúsculas não importam). Nela, abra *Extensões → Apps Script*, cole o `Code.gs`, crie o arquivo HTML `Index` com o `Index.html` e siga a partir do passo 2. O `setup` cria as colunas que faltam e a agenda `🎬 Jobs`.

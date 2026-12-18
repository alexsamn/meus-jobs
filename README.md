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
    <td align="center"><img src="docs/jobs.png" width="240" alt="Tela inicial com os jobs de hoje, o que cobrar e o que depende de você"><br><sub><b>Jobs</b>: hoje, cobrar e sua vez</sub></td>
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

- 📅 **Dia, semana e mês**: jobs agrupados em *Cobrar*, *Sua vez* e *Próximos*, com a previsão de pagamento em cada cartão.
- 📋 **Colar convocação**: cole a mensagem da produtora e o formulário se preenche com data, produtora e valor.
- ⚠️ **Aviso de agenda ocupada** ao marcar um job num dia que já tem outro.
- 🧾 **Etapas do job** (convocado → liberado NF → nota gerada → pago), com o **texto da nota fiscal** pronto para copiar e um modelo por produtora.
- 💬 **Mensagem de cobrança** pronta para os pagamentos atrasados.
- 💰 **Financeiro**: recebido no mês, meta, o que ainda vai entrar mês a mês e o **prazo médio de pagamento de cada produtora**.
- 🗂️ **Histórico** de jobs pagos e cancelados, com filtro por produtora e serviço.
- **Detalhes de set**: função, local, câmera, lentes, acessórios e reembolsos de cada job.
- **Resumo diário** por e-mail às 8h, com o que precisa de ação.
- **Privacidade na tela**: um botão esconde todos os valores, e os dados de cadastro (CNPJ, PIX, banco) ficam na conta Google do usuário, **fora da planilha**.

## Bastidores e aprendizados

**A planilha continua no centro.** Em vez de trocar a ferramenta de quem já usava uma planilha, o app foi construído em volta dela. As colunas são encontradas **pelo nome do cabeçalho**, não pela posição, então reorganizar a planilha não quebra o app. Status, tipos de conta e de nota viram listas suspensas na própria planilha, para os dados continuarem consistentes de qualquer um dos dois lados.

**Um arquivo, nenhuma dependência.** O front-end é um único `Index.html`, sem framework nem etapa de build, para que alguém sem experiência com programação consiga atualizar o app colando dois arquivos no editor do Apps Script. Aberto fora do Google, o mesmo arquivo roda em **modo demonstração** com dados fictícios, o que facilitou testar e iterar.

**Design com regras curtas.** A interface usa uma escala fixa de espaçamento e de tipo e **cinco cores-base**, cada uma com um único significado: verde-limão para a ação principal e para o que foi pago, vermelho para o atrasado e violeta para o que depende do usuário. Contraste AA, áreas de toque de no mínimo 44px, tema escuro automático.

**Testado em condições ruins de propósito.** Rede 3G lenta, telas de 320px e navegação só pelo teclado. Isso levou a um esqueleto de carregamento que tem o mesmo tamanho do conteúdo final (para nada pular na tela), a botões que mudam de estado sem mudar de tamanho e a mensagens de erro com opção de tentar de novo. O texto foi enxugado em rodadas de conversa com o usuário real: se uma tela precisava de explicação, o layout é que era mudado.

## Arquivos

| Arquivo | O que é |
|---|---|
| `Code.gs` | Servidor (Apps Script): lê e grava na planilha, cria os eventos na agenda e manda o resumo por e-mail |
| `Index.html` | O app inteiro (telas, estilos e lógica) em um arquivo só |

Abrindo o `Index.html` direto no navegador, ele roda em **modo demonstração**, com dados de exemplo e sem salvar nada.

## Como instalar

1. Crie uma planilha no Google Planilhas.
2. Nela, vá em **Extensões → Apps Script**.
3. Cole o conteúdo de `Code.gs` no arquivo `Código.gs`.
4. Crie um arquivo HTML chamado exatamente **`Index`** e cole o conteúdo de `Index.html`.
5. Em `Código.gs`, troque o valor de `PLANILHA_ID` pelo ID da sua planilha (o trecho do link entre `/d/` e `/edit`).
6. Escolha a função `setup` e clique em **Executar**. Autorize com a sua conta.
   Isso cria a aba `TRABALHOS` e a agenda `🎬 Jobs`.
7. **Implantar → Nova implantação → App da Web**. Executar como: *eu*. Quem pode acessar: *só eu*.
8. Abra o link do app no celular e adicione à tela inicial.

Para atualizar depois: cole os arquivos novos e vá em **Implantar → Gerenciar implantações → editar → Nova versão**.

### Erro "Você não tem permissão para acessar o documento solicitado"

O `PLANILHA_ID` aponta para uma planilha que a sua conta não acessa. Troque pelo ID da sua planilha (passo 5) e rode o `setup` de novo.

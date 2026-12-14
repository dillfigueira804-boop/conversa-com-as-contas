# Conversa Com As Contas

Crie um Web App em português chamado "Agente Financeiro Open Finance (MCP)" com uma interface moderna de chat financeiro. O sistema deve simular a consulta via protocolo MCP (Plaid Sandbox & Pluggy Open Finance) a dados bancários fictícios já pré-carregados na aplicação: 3 contas (Conta Corrente: R$ 4.850,00; Poupança: R$ 12.300,00; Cartão de Crédito: fatura atual de R$ 1.420,50) e 10 transações recentes realistas divididas por categorias (Alimentação, Transporte, Assinaturas, Salário e Lazer). O chat deve responder às perguntas do usuário analisando esses dados, exibindo tabelas formatadas de saldos, extrato por categoria, resumo mensal de gastos e alertas inteligentes (como gastos elevados ou vencimento de fatura), além de incluir botões de perguntas rápidas sugeridas na tela.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://conversa-com-as-contas.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0303944d-dfbe-44d0-b65f-901fa9cfec50).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

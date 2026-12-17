# orgganizi — Controle de Despesas Pessoais

Sistema web de **Controle de Despesas Pessoais** em português do Brasil, projetado com foco total em simplicidade, clareza visual e usabilidade mobile-first.

---

## 🛠️ Stack Tecnológica

- **React 18 + Vite** (JavaScript puro, simples e rápido)
- **React Router DOM v6** (navegação entre páginas e proteção de rotas)
- **Firebase**:
  - **Authentication**: login e cadastro por E-mail/Senha e Conta Google
  - **Cloud Firestore**: banco de dados em tempo real isolado por usuário (`users/{uid}/...`)
  - **Firebase Hosting**: publicação rápida via `firebase deploy`
- **CSS Puro com Variáveis CSS** (`src/styles/variables.css` e `src/styles/global.css`)
- **Recharts**: gráfico de pizza interativo de despesas por categoria

---

## 📁 Estrutura de Pastas

```text
organize/
├── src/
│   ├── components/
│   │   ├── Button.jsx           # Botão reutilizável com variantes
│   │   ├── Card.jsx             # Cartão com cantos arredondados e sombra suave
│   │   ├── CategoryChart.jsx    # Gráfico de pizza (Recharts) de despesas por categoria
│   │   ├── Input.jsx            # Campo de texto, data, número ou select
│   │   ├── Modal.jsx            # Modal para adicionar/editar lançamentos
│   │   ├── MonthSwitcher.jsx    # Navegador de mês (Anterior / Próximo)
│   │   └── TransactionItem.jsx  # Linha de lançamento com confirmação de exclusão
│   ├── context/
│   │   └── AuthContext.jsx      # Estado global do usuário logado
│   ├── hooks/
│   │   ├── useCategories.js     # Sincronização em tempo real das categorias
│   │   └── useTransactions.js   # Sincronização e cálculos mensais dos lançamentos
│   ├── pages/
│   │   ├── Categories.jsx       # Listagem e criação de categorias personalizadas
│   │   ├── Dashboard.jsx        # Resumo mensal, gráfico e últimos lançamentos
│   │   ├── Login.jsx            # Login e cadastro (E-mail/Senha e Google)
│   │   └── Transactions.jsx     # Todos os lançamentos com filtros e busca
│   ├── services/
│   │   ├── authService.js       # Funções de login, cadastro e logout
│   │   ├── categoryService.js   # CRUD de categorias e criação das 8 padrão
│   │   ├── firebase.js          # Inicialização do Firebase via variáveis VITE_*
│   │   └── transactionService.js# CRUD de lançamentos (amount numérico + Timestamp)
│   ├── styles/
│   │   ├── global.css           # Estilos globais e responsividade mobile-first
│   │   └── variables.css        # Paleta de cores (creme, dourado, âmbar, marrom)
│   ├── utils/
│   │   ├── formatCurrency.js    # Formatação em R$ (1.234,56)
│   │   └── formatDate.js        # Formatação de datas (dd/mm/aaaa)
│   ├── App.jsx                  # Rotas, barra superior e botão flutuante "+"
│   └── main.jsx                 # Ponto de entrada da aplicação
├── .env.example                 # Modelo de variáveis de ambiente do Firebase
├── firebase.json                # Configuração do Firebase Hosting e Firestore Rules
├── firestore.rules              # Regras de segurança do banco de dados
└── package.json
```

---

## 🚀 Como Rodar o Projeto Localmente

1. **Instale as dependências**:
   ```bash
   npm install
   ```

2. **Configure as variáveis de ambiente**:
   Copie o arquivo `.env.example` para `.env` na raiz do projeto e preencha com as chaves do seu Web App no Firebase:
   ```env
   VITE_FIREBASE_API_KEY=sua_api_key
   VITE_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=seu-projeto
   VITE_FIREBASE_STORAGE_BUCKET=seu-projeto.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
   VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef123456
   ```

3. **Inicie o servidor de desenvolvimento**:
   ```bash
   npm run dev
   ```

---

## 🔥 Passo a Passo no Firebase Console

1. **Criar o Projeto**:
   - Acesse [console.firebase.google.com](https://console.firebase.google.com/) e clique em **Criar um projeto**.
2. **Ativar Authentication**:
   - No menu lateral, clique em **Criação > Authentication > Vamos começar**.
   - Na aba **Sign-in method**, ative:
     - **E-mail/senha** (Ativar > Salvar).
     - **Google** (Ativar > escolher seu e-mail de suporte > Salvar).
3. **Criar o Firestore Database**:
   - No menu lateral, clique em **Criação > Firestore Database > Criar banco de dados**.
   - Escolha a localização (ex.: `southamerica-east1` — São Paulo) e finalize.
   - Na aba **Regras (Rules)** do Firestore, cole o conteúdo do arquivo `firestore.rules` deste projeto e clique em **Publicar** (ou publique direto pelo terminal com `firebase deploy`).
4. **Registrar o App Web**:
   - Vá em **Configurações do projeto (⚙️) > Geral > Seus aplicativos** e clique no ícone **`</>` (Web)**.
   - Copie as chaves do `firebaseConfig` para o seu arquivo `.env`.

---

## 🌐 Como Publicar na Internet (`firebase deploy`)

1. **Instale o Firebase CLI** (caso ainda não tenha instalado no computador):
   ```bash
   npm install -g firebase-tools
   ```

2. **Faça login na sua conta Google pelo terminal**:
   ```bash
   firebase login
   ```

3. **Gere a versão otimizada de produção do site (pasta `dist`)**:
   ```bash
   npm run build
   ```

4. **Publique o site e as regras de segurança do Firestore**:
   ```bash
   firebase deploy
   ```

Ao final do comando, o terminal exibirá a **Hosting URL** oficial (ex.: `https://orgganizi.web.app`), pronta para você acessar pelo celular ou computador!

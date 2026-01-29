# NeonDrop - Airdrop Hunter Platform PRD

## Original Problem Statement
Создать премиум приложение для охоты за airdrop'ами в стиле киберпанк с:
- Автоматический поиск и анализ airdrop'ов с различных источников
- Подключение кошельков (MetaMask, WalletConnect, Coinbase Wallet, Phantom)
- Анализ кошелька пользователя
- База данных проектов с подробными карточками
- Персональный дашборд, календарь дедлайнов, push-уведомления

## User Personas
1. **Airdrop Hunter** - активный пользователь DeFi, ищет новые возможности
2. **DeFi Enthusiast** - хочет отслеживать свои участия и потенциальные награды
3. **Crypto Newcomer** - нуждается в простом интерфейсе для начала

## Core Requirements (Static)
- JWT аутентификация ✅
- Реальные данные об аирдропах из DeFiLlama API ✅
- Web3 wallet connection (mock) ✅
- In-app уведомления ✅
- Киберпанк UI с анимациями ✅

## What's Been Implemented (Jan 29, 2026)
### Backend (FastAPI + MongoDB)
- JWT auth (register/login)
- DeFiLlama API integration for real airdrop data (113+ airdrops)
- 20 verified known airdrops (EigenLayer, zkSync, Scroll, etc.)
- Wallet management endpoints
- Participation tracking system
- In-app notifications system
- Dashboard stats & analytics APIs
- CoinGecko trending tokens integration

### Frontend (React + Tailwind)
- Cyberpunk theme with particle animations (tsparticles)
- Glassmorphism effects, neon colors
- 8 pages: Dashboard, Active Airdrops, Upcoming, My Participations, Portfolio, Project Explorer, Analytics, Settings
- Airdrop cards with holographic effects
- Filter and search functionality
- Wallet connect modal (mock)
- Responsive design

## Prioritized Backlog

### P0 (Critical)
- ✅ Auth system
- ✅ Airdrop listing with real data
- ✅ Join airdrop flow

### P1 (Important)
- Real MetaMask/WalletConnect integration (currently mock)
- Token price tracking
- Email notifications

### P2 (Nice to have)
- Social login (Google)
- Portfolio value calculation with real prices
- Airdrop deadline reminders

## Next Tasks
1. Implement real Web3 wallet connection using wagmi
2. Add periodic sync of airdrop data (cron job)
3. Implement wallet transaction history analysis
4. Add airdrop recommendation algorithm

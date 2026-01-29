# NeonDrop - Airdrop Hunter Platform PRD

## Original Problem Statement
Создать премиум приложение для охоты за airdrop'ами в стиле киберпанк с:
- Автоматический поиск и анализ airdrop'ов с различных источников
- Подключение кошельков Web3
- Анализ кошелька пользователя
- База данных проектов с подробными карточками
- Персональный дашборд, календарь дедлайнов, push-уведомления

## What's Been Implemented

### Phase 1 (Initial MVP) - Jan 29, 2026
- JWT аутентификация (register/login)
- DeFiLlama API integration for real airdrop data
- 20 verified known airdrops (EigenLayer, zkSync, Scroll, etc.)
- Cyberpunk UI with particle animations
- 8 pages: Dashboard, Active Airdrops, Upcoming, My Participations, Portfolio, Project Explorer, Analytics, Settings

### Phase 2 (Web3 & Analysis) - Jan 29, 2026
- **Real Web3 wallet connection** via wagmi (injected connector for MetaMask, Coinbase, etc.)
- **Wallet analysis endpoints** - analyze wallet transactions and activity score
- **Personalized recommendations** based on wallet activity
- **Periodic data sync** - background task syncs airdrops every 30 minutes
- **113+ real airdrops** from DeFiLlama with dynamic filtering

## Technical Stack
- **Backend**: FastAPI + MongoDB + aiohttp
- **Frontend**: React + wagmi + Tailwind + Framer Motion + Recharts
- **Data Sources**: DeFiLlama API, CoinGecko API
- **Auth**: JWT with bcrypt password hashing

## Core Features Working
✅ User registration & login
✅ Real airdrop data from DeFiLlama (113+ airdrops)
✅ Verified airdrops with high reliability scores
✅ Web3 wallet connection (wagmi/injected)
✅ Wallet saving to backend
✅ Airdrop participation tracking
✅ In-app notifications
✅ Dashboard with stats & charts
✅ Filters by category, potential, blockchain
✅ Wallet analysis with activity score
✅ Personalized airdrop recommendations
✅ Periodic background sync

## Next Tasks (P1)
1. Add WalletConnect support (requires projectId from Reown Cloud)
2. Real Etherscan API key for transaction history
3. Email notifications for deadlines
4. Airdrop task completion tracking

## Next Tasks (P2)
1. Social login (Google OAuth)
2. Portfolio value with real token prices
3. Push notifications via service worker
4. Mobile responsive improvements

import { http, createConfig } from 'wagmi';
import { mainnet, arbitrum, optimism, base, scroll, zkSync } from 'wagmi/chains';
import { injected, metaMask, walletConnect, coinbaseWallet } from '@wagmi/connectors';

// WalletConnect Project ID - get from https://cloud.reown.com
const projectId = process.env.REACT_APP_WALLETCONNECT_PROJECT_ID || 'demo';

export const wagmiConfig = createConfig({
  chains: [mainnet, arbitrum, optimism, base, scroll, zkSync],
  connectors: [
    injected(),
    // Temporarily disable MetaMask and Coinbase connectors due to dependency issues
    // metaMask(),
    walletConnect({ 
      projectId,
      metadata: {
        name: 'NeonDrop',
        description: 'Airdrop Hunter Platform',
        url: typeof window !== 'undefined' ? window.location.origin : 'https://neondrop.io',
        icons: ['https://avatars.githubusercontent.com/u/37784886']
      }
    }),
    // coinbaseWallet({
    //   appName: 'NeonDrop',
    // }),
  ],
  transports: {
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
    [optimism.id]: http(),
    [base.id]: http(),
    [scroll.id]: http(),
    [zkSync.id]: http(),
  },
});

// Chain info mapping
export const chainInfo = {
  [mainnet.id]: { name: 'Ethereum', symbol: 'ETH', color: '#627EEA' },
  [arbitrum.id]: { name: 'Arbitrum', symbol: 'ETH', color: '#28A0F0' },
  [optimism.id]: { name: 'Optimism', symbol: 'ETH', color: '#FF0420' },
  [base.id]: { name: 'Base', symbol: 'ETH', color: '#0052FF' },
  [scroll.id]: { name: 'Scroll', symbol: 'ETH', color: '#FFDBB0' },
  [zkSync.id]: { name: 'zkSync Era', symbol: 'ETH', color: '#8C8DFC' },
};

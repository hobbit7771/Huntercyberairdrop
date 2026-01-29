import { http, createConfig } from 'wagmi';
import { mainnet, arbitrum, optimism, base, scroll, zkSync } from 'wagmi/chains';
import { injected } from '@wagmi/connectors';

// Simplified config - only injected wallet (works with MetaMask, Coinbase, etc.)
export const wagmiConfig = createConfig({
  chains: [mainnet, arbitrum, optimism, base, scroll, zkSync],
  connectors: [
    injected({
      shimDisconnect: true,
    }),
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

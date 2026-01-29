import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Wallet, ArrowRight, Shield, Check } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import api from '@/lib/api';

const wallets = [
  {
    id: 'metamask',
    name: 'MetaMask',
    icon: '🦊',
    description: 'Connect using MetaMask browser extension',
    chainId: 1,
    popular: true,
  },
  {
    id: 'walletconnect',
    name: 'WalletConnect',
    icon: '🔗',
    description: 'Scan QR code with any WalletConnect wallet',
    chainId: 1,
    popular: true,
  },
  {
    id: 'coinbase',
    name: 'Coinbase Wallet',
    icon: '💰',
    description: 'Connect using Coinbase Wallet',
    chainId: 1,
    popular: true,
  },
  {
    id: 'phantom',
    name: 'Phantom',
    icon: '👻',
    description: 'Connect Solana wallet',
    chainId: 101,
    popular: false,
  },
  {
    id: 'keplr',
    name: 'Keplr',
    icon: '🌌',
    description: 'Connect Cosmos ecosystem wallet',
    chainId: 118,
    popular: false,
  },
];

const WalletConnectModal = ({ open, onClose, onSuccess }) => {
  const [connecting, setConnecting] = useState(null);
  const [step, setStep] = useState('select'); // select, connecting, success

  const handleConnect = async (wallet) => {
    setConnecting(wallet.id);
    setStep('connecting');

    try {
      // Simulate wallet connection (in real app, use wagmi/web3)
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Generate mock address
      const mockAddress = '0x' + Array.from({ length: 40 }, () => 
        Math.floor(Math.random() * 16).toString(16)
      ).join('');

      // Connect wallet via API
      await api.post('/wallets/connect', {
        address: mockAddress,
        chain_id: wallet.chainId,
        connector_type: wallet.id,
      });

      setStep('success');
      toast.success(`${wallet.name} connected successfully!`);
      
      setTimeout(() => {
        onSuccess();
        setStep('select');
        setConnecting(null);
      }, 1000);
    } catch (error) {
      toast.error('Failed to connect wallet');
      setStep('select');
      setConnecting(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-cyber-gray border-white/10 p-0 overflow-hidden">
        {/* Animated header */}
        <div className="relative h-32 bg-gradient-to-br from-neon-blue/20 via-neon-purple/20 to-neon-pink/20 overflow-hidden">
          <div className="absolute inset-0 holographic opacity-50" />
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
              className="w-16 h-16 rounded-xl bg-cyber-gradient flex items-center justify-center"
            >
              <Wallet className="w-8 h-8 text-black" />
            </motion.div>
          </div>
          {/* Scan line effect */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute w-full h-1 bg-gradient-to-r from-transparent via-neon-blue to-transparent animate-scan" />
          </div>
        </div>

        <div className="p-6">
          <VisuallyHidden>
            <DialogDescription>Connect your cryptocurrency wallet to NeonDrop</DialogDescription>
          </VisuallyHidden>
          <DialogHeader className="mb-6">
            <DialogTitle className="text-xl font-orbitron text-center">
              {step === 'select' && 'Connect Wallet'}
              {step === 'connecting' && 'Connecting...'}
              {step === 'success' && 'Connected!'}
            </DialogTitle>
          </DialogHeader>

          {step === 'select' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              {/* Popular wallets */}
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">Popular</p>
              {wallets.filter(w => w.popular).map((wallet, index) => (
                <motion.button
                  key={wallet.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => handleConnect(wallet)}
                  disabled={connecting !== null}
                  className="w-full flex items-center gap-4 p-4 glass-card hover:border-neon-blue/50 transition-all group"
                  data-testid={`wallet-${wallet.id}-btn`}
                >
                  <div className="text-2xl">{wallet.icon}</div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-white group-hover:text-neon-blue transition-colors">
                      {wallet.name}
                    </p>
                    <p className="text-xs text-gray-400">{wallet.description}</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-neon-blue group-hover:translate-x-1 transition-all" />
                </motion.button>
              ))}

              {/* Other wallets */}
              <p className="text-xs text-gray-400 uppercase tracking-wider mt-4 mb-2">Other</p>
              {wallets.filter(w => !w.popular).map((wallet, index) => (
                <motion.button
                  key={wallet.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: (index + 3) * 0.1 }}
                  onClick={() => handleConnect(wallet)}
                  disabled={connecting !== null}
                  className="w-full flex items-center gap-4 p-4 glass-card hover:border-neon-blue/50 transition-all group"
                  data-testid={`wallet-${wallet.id}-btn`}
                >
                  <div className="text-2xl">{wallet.icon}</div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-white group-hover:text-neon-blue transition-colors">
                      {wallet.name}
                    </p>
                    <p className="text-xs text-gray-400">{wallet.description}</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-neon-blue group-hover:translate-x-1 transition-all" />
                </motion.button>
              ))}

              {/* Security note */}
              <div className="flex items-center gap-2 mt-4 p-3 bg-neon-blue/5 border border-neon-blue/20">
                <Shield className="w-4 h-4 text-neon-blue" />
                <p className="text-xs text-gray-400">
                  Never share your seed phrase. NeonDrop will never ask for it.
                </p>
              </div>
            </motion.div>
          )}

          {step === 'connecting' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center py-8"
            >
              <div className="relative w-16 h-16 mb-6">
                <div className="absolute inset-0 border-2 border-neon-blue/30 rounded-full animate-ping" />
                <div className="absolute inset-0 border-2 border-t-neon-blue rounded-full animate-spin" />
                <div className="absolute inset-2 bg-cyber-gray rounded-full flex items-center justify-center">
                  <span className="text-2xl">
                    {wallets.find(w => w.id === connecting)?.icon}
                  </span>
                </div>
              </div>
              <p className="text-gray-400">
                Confirm connection in your wallet...
              </p>
            </motion.div>
          )}

          {step === 'success' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center py-8"
            >
              <div className="w-16 h-16 rounded-full bg-neon-green/20 flex items-center justify-center mb-4">
                <Check className="w-8 h-8 text-neon-green" />
              </div>
              <p className="text-neon-green font-semibold">Wallet Connected!</p>
            </motion.div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WalletConnectModal;

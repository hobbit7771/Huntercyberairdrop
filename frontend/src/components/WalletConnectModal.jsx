import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  X, 
  Wallet, 
  ArrowRight, 
  Shield, 
  Check,
  Copy,
  LogOut,
  AlertCircle
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { toast } from 'sonner';
import { 
  useAccount, 
  useConnect, 
  useDisconnect, 
  useBalance,
  useChainId
} from 'wagmi';
import api from '@/lib/api';
import { chainInfo } from '@/lib/wagmi';

const WalletConnectModal = ({ open, onClose, onSuccess }) => {
  const { address, isConnected, connector } = useAccount();
  const { connect, connectors, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();
  const { data: balance } = useBalance({ address });
  const [step, setStep] = useState('select');

  useEffect(() => {
    if (isConnected && address && step === 'connecting') {
      setStep('success');
      saveWalletToBackend(address, chainId);
    }
  }, [isConnected, address, step, chainId]);

  useEffect(() => {
    if (error && step === 'connecting') {
      toast.error(error.message || 'Failed to connect wallet');
      setStep('select');
    }
  }, [error, step]);

  // Reset step when modal opens
  useEffect(() => {
    if (open && !isConnected) {
      setStep('select');
    }
  }, [open, isConnected]);

  const saveWalletToBackend = async (walletAddress, chain) => {
    try {
      await api.post('/wallets/connect', {
        address: walletAddress,
        chain_id: chain,
        connector_type: connector?.name || 'unknown',
      });
      toast.success('Wallet connected successfully!');
      setTimeout(() => {
        onSuccess();
        setStep('select');
      }, 1000);
    } catch (error) {
      console.error('Failed to save wallet:', error);
      onSuccess();
    }
  };

  const handleConnect = async (connectorItem) => {
    setStep('connecting');
    try {
      connect({ connector: connectorItem });
    } catch (error) {
      toast.error('Failed to connect wallet');
      setStep('select');
    }
  };

  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      toast.success('Address copied!');
    }
  };

  const formatAddress = (addr) => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const formatBalance = (bal) => {
    if (!bal) return '0';
    return parseFloat(bal.formatted).toFixed(4);
  };

  const getConnectorIcon = (name) => {
    const nameLower = name?.toLowerCase() || '';
    if (nameLower.includes('metamask')) return '🦊';
    if (nameLower.includes('walletconnect')) return '🔗';
    if (nameLower.includes('coinbase')) return '💰';
    if (nameLower.includes('injected')) return '💼';
    return '💼';
  };

  const getConnectorDescription = (name) => {
    const nameLower = name?.toLowerCase() || '';
    if (nameLower.includes('metamask')) return 'Connect with MetaMask browser extension';
    if (nameLower.includes('walletconnect')) return 'Scan QR code with mobile wallet';
    if (nameLower.includes('coinbase')) return 'Connect with Coinbase Wallet';
    if (nameLower.includes('injected')) return 'Connect with browser wallet';
    return 'Connect wallet';
  };

  // All available connectors
  const availableConnectors = connectors;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-cyber-gray border-white/10 p-0 overflow-hidden">
        <VisuallyHidden>
          <DialogTitle>Connect Wallet</DialogTitle>
          <DialogDescription>Connect your cryptocurrency wallet to NeonDrop</DialogDescription>
        </VisuallyHidden>

        {/* Header */}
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
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute w-full h-1 bg-gradient-to-r from-transparent via-neon-blue to-transparent animate-scan" />
          </div>
        </div>

        <div className="p-6">
          {/* Already connected state */}
          {isConnected && step !== 'connecting' ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="text-center mb-4">
                <h3 className="text-lg font-semibold text-white">Wallet Connected</h3>
              </div>

              <div className="glass-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Address</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-white">{formatAddress(address)}</span>
                    <button onClick={copyAddress} className="text-gray-400 hover:text-neon-blue">
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Network</span>
                  <span className="text-white">{chainInfo[chainId]?.name || 'Unknown'}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Balance</span>
                  <span className="text-neon-green font-mono">
                    {formatBalance(balance)} {balance?.symbol}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Connector</span>
                  <span className="text-white">{connector?.name}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 border-white/10"
                  onClick={onClose}
                >
                  Close
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 border-red-500/30 text-red-400 hover:bg-red-500/10"
                  onClick={() => {
                    disconnect();
                    toast.success('Wallet disconnected');
                    setStep('select');
                  }}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Disconnect
                </Button>
              </div>
            </motion.div>
          ) : step === 'select' ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <div className="text-center mb-4">
                <h3 className="text-lg font-semibold text-white">Connect Wallet</h3>
                <p className="text-sm text-gray-400">Choose your preferred wallet</p>
              </div>

              {availableConnectors.length === 0 ? (
                <div className="text-center py-6">
                  <AlertCircle className="w-12 h-12 text-neon-yellow mx-auto mb-3" />
                  <p className="text-gray-400">No wallet detected</p>
                  <p className="text-sm text-gray-500 mt-2">
                    Please install MetaMask or another Web3 wallet
                  </p>
                  <a
                    href="https://metamask.io/download/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-4"
                  >
                    <Button variant="outline" className="border-neon-blue/30">
                      Install MetaMask
                    </Button>
                  </a>
                </div>
              ) : (
                availableConnectors.map((connectorItem, index) => (
                  <motion.button
                    key={connectorItem.uid}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    onClick={() => handleConnect(connectorItem)}
                    disabled={isPending}
                    className="w-full flex items-center gap-4 p-4 glass-card hover:border-neon-blue/50 transition-all group disabled:opacity-50"
                    data-testid={`wallet-${connectorItem.name?.toLowerCase().replace(/\s+/g, '-')}-btn`}
                  >
                    <div className="text-2xl">{getConnectorIcon(connectorItem.name)}</div>
                    <div className="flex-1 text-left">
                      <p className="font-semibold text-white group-hover:text-neon-blue transition-colors">
                        {connectorItem.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {getConnectorDescription(connectorItem.name)}
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-neon-blue group-hover:translate-x-1 transition-all" />
                  </motion.button>
                ))
              )}

              <div className="flex items-center gap-2 mt-4 p-3 bg-neon-blue/5 border border-neon-blue/20">
                <Shield className="w-4 h-4 text-neon-blue" />
                <p className="text-xs text-gray-400">
                  Never share your seed phrase. NeonDrop will never ask for it.
                </p>
              </div>
            </motion.div>
          ) : step === 'connecting' ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center py-8"
            >
              <div className="relative w-16 h-16 mb-6">
                <div className="absolute inset-0 border-2 border-neon-blue/30 rounded-full animate-ping" />
                <div className="absolute inset-0 border-2 border-t-neon-blue rounded-full animate-spin" />
                <div className="absolute inset-2 bg-cyber-gray rounded-full flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-neon-blue" />
                </div>
              </div>
              <p className="text-gray-400">Connecting to wallet...</p>
              <p className="text-xs text-gray-500 mt-2">Please confirm in your wallet</p>
            </motion.div>
          ) : step === 'success' ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center py-8"
            >
              <div className="w-16 h-16 rounded-full bg-neon-green/20 flex items-center justify-center mb-4">
                <Check className="w-8 h-8 text-neon-green" />
              </div>
              <p className="text-neon-green font-semibold">Wallet Connected!</p>
              <p className="text-sm text-gray-400 mt-2 font-mono">{formatAddress(address)}</p>
            </motion.div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WalletConnectModal;

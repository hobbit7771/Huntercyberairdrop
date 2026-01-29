import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Bell, ChevronDown, LogOut, User, ExternalLink, Wallet } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { useAccount, useConnect, useDisconnect, useBalance } from 'wagmi';
import api from '@/lib/api';
import NotificationPanel from './NotificationPanel';
import WalletConnectModal from './WalletConnectModal';
import { chainInfo } from '@/lib/wagmi';

const Header = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const { address, isConnected, chain } = useAccount();
  const { data: balance } = useBalance({ address });
  const { disconnect } = useDisconnect();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Save wallet to backend when connected
  useEffect(() => {
    if (isConnected && address) {
      saveWalletToBackend();
    }
  }, [isConnected, address, chain?.id]);

  const saveWalletToBackend = async () => {
    try {
      await api.post('/wallets/connect', {
        address: address,
        chain_id: chain?.id || 1,
        connector_type: 'wagmi',
      });
    } catch (error) {
      // Wallet might already be connected, ignore
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications');
      setNotifications(response.data);
      setUnreadCount(response.data.filter(n => !n.is_read).length);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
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

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-x-4 border-b border-white/5 bg-cyber-gray/80 backdrop-blur-xl px-4 sm:gap-x-6 sm:px-6 lg:px-8">
        {/* Mobile menu button */}
        <button
          type="button"
          className="p-2.5 text-gray-400 hover:text-white lg:hidden"
          onClick={onMenuClick}
          data-testid="mobile-menu-btn"
        >
          <Menu className="h-6 w-6" />
        </button>

        <div className="h-6 w-px bg-white/10 lg:hidden" />

        <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
          <div className="flex-1" />

          <div className="flex items-center gap-x-4">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotificationOpen(!notificationOpen)}
                className="relative p-2 text-gray-400 hover:text-white transition-colors"
                data-testid="notifications-btn"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-neon-pink flex items-center justify-center text-xs font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              
              <AnimatePresence>
                {notificationOpen && (
                  <NotificationPanel
                    notifications={notifications}
                    onClose={() => setNotificationOpen(false)}
                    onRefresh={fetchNotifications}
                  />
                )}
              </AnimatePresence>
            </div>

            {/* Wallet Connection */}
            {isConnected ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="border-neon-blue/30 hover:border-neon-blue hover:bg-neon-blue/10 text-white gap-2"
                    data-testid="wallet-btn"
                  >
                    <Wallet className="h-4 w-4 text-neon-blue" />
                    <span className="font-mono text-sm">{formatAddress(address)}</span>
                    {balance && (
                      <Badge variant="secondary" className="bg-neon-green/20 text-neon-green text-xs">
                        {formatBalance(balance)} {balance.symbol}
                      </Badge>
                    )}
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 bg-cyber-gray border-white/10">
                  <div className="px-3 py-2 border-b border-white/10">
                    <p className="text-sm font-semibold text-white font-mono">{formatAddress(address)}</p>
                    <p className="text-xs text-gray-400">{chainInfo[chain?.id]?.name || 'Unknown Chain'}</p>
                  </div>
                  <DropdownMenuItem className="py-2">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    View on Explorer
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem
                    onClick={() => disconnect()}
                    className="text-red-400 py-2"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Disconnect
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                onClick={() => setWalletModalOpen(true)}
                className="bg-cyber-gradient text-black font-bold hover:opacity-90"
                data-testid="connect-wallet-btn"
              >
                <Wallet className="mr-2 h-4 w-4" />
                Connect Wallet
              </Button>
            )}

            <div className="h-6 w-px bg-white/10" />

            {/* User menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex items-center gap-2 p-2 text-gray-400 hover:text-white transition-colors"
                  data-testid="user-menu-btn"
                >
                  <div className="w-8 h-8 rounded bg-cyber-gradient flex items-center justify-center">
                    <span className="text-black font-bold text-sm">
                      {user?.username?.[0]?.toUpperCase() || 'U'}
                    </span>
                  </div>
                  <ChevronDown className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-cyber-gray border-white/10">
                <div className="px-3 py-2 border-b border-white/10">
                  <p className="text-sm font-semibold text-white">{user?.username}</p>
                  <p className="text-xs text-gray-400">{user?.email}</p>
                </div>
                <DropdownMenuItem className="py-2">
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem onClick={logout} className="text-red-400 py-2" data-testid="logout-btn">
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <WalletConnectModal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        onSuccess={() => {
          setWalletModalOpen(false);
        }}
      />
    </>
  );
};

export default Header;

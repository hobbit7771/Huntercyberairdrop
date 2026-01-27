import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Bell, Wallet, ChevronDown, LogOut, User, ExternalLink } from 'lucide-react';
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
import api from '@/lib/api';
import WalletConnectModal from './WalletConnectModal';
import NotificationPanel from './NotificationPanel';

const Header = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchNotifications();
    fetchWallets();
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications');
      setNotifications(response.data);
      setUnreadCount(response.data.filter(n => !n.is_read).length);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  };

  const fetchWallets = async () => {
    try {
      const response = await api.get('/wallets');
      setWallets(response.data);
    } catch (error) {
      console.error('Failed to fetch wallets:', error);
    }
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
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

        {/* Separator */}
        <div className="h-6 w-px bg-white/10 lg:hidden" />

        <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
          {/* Search placeholder - can be expanded later */}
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

            {/* Wallet connection */}
            {wallets.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="border-neon-blue/30 hover:border-neon-blue hover:bg-neon-blue/10 text-white gap-2"
                    data-testid="wallet-dropdown-btn"
                  >
                    <Wallet className="h-4 w-4 text-neon-blue" />
                    <span className="font-mono text-sm">
                      {formatAddress(wallets[0]?.address)}
                    </span>
                    <Badge variant="secondary" className="bg-neon-green/20 text-neon-green text-xs">
                      {wallets[0]?.chain_name}
                    </Badge>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-64 bg-cyber-gray border-white/10"
                >
                  {wallets.map((wallet) => (
                    <DropdownMenuItem
                      key={wallet.id}
                      className="flex items-center justify-between py-3"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-neon-green" />
                        <span className="font-mono text-sm">{formatAddress(wallet.address)}</span>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {wallet.chain_name}
                      </Badge>
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem
                    onClick={() => setWalletModalOpen(true)}
                    className="text-neon-blue"
                  >
                    <Wallet className="mr-2 h-4 w-4" />
                    Add Wallet
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                onClick={() => setWalletModalOpen(true)}
                className="bg-cyber-gradient text-black font-bold hover:opacity-90 cyber-btn"
                data-testid="connect-wallet-btn"
              >
                <Wallet className="mr-2 h-4 w-4" />
                Connect Wallet
              </Button>
            )}

            {/* Separator */}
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
              <DropdownMenuContent
                align="end"
                className="w-56 bg-cyber-gray border-white/10"
              >
                <div className="px-3 py-2 border-b border-white/10">
                  <p className="text-sm font-semibold text-white">{user?.username}</p>
                  <p className="text-xs text-gray-400">{user?.email}</p>
                </div>
                <DropdownMenuItem className="py-2">
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem className="py-2">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  View on Explorer
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem
                  onClick={logout}
                  className="text-red-400 py-2"
                  data-testid="logout-btn"
                >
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
          fetchWallets();
        }}
      />
    </>
  );
};

export default Header;

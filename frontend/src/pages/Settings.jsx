import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Settings as SettingsIcon, 
  Wallet, 
  Bell, 
  Shield, 
  Trash2,
  Plus,
  Moon,
  Sun,
  Globe
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/context/AuthContext';
import WalletConnectModal from '@/components/WalletConnectModal';
import api from '@/lib/api';
import { toast } from 'sonner';

const Settings = () => {
  const { user } = useAuth();
  const [wallets, setWallets] = useState([]);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [settings, setSettings] = useState({
    emailNotifications: true,
    pushNotifications: true,
    newAirdropAlerts: true,
    deadlineReminders: true,
    darkMode: true
  });

  useEffect(() => {
    fetchWallets();
  }, []);

  const fetchWallets = async () => {
    try {
      const response = await api.get('/wallets');
      setWallets(response.data);
    } catch (error) {
      console.error('Failed to fetch wallets:', error);
    }
  };

  const handleDisconnectWallet = async (walletId) => {
    try {
      await api.delete(`/wallets/${walletId}`);
      toast.success('Wallet disconnected');
      fetchWallets();
    } catch (error) {
      toast.error('Failed to disconnect wallet');
    }
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className="space-y-6" data-testid="settings-page">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-orbitron font-bold text-white flex items-center gap-3">
          <SettingsIcon className="w-8 h-8 text-gray-400" />
          Settings
        </h1>
        <p className="text-gray-400 mt-1">
          Manage your account and preferences
        </p>
      </motion.div>

      {/* Profile section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5 text-neon-blue" />
          Account
        </h2>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-white/5">
            <div>
              <p className="text-sm text-gray-400">Username</p>
              <p className="text-white font-semibold">{user?.username}</p>
            </div>
            <Button variant="outline" size="sm" className="border-white/10">
              Edit
            </Button>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-white/5">
            <div>
              <p className="text-sm text-gray-400">Email</p>
              <p className="text-white font-semibold">{user?.email}</p>
            </div>
            <Badge variant="outline" className="text-neon-green border-neon-green/30">
              Verified
            </Badge>
          </div>
        </div>
      </motion.div>

      {/* Wallets section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-neon-purple" />
            Connected Wallets
          </h2>
          <Button
            onClick={() => setWalletModalOpen(true)}
            className="bg-cyber-gradient text-black font-bold"
            size="sm"
            data-testid="add-wallet-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Wallet
          </Button>
        </div>

        {wallets.length > 0 ? (
          <div className="space-y-3">
            {wallets.map((wallet, index) => (
              <motion.div
                key={wallet.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * index }}
                className="flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-neon-blue/20 flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-neon-blue" />
                  </div>
                  <div>
                    <p className="font-mono text-white">{formatAddress(wallet.address)}</p>
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <span>{wallet.connector_type}</span>
                      <span>•</span>
                      <span>Connected {formatDate(wallet.connected_at)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="border-neon-green/30 text-neon-green">
                    {wallet.chain_name}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDisconnectWallet(wallet.id)}
                    className="text-red-400 hover:text-red-300 hover:bg-red-400/10"
                    data-testid={`disconnect-wallet-${wallet.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Wallet className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No wallets connected</p>
            <Button
              onClick={() => setWalletModalOpen(true)}
              className="mt-4"
              variant="outline"
            >
              Connect Your First Wallet
            </Button>
          </div>
        )}
      </motion.div>

      {/* Notifications section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-card p-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Bell className="w-5 h-5 text-neon-pink" />
          Notifications
        </h2>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-white">Email Notifications</Label>
              <p className="text-sm text-gray-400">Receive updates via email</p>
            </div>
            <Switch
              checked={settings.emailNotifications}
              onCheckedChange={(checked) => setSettings({ ...settings, emailNotifications: checked })}
            />
          </div>

          <Separator className="bg-white/10" />

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-white">Push Notifications</Label>
              <p className="text-sm text-gray-400">Browser push notifications</p>
            </div>
            <Switch
              checked={settings.pushNotifications}
              onCheckedChange={(checked) => setSettings({ ...settings, pushNotifications: checked })}
            />
          </div>

          <Separator className="bg-white/10" />

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-white">New Airdrop Alerts</Label>
              <p className="text-sm text-gray-400">Get notified about new opportunities</p>
            </div>
            <Switch
              checked={settings.newAirdropAlerts}
              onCheckedChange={(checked) => setSettings({ ...settings, newAirdropAlerts: checked })}
            />
          </div>

          <Separator className="bg-white/10" />

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-white">Deadline Reminders</Label>
              <p className="text-sm text-gray-400">Remind me before airdrop deadlines</p>
            </div>
            <Switch
              checked={settings.deadlineReminders}
              onCheckedChange={(checked) => setSettings({ ...settings, deadlineReminders: checked })}
            />
          </div>
        </div>
      </motion.div>

      {/* Appearance section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass-card p-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Globe className="w-5 h-5 text-neon-green" />
          Appearance
        </h2>

        <div className="flex items-center justify-between">
          <div>
            <Label className="text-white">Dark Mode</Label>
            <p className="text-sm text-gray-400">Use dark theme (recommended)</p>
          </div>
          <Switch
            checked={settings.darkMode}
            onCheckedChange={(checked) => setSettings({ ...settings, darkMode: checked })}
          />
        </div>
      </motion.div>

      <WalletConnectModal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        onSuccess={() => {
          setWalletModalOpen(false);
          fetchWallets();
        }}
      />
    </div>
  );
};

export default Settings;

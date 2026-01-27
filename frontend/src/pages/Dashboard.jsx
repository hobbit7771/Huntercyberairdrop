import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Target, 
  Wallet, 
  TrendingUp, 
  Clock, 
  Zap,
  ArrowUpRight,
  ChevronRight,
  Activity
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import StatsCard from '@/components/StatsCard';
import AirdropCard from '@/components/AirdropCard';
import api from '@/lib/api';
import { toast } from 'sonner';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [featuredAirdrops, setFeaturedAirdrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wallets, setWallets] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, airdropsRes, walletsRes] = await Promise.all([
        api.get('/stats/dashboard'),
        api.get('/airdrops/featured/list'),
        api.get('/wallets')
      ]);
      setStats(statsRes.data);
      setFeaturedAirdrops(airdropsRes.data);
      setWallets(walletsRes.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinAirdrop = async (airdrop) => {
    if (wallets.length === 0) {
      toast.error('Please connect a wallet first');
      return;
    }

    try {
      await api.post(`/participations?airdrop_id=${airdrop.id}&wallet_address=${wallets[0].address}`);
      toast.success(`Successfully joined ${airdrop.name}!`);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to join airdrop');
    }
  };

  // Mock chart data
  const chartData = [
    { name: 'Jan', value: 450 },
    { name: 'Feb', value: 720 },
    { name: 'Mar', value: 980 },
    { name: 'Apr', value: 1250 },
    { name: 'May', value: 1580 },
    { name: 'Jun', value: 1890 },
  ];

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-2 border-neon-blue/30 border-t-neon-blue rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="dashboard">
      {/* Welcome section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden glass-card p-8"
      >
        <div className="absolute inset-0 holographic opacity-20" />
        <div className="relative z-10">
          <h1 className="text-3xl md:text-4xl font-orbitron font-bold text-white mb-2">
            Welcome back, <span className="gradient-text">{user?.username}</span>
          </h1>
          <p className="text-gray-400 text-lg">
            Your airdrop hunting dashboard is ready. Let's maximize your rewards.
          </p>
        </div>
        <div className="absolute right-8 top-1/2 -translate-y-1/2 opacity-10">
          <Zap className="w-40 h-40 text-neon-blue" />
        </div>
      </motion.div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Active Airdrops"
          value={stats?.active_airdrops || 0}
          change="+5 this week"
          icon={Target}
          color="blue"
          delay={0}
        />
        <StatsCard
          title="My Participations"
          value={stats?.user_participations || 0}
          icon={Activity}
          color="pink"
          delay={0.1}
        />
        <StatsCard
          title="Est. Rewards"
          value={stats?.estimated_rewards || '$0'}
          change={stats?.portfolio_growth}
          icon={TrendingUp}
          color="green"
          delay={0.2}
        />
        <StatsCard
          title="Wallets Connected"
          value={stats?.wallets_connected || 0}
          icon={Wallet}
          color="purple"
          delay={0.3}
        />
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Portfolio chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 glass-card p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-orbitron font-bold text-white">
                Rewards Tracking
              </h2>
              <p className="text-sm text-gray-400">Estimated value over time</p>
            </div>
            <Badge variant="outline" className="border-neon-green/30 text-neon-green">
              +24.5%
            </Badge>
          </div>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00f0ff" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#00f0ff" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis 
                  dataKey="name" 
                  stroke="#6b7280"
                  tick={{ fill: '#6b7280' }}
                />
                <YAxis 
                  stroke="#6b7280"
                  tick={{ fill: '#6b7280' }}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a0e27',
                    border: '1px solid rgba(0, 240, 255, 0.3)',
                    borderRadius: 0,
                  }}
                  labelStyle={{ color: '#fff' }}
                  itemStyle={{ color: '#00f0ff' }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#00f0ff"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorValue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Quick actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6"
        >
          <h2 className="text-xl font-orbitron font-bold text-white mb-6">
            Quick Actions
          </h2>
          
          <div className="space-y-3">
            <Link to="/airdrops">
              <Button
                variant="outline"
                className="w-full justify-between border-neon-blue/30 hover:border-neon-blue hover:bg-neon-blue/10"
              >
                <span className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-neon-blue" />
                  Browse Airdrops
                </span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </Link>
            
            <Link to="/participations">
              <Button
                variant="outline"
                className="w-full justify-between border-neon-pink/30 hover:border-neon-pink hover:bg-neon-pink/10"
              >
                <span className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-neon-pink" />
                  My Participations
                </span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </Link>
            
            <Link to="/analytics">
              <Button
                variant="outline"
                className="w-full justify-between border-neon-purple/30 hover:border-neon-purple hover:bg-neon-purple/10"
              >
                <span className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-neon-purple" />
                  View Analytics
                </span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </Link>
            
            <Link to="/settings">
              <Button
                variant="outline"
                className="w-full justify-between border-neon-green/30 hover:border-neon-green hover:bg-neon-green/10"
              >
                <span className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-neon-green" />
                  Manage Wallets
                </span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          {/* Hot tip */}
          <div className="mt-6 p-4 bg-neon-yellow/10 border border-neon-yellow/30">
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-neon-yellow flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-neon-yellow">Pro Tip</p>
                <p className="text-xs text-gray-400 mt-1">
                  Connect multiple wallets to maximize your airdrop eligibility across different chains.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Featured airdrops */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-orbitron font-bold text-white">
              Featured Airdrops
            </h2>
            <p className="text-sm text-gray-400">Top opportunities with highest reliability scores</p>
          </div>
          <Link to="/airdrops">
            <Button variant="ghost" className="text-neon-blue hover:text-neon-blue/80">
              View All
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredAirdrops.map((airdrop, index) => (
            <AirdropCard
              key={airdrop.id}
              airdrop={airdrop}
              delay={0.1 * index}
              onJoin={handleJoinAirdrop}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default Dashboard;

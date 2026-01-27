import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Wallet, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import api from '@/lib/api';
import {
  PieChart as RechartsPie,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area
} from 'recharts';

const Portfolio = () => {
  const [analytics, setAnalytics] = useState(null);
  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [analyticsRes, walletsRes] = await Promise.all([
        api.get('/stats/analytics'),
        api.get('/wallets')
      ]);
      setAnalytics(analyticsRes.data);
      setWallets(walletsRes.data);
    } catch (error) {
      console.error('Failed to fetch portfolio data:', error);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#00f0ff', '#ff006e', '#b400ff', '#00ff9d', '#ffd700'];

  const categoryData = analytics?.category_breakdown 
    ? Object.entries(analytics.category_breakdown).map(([name, value], index) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
        color: COLORS[index % COLORS.length]
      }))
    : [];

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-2 border-neon-blue/30 border-t-neon-blue rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading portfolio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="portfolio-page">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-orbitron font-bold text-white flex items-center gap-3">
          <PieChart className="w-8 h-8 text-neon-purple" />
          Portfolio Analysis
        </h1>
        <p className="text-gray-400 mt-1">
          Overview of your airdrop portfolio and performance
        </p>
      </motion.div>

      {/* Main stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm text-gray-400 uppercase tracking-wider">Total Value</h3>
            <Badge variant="outline" className="text-neon-green border-neon-green/30">
              <ArrowUpRight className="w-3 h-3 mr-1" />
              +24.5%
            </Badge>
          </div>
          <p className="text-3xl font-orbitron font-bold text-white">$2,890</p>
          <p className="text-sm text-gray-400 mt-2">Estimated from {analytics?.total_participations || 0} participations</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm text-gray-400 uppercase tracking-wider">Success Rate</h3>
          </div>
          <p className="text-3xl font-orbitron font-bold text-neon-green">
            {analytics?.success_rate || 0}%
          </p>
          <p className="text-sm text-gray-400 mt-2">Based on historical claims</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm text-gray-400 uppercase tracking-wider">Active Wallets</h3>
          </div>
          <p className="text-3xl font-orbitron font-bold text-white">{wallets.length}</p>
          <p className="text-sm text-gray-400 mt-2">Connected across {new Set(wallets.map(w => w.chain_name)).size} chains</p>
        </motion.div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Category Breakdown</h3>
          {categoryData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPie>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0a0e27',
                      border: '1px solid rgba(0, 240, 255, 0.3)',
                      borderRadius: 0,
                    }}
                  />
                  <Legend
                    formatter={(value) => <span className="text-gray-300">{value}</span>}
                  />
                </RechartsPie>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center">
              <p className="text-gray-400">No participation data yet</p>
            </div>
          )}
        </motion.div>

        {/* Monthly rewards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Monthly Performance</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.monthly_data || []}>
                <defs>
                  <linearGradient id="colorRewards" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00f0ff" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#00f0ff" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="month" stroke="#6b7280" tick={{ fill: '#6b7280' }} />
                <YAxis stroke="#6b7280" tick={{ fill: '#6b7280' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a0e27',
                    border: '1px solid rgba(0, 240, 255, 0.3)',
                    borderRadius: 0,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="rewards"
                  stroke="#00f0ff"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRewards)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Connected wallets */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="glass-card p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-6">Connected Wallets</h3>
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
                  <div className="w-10 h-10 bg-cyber-gradient rounded flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-black" />
                  </div>
                  <div>
                    <p className="font-mono text-white">{formatAddress(wallet.address)}</p>
                    <p className="text-sm text-gray-400">{wallet.connector_type}</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="outline" className="border-neon-green/30 text-neon-green">
                    {wallet.chain_name}
                  </Badge>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Wallet className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No wallets connected</p>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Portfolio;

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  PieChart, 
  Wallet, 
  TrendingUp, 
  ArrowUpRight, 
  Activity,
  Zap,
  Target,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useAccount } from 'wagmi';
import api from '@/lib/api';
import {
  PieChart as RechartsPie,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';

const Portfolio = () => {
  const { address, isConnected } = useAccount();
  const [analytics, setAnalytics] = useState(null);
  const [wallets, setWallets] = useState([]);
  const [walletAnalysis, setWalletAnalysis] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (isConnected && address) {
      analyzeConnectedWallet();
    }
  }, [isConnected, address]);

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

  const analyzeConnectedWallet = async () => {
    if (!address) return;
    
    setAnalyzing(true);
    try {
      const [analysisRes, recsRes] = await Promise.all([
        api.get(`/wallets/${address}/analyze?chain=ethereum`),
        api.get(`/wallets/${address}/recommendations`)
      ]);
      setWalletAnalysis(analysisRes.data);
      setRecommendations(recsRes.data.personalized_recommendations || []);
    } catch (error) {
      console.error('Failed to analyze wallet:', error);
    } finally {
      setAnalyzing(false);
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

  const formatAddress = (addr) => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const getScoreColor = (score) => {
    if (score >= 70) return 'text-neon-green';
    if (score >= 40) return 'text-neon-yellow';
    return 'text-neon-pink';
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
          Analyze your wallets and optimize airdrop farming
        </p>
      </motion.div>

      {/* Wallet Analysis Section */}
      {isConnected && address && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-neon-blue" />
                Wallet Analysis
              </h2>
              <p className="text-sm text-gray-400 font-mono">{formatAddress(address)}</p>
            </div>
            <Button
              onClick={analyzeConnectedWallet}
              disabled={analyzing}
              className="bg-cyber-gradient text-black font-bold"
            >
              {analyzing ? 'Analyzing...' : 'Refresh Analysis'}
            </Button>
          </div>

          {walletAnalysis ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
                <div className="glass-card p-4 text-center">
                  <p className="text-xs text-gray-400 mb-2">Activity Score</p>
                  <p className={`text-2xl font-orbitron font-bold ${getScoreColor(walletAnalysis.activity_score)}`}>
                    {walletAnalysis.activity_score}
                  </p>
                  <Progress 
                    value={walletAnalysis.activity_score} 
                    className="h-1.5 mt-2 bg-white/10" 
                  />
                </div>
                <div className="glass-card p-4 text-center">
                  <p className="text-xs text-gray-400 mb-2">Transactions</p>
                  <p className="text-2xl font-orbitron font-bold text-white">
                    {walletAnalysis.total_transactions}
                  </p>
                </div>
                <div className="glass-card p-4 text-center">
                  <p className="text-xs text-gray-400 mb-2">Protocols</p>
                  <p className="text-2xl font-orbitron font-bold text-neon-blue">
                    {walletAnalysis.unique_contracts}
                  </p>
                </div>
                <div className="glass-card p-4 text-center">
                  <p className="text-xs text-gray-400 mb-2">Token Transfers</p>
                  <p className="text-2xl font-orbitron font-bold text-neon-pink">
                    {walletAnalysis.token_transfers || 0}
                  </p>
                </div>
                <div className="glass-card p-4 text-center">
                  <p className="text-xs text-gray-400 mb-2">NFT Activity</p>
                  <p className="text-2xl font-orbitron font-bold text-neon-purple">
                    {walletAnalysis.nft_transfers || 0}
                  </p>
                </div>
                <div className="glass-card p-4 text-center">
                  <p className="text-xs text-gray-400 mb-2">Gas Spent</p>
                  <p className="text-2xl font-orbitron font-bold text-neon-yellow">
                    {walletAnalysis.gas_spent_eth || 0} Ξ
                  </p>
                </div>
              </div>

              {/* DeFi Activity */}
              {walletAnalysis.defi_activity?.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-white mb-3">DeFi Activity Detected</h3>
                  <div className="flex flex-wrap gap-2">
                    {walletAnalysis.defi_activity.map((activity, index) => (
                      <Badge 
                        key={index}
                        variant="outline" 
                        className="border-neon-blue/30 text-neon-blue"
                      >
                        {activity}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Wallet Age Info */}
              <div className="glass-card p-4 mb-6 flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Wallet Age</p>
                  <p className="text-xl font-semibold text-white">{walletAnalysis.wallet_age_days} days</p>
                </div>
                {walletAnalysis.wallet_age_days >= 180 ? (
                  <Badge className="bg-neon-green/20 text-neon-green">Mature Wallet ✓</Badge>
                ) : walletAnalysis.wallet_age_days >= 90 ? (
                  <Badge className="bg-neon-yellow/20 text-neon-yellow">Good Age</Badge>
                ) : (
                  <Badge className="bg-neon-pink/20 text-neon-pink">New Wallet</Badge>
                )}
              </div>
            </>
          ) : analyzing ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-2 border-neon-blue/30 border-t-neon-blue rounded-full animate-spin" />
            </div>
          ) : null}

          {/* Recommendations */}
          {walletAnalysis?.recommendations && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-neon-yellow" />
                Recommendations to Improve
              </h3>
              <div className="space-y-2">
                {walletAnalysis.recommendations.map((rec, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-white/5">
                    <AlertCircle className="w-4 h-4 text-neon-yellow flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-gray-300">{rec}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Eligible airdrops */}
          {walletAnalysis?.eligible_airdrop_details?.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
                <CheckCircle className="w-4 h-4 text-neon-green" />
                Potentially Eligible For
              </h3>
              <div className="flex flex-wrap gap-2">
                {walletAnalysis.eligible_airdrop_details.map((airdrop) => (
                  <Badge 
                    key={airdrop.id}
                    variant="outline" 
                    className="border-neon-green/30 text-neon-green"
                  >
                    {airdrop.name} ({airdrop.estimated_reward})
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Personalized Recommendations */}
      {recommendations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-6"
        >
          <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
            <Target className="w-5 h-5 text-neon-pink" />
            Recommended Airdrops for You
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recommendations.map((airdrop, index) => (
              <motion.div
                key={airdrop.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-4 hover:border-neon-blue/50 transition-colors"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-cyber-gray-light rounded flex items-center justify-center">
                    {airdrop.logo_url ? (
                      <img src={airdrop.logo_url} alt={airdrop.name} className="w-6 h-6" />
                    ) : (
                      <Target className="w-5 h-5 text-neon-blue" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-white">{airdrop.name}</p>
                    <p className="text-xs text-gray-400">{airdrop.blockchain}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <Badge variant="outline" className="text-neon-green border-neon-green/30 text-xs">
                    {airdrop.potential}
                  </Badge>
                  <span className="text-sm text-neon-yellow">{airdrop.estimated_reward}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Main stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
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
          <p className="text-sm text-gray-400 mt-2">From {analytics?.total_participations || 0} participations</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-6"
        >
          <h3 className="text-sm text-gray-400 uppercase tracking-wider mb-4">Success Rate</h3>
          <p className="text-3xl font-orbitron font-bold text-neon-green">{analytics?.success_rate || 0}%</p>
          <p className="text-sm text-gray-400 mt-2">Based on historical claims</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6"
        >
          <h3 className="text-sm text-gray-400 uppercase tracking-wider mb-4">Connected Wallets</h3>
          <p className="text-3xl font-orbitron font-bold text-white">{wallets.length}</p>
          <p className="text-sm text-gray-400 mt-2">
            Across {new Set(wallets.map(w => w.chain_name)).size} chains
          </p>
        </motion.div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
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
                  <Legend formatter={(value) => <span className="text-gray-300">{value}</span>} />
                </RechartsPie>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center">
              <p className="text-gray-400">Start participating to see breakdown</p>
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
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

      {/* Connected wallets list */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="glass-card p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-6">Connected Wallets</h3>
        {wallets.length > 0 ? (
          <div className="space-y-3">
            {wallets.map((wallet, index) => (
              <div
                key={wallet.id}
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
                <Badge variant="outline" className="border-neon-green/30 text-neon-green">
                  {wallet.chain_name}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Wallet className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No wallets connected yet</p>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Portfolio;

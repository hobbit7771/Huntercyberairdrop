import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Target, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import api from '@/lib/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

const Analytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await api.get('/stats/analytics');
      setAnalytics(response.data);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#00f0ff', '#ff006e', '#b400ff', '#00ff9d', '#ffd700'];

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-2 border-neon-blue/30 border-t-neon-blue rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading analytics...</p>
        </div>
      </div>
    );
  }

  const categoryData = analytics?.category_breakdown 
    ? Object.entries(analytics.category_breakdown).map(([name, value], index) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
        color: COLORS[index % COLORS.length]
      }))
    : [];

  return (
    <div className="space-y-6" data-testid="analytics-page">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-orbitron font-bold text-white flex items-center gap-3">
          <BarChart3 className="w-8 h-8 text-neon-yellow" />
          Analytics
        </h1>
        <p className="text-gray-400 mt-1">
          Detailed insights into your airdrop hunting performance
        </p>
      </motion.div>

      {/* Key metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6"
        >
          <div className="flex items-center gap-3 mb-3">
            <Target className="w-5 h-5 text-neon-blue" />
            <span className="text-sm text-gray-400">Total Participations</span>
          </div>
          <p className="text-3xl font-orbitron font-bold text-white">
            {analytics?.total_participations || 0}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-6"
        >
          <div className="flex items-center gap-3 mb-3">
            <TrendingUp className="w-5 h-5 text-neon-green" />
            <span className="text-sm text-gray-400">Success Rate</span>
          </div>
          <p className="text-3xl font-orbitron font-bold text-neon-green">
            {analytics?.success_rate || 0}%
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6"
        >
          <div className="flex items-center gap-3 mb-3">
            <Calendar className="w-5 h-5 text-neon-pink" />
            <span className="text-sm text-gray-400">Avg. Monthly</span>
          </div>
          <p className="text-3xl font-orbitron font-bold text-white">
            {Math.round((analytics?.monthly_data?.reduce((acc, m) => acc + m.participations, 0) || 0) / 6)}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-6"
        >
          <div className="flex items-center gap-3 mb-3">
            <BarChart3 className="w-5 h-5 text-neon-purple" />
            <span className="text-sm text-gray-400">Total Rewards</span>
          </div>
          <p className="text-3xl font-orbitron font-bold text-neon-yellow">
            ${analytics?.monthly_data?.reduce((acc, m) => acc + m.rewards, 0)?.toLocaleString() || 0}
          </p>
        </motion.div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly participations */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Monthly Participations</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.monthly_data || []}>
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
                <Bar dataKey="participations" fill="#00f0ff" radius={[0, 0, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Rewards trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Rewards Trend</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics?.monthly_data || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="month" stroke="#6b7280" tick={{ fill: '#6b7280' }} />
                <YAxis stroke="#6b7280" tick={{ fill: '#6b7280' }} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a0e27',
                    border: '1px solid rgba(255, 0, 110, 0.3)',
                    borderRadius: 0,
                  }}
                  formatter={(value) => [`$${value}`, 'Rewards']}
                />
                <Line 
                  type="monotone" 
                  dataKey="rewards" 
                  stroke="#ff006e" 
                  strokeWidth={2}
                  dot={{ fill: '#ff006e', strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Category distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Category Distribution</h3>
          {categoryData.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={{ stroke: '#6b7280' }}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0a0e27',
                      border: '1px solid rgba(180, 0, 255, 0.3)',
                      borderRadius: 0,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex items-center justify-center">
              <p className="text-gray-400">No category data available</p>
            </div>
          )}
        </motion.div>

        {/* Activity summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Activity Summary</h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-white/5">
              <span className="text-gray-400">Most active month</span>
              <span className="text-white font-semibold">
                {analytics?.monthly_data?.reduce((max, m) => 
                  m.participations > max.participations ? m : max, 
                  { month: '-', participations: 0 }
                )?.month || '-'}
              </span>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-white/5">
              <span className="text-gray-400">Best performing month</span>
              <span className="text-neon-green font-semibold">
                {analytics?.monthly_data?.reduce((max, m) => 
                  m.rewards > max.rewards ? m : max, 
                  { month: '-', rewards: 0 }
                )?.month || '-'} (${analytics?.monthly_data?.reduce((max, m) => 
                  m.rewards > max.rewards ? m : max, 
                  { rewards: 0 }
                )?.rewards?.toLocaleString() || 0})
              </span>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-white/5">
              <span className="text-gray-400">Growth rate (3 months)</span>
              <Badge variant="outline" className="text-neon-green border-neon-green/30">
                +34.2%
              </Badge>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-white/5">
              <span className="text-gray-400">Avg. reward per participation</span>
              <span className="text-neon-yellow font-semibold">
                ${Math.round((analytics?.monthly_data?.reduce((acc, m) => acc + m.rewards, 0) || 0) / 
                  Math.max(analytics?.total_participations || 1, 1)).toLocaleString()}
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Analytics;

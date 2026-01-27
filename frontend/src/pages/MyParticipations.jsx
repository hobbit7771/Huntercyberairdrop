import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  Activity, 
  CheckCircle, 
  Clock, 
  TrendingUp,
  ExternalLink,
  MoreHorizontal
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

const MyParticipations = () => {
  const [participations, setParticipations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchParticipations();
  }, []);

  const fetchParticipations = async () => {
    try {
      const response = await api.get('/participations');
      setParticipations(response.data);
    } catch (error) {
      console.error('Failed to fetch participations:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-neon-green/20 text-neon-green border-neon-green/30';
      case 'pending':
        return 'bg-neon-yellow/20 text-neon-yellow border-neon-yellow/30';
      case 'claimed':
        return 'bg-neon-purple/20 text-neon-purple border-neon-purple/30';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  // Calculate stats
  const totalParticipations = participations.length;
  const completedCount = participations.filter(p => p.status === 'completed' || p.status === 'claimed').length;
  const pendingCount = participations.filter(p => p.status === 'pending').length;

  return (
    <div className="space-y-6" data-testid="my-participations-page">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-orbitron font-bold text-white flex items-center gap-3">
          <Activity className="w-8 h-8 text-neon-pink" />
          My Participations
        </h1>
        <p className="text-gray-400 mt-1">
          Track and manage your airdrop participations
        </p>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-neon-blue/20 flex items-center justify-center">
            <Activity className="w-6 h-6 text-neon-blue" />
          </div>
          <div>
            <p className="text-sm text-gray-400">Total</p>
            <p className="text-2xl font-orbitron font-bold text-white">{totalParticipations}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-neon-green/20 flex items-center justify-center">
            <CheckCircle className="w-6 h-6 text-neon-green" />
          </div>
          <div>
            <p className="text-sm text-gray-400">Completed</p>
            <p className="text-2xl font-orbitron font-bold text-white">{completedCount}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-neon-yellow/20 flex items-center justify-center">
            <Clock className="w-6 h-6 text-neon-yellow" />
          </div>
          <div>
            <p className="text-sm text-gray-400">In Progress</p>
            <p className="text-2xl font-orbitron font-bold text-white">{pendingCount}</p>
          </div>
        </div>
      </motion.div>

      {/* Participations list */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="glass-card p-6 h-40 animate-pulse" />
          ))}
        </div>
      ) : participations.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-20 glass-card"
        >
          <Wallet className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No participations yet</h3>
          <p className="text-gray-400 mb-4">Start hunting for airdrops to see them here</p>
          <Button
            className="bg-cyber-gradient text-black font-bold"
            onClick={() => window.location.href = '/airdrops'}
          >
            Browse Airdrops
          </Button>
        </motion.div>
      ) : (
        <div className="space-y-4">
          {participations.map((participation, index) => (
            <motion.div
              key={participation.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * index }}
              className="glass-card p-6"
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                {/* Project info */}
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-14 h-14 bg-cyber-gray-light rounded flex items-center justify-center flex-shrink-0">
                    {participation.airdrop?.logo_url ? (
                      <img
                        src={participation.airdrop.logo_url}
                        alt={participation.airdrop.name}
                        className="w-8 h-8 object-contain"
                      />
                    ) : (
                      <span className="text-2xl">🎯</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-bold text-white truncate">
                        {participation.airdrop?.name || 'Unknown Airdrop'}
                      </h3>
                      <Badge variant="outline" className={cn('text-xs', getStatusColor(participation.status))}>
                        {participation.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <span className="font-mono">{formatAddress(participation.wallet_address)}</span>
                      <span>•</span>
                      <span>Joined {formatDate(participation.joined_at)}</span>
                    </div>
                  </div>
                </div>

                {/* Progress */}
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-gray-400">Tasks Progress</span>
                    <span className="text-white font-mono">
                      {participation.tasks_completed}/{participation.total_tasks}
                    </span>
                  </div>
                  <Progress 
                    value={(participation.tasks_completed / Math.max(participation.total_tasks, 1)) * 100} 
                    className="h-2 bg-white/10"
                  />
                </div>

                {/* Reward & actions */}
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm text-gray-400">Est. Reward</p>
                    <p className="text-lg font-bold text-neon-green">
                      {participation.estimated_reward}
                    </p>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="text-gray-400">
                        <MoreHorizontal className="w-5 h-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-cyber-gray border-white/10">
                      <DropdownMenuItem>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Update Progress
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <ExternalLink className="w-4 h-4 mr-2" />
                        View Project
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyParticipations;

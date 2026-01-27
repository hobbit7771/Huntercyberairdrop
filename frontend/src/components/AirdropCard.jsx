import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, 
  Users, 
  Shield, 
  ExternalLink, 
  ChevronRight,
  Zap,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import AirdropDetailModal from './AirdropDetailModal';

const AirdropCard = ({ airdrop, delay = 0, onJoin }) => {
  const [detailOpen, setDetailOpen] = useState(false);

  const getPotentialColor = (potential) => {
    switch (potential) {
      case 'high':
        return 'bg-neon-green/20 text-neon-green border-neon-green/30';
      case 'medium':
        return 'bg-neon-yellow/20 text-neon-yellow border-neon-yellow/30';
      case 'low':
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-neon-green/20 text-neon-green';
      case 'upcoming':
        return 'bg-neon-blue/20 text-neon-blue';
      case 'ended':
        return 'bg-gray-500/20 text-gray-400';
      case 'distributed':
        return 'bg-neon-purple/20 text-neon-purple';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'retroactive':
        return '🔄';
      case 'task-based':
        return '✅';
      case 'snapshot':
        return '📸';
      case 'lottery':
        return '🎰';
      default:
        return '🎯';
    }
  };

  const formatDeadline = (deadline) => {
    if (!deadline) return 'TBD';
    const date = new Date(deadline);
    const now = new Date();
    const diff = date - now;
    
    if (diff < 0) return 'Ended';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    if (days < 7) return `${days} days`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.4 }}
        whileHover={{ y: -4 }}
        className="group glass-card overflow-hidden transition-all duration-300 hover:border-neon-blue/50"
        data-testid={`airdrop-card-${airdrop.id}`}
      >
        {/* Tracing beam effect */}
        <div className="absolute top-0 left-0 right-0 h-px overflow-hidden">
          <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-neon-blue to-transparent translate-x-[-100%] group-hover:translate-x-[400%] transition-transform duration-1000" />
        </div>

        {/* Header */}
        <div className="relative p-4 border-b border-white/5">
          <div className="flex items-start gap-3">
            {/* Logo */}
            <div className="relative w-12 h-12 bg-cyber-gray-light rounded flex items-center justify-center overflow-hidden flex-shrink-0">
              {airdrop.logo_url ? (
                <img 
                  src={airdrop.logo_url} 
                  alt={airdrop.name}
                  className="w-8 h-8 object-contain"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div className="w-full h-full items-center justify-center text-xl hidden">
                {getCategoryIcon(airdrop.category)}
              </div>
            </div>

            {/* Title & badges */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-bold text-white truncate group-hover:text-neon-blue transition-colors">
                  {airdrop.name}
                </h3>
                <Badge variant="outline" className={cn('text-xs', getStatusColor(airdrop.status))}>
                  {airdrop.status}
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <span className="font-mono">{airdrop.symbol}</span>
                <span>•</span>
                <span>{airdrop.blockchain}</span>
              </div>
            </div>

            {/* Reliability score */}
            <div className="flex flex-col items-center">
              <div className={cn(
                'w-10 h-10 rounded flex items-center justify-center font-bold text-sm',
                airdrop.reliability_score >= 80 ? 'bg-neon-green/20 text-neon-green' :
                airdrop.reliability_score >= 60 ? 'bg-neon-yellow/20 text-neon-yellow' :
                'bg-red-500/20 text-red-400'
              )}>
                {airdrop.reliability_score}
              </div>
              <span className="text-[10px] text-gray-500 mt-1">SCORE</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Description */}
          <p className="text-sm text-gray-400 line-clamp-2">
            {airdrop.description}
          </p>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center p-2 bg-white/5 rounded">
              <p className="text-xs text-gray-500">Potential</p>
              <Badge variant="outline" className={cn('mt-1 text-xs', getPotentialColor(airdrop.potential))}>
                {airdrop.potential?.toUpperCase()}
              </Badge>
            </div>
            <div className="text-center p-2 bg-white/5 rounded">
              <p className="text-xs text-gray-500">Reward</p>
              <p className="text-xs font-semibold text-white mt-1 truncate">
                {airdrop.estimated_reward}
              </p>
            </div>
            <div className="text-center p-2 bg-white/5 rounded">
              <p className="text-xs text-gray-500">Deadline</p>
              <p className="text-xs font-semibold text-neon-blue mt-1">
                {formatDeadline(airdrop.deadline)}
              </p>
            </div>
          </div>

          {/* Participants & difficulty */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-gray-400">
              <Users className="w-4 h-4" />
              <span>{airdrop.total_participants?.toLocaleString()} joined</span>
            </div>
            <Badge variant="outline" className={cn(
              'text-xs',
              airdrop.difficulty === 'easy' ? 'border-neon-green/30 text-neon-green' :
              airdrop.difficulty === 'medium' ? 'border-neon-yellow/30 text-neon-yellow' :
              'border-neon-pink/30 text-neon-pink'
            )}>
              {airdrop.difficulty}
            </Badge>
          </div>

          {/* Tasks progress placeholder */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400">Tasks</span>
              <span className="text-gray-400">{airdrop.tasks_count} required</span>
            </div>
            <Progress value={0} className="h-1.5 bg-white/10" />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 pt-0 flex gap-2">
          <Button
            variant="outline"
            className="flex-1 border-white/10 hover:border-neon-blue/50 hover:bg-neon-blue/10"
            onClick={() => setDetailOpen(true)}
            data-testid={`airdrop-details-btn-${airdrop.id}`}
          >
            Details
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
          {airdrop.status === 'active' && (
            <Button
              className="flex-1 bg-cyber-gradient text-black font-bold hover:opacity-90"
              onClick={() => onJoin?.(airdrop)}
              data-testid={`airdrop-join-btn-${airdrop.id}`}
            >
              <Zap className="w-4 h-4 mr-1" />
              Join
            </Button>
          )}
        </div>
      </motion.div>

      <AirdropDetailModal
        airdrop={airdrop}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        onJoin={onJoin}
      />
    </>
  );
};

export default AirdropCard;

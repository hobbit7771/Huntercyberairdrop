import { motion } from 'framer-motion';
import { 
  X, 
  ExternalLink, 
  Users, 
  Clock, 
  Shield, 
  CheckCircle,
  Zap,
  Twitter,
  MessageCircle,
  Globe
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { cn } from '@/lib/utils';

const AirdropDetailModal = ({ airdrop, open, onClose, onJoin }) => {
  if (!airdrop) return null;

  const getPotentialColor = (potential) => {
    switch (potential) {
      case 'high':
        return 'text-neon-green';
      case 'medium':
        return 'text-neon-yellow';
      default:
        return 'text-gray-400';
    }
  };

  const formatDeadline = (deadline) => {
    if (!deadline) return 'TBD';
    const date = new Date(deadline);
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl bg-cyber-gray border-white/10 p-0 overflow-hidden max-h-[90vh]">
        <VisuallyHidden>
          <DialogTitle>{airdrop?.name} Airdrop Details</DialogTitle>
          <DialogDescription>Detailed information about {airdrop?.name} airdrop including requirements and rewards</DialogDescription>
        </VisuallyHidden>
        {/* Header with gradient */}
        <div className="relative h-40 bg-gradient-to-br from-neon-blue/20 via-neon-purple/20 to-neon-pink/20 overflow-hidden">
          <div className="absolute inset-0 holographic opacity-30" />
          
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-black/50 rounded text-gray-400 hover:text-white transition-colors z-10"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Logo and title */}
          <div className="absolute bottom-4 left-6 flex items-end gap-4">
            <div className="w-20 h-20 bg-cyber-gray rounded-lg flex items-center justify-center border border-white/10">
              {airdrop.logo_url ? (
                <img 
                  src={airdrop.logo_url} 
                  alt={airdrop.name}
                  className="w-12 h-12 object-contain"
                />
              ) : (
                <span className="text-3xl">🎯</span>
              )}
            </div>
            <div className="pb-1">
              <h2 className="text-2xl font-orbitron font-bold text-white">
                {airdrop.name}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-gray-400 font-mono">{airdrop.symbol}</span>
                <Badge variant="outline" className={cn(
                  'text-xs',
                  airdrop.status === 'active' ? 'bg-neon-green/20 text-neon-green' :
                  airdrop.status === 'upcoming' ? 'bg-neon-blue/20 text-neon-blue' :
                  'bg-gray-500/20 text-gray-400'
                )}>
                  {airdrop.status}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <ScrollArea className="max-h-[calc(90vh-10rem)]">
          <div className="p-6 space-y-6">
            {/* Stats grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="glass-card p-4 text-center">
                <Shield className="w-5 h-5 text-neon-blue mx-auto mb-2" />
                <p className="text-xs text-gray-400 mb-1">Reliability</p>
                <p className={cn(
                  'text-xl font-bold',
                  airdrop.reliability_score >= 80 ? 'text-neon-green' :
                  airdrop.reliability_score >= 60 ? 'text-neon-yellow' :
                  'text-red-400'
                )}>
                  {airdrop.reliability_score}%
                </p>
              </div>
              <div className="glass-card p-4 text-center">
                <Users className="w-5 h-5 text-neon-pink mx-auto mb-2" />
                <p className="text-xs text-gray-400 mb-1">Participants</p>
                <p className="text-xl font-bold text-white">
                  {airdrop.total_participants?.toLocaleString()}
                </p>
              </div>
              <div className="glass-card p-4 text-center">
                <Zap className="w-5 h-5 text-neon-purple mx-auto mb-2" />
                <p className="text-xs text-gray-400 mb-1">Potential</p>
                <p className={cn('text-xl font-bold uppercase', getPotentialColor(airdrop.potential))}>
                  {airdrop.potential}
                </p>
              </div>
              <div className="glass-card p-4 text-center">
                <Clock className="w-5 h-5 text-neon-yellow mx-auto mb-2" />
                <p className="text-xs text-gray-400 mb-1">Deadline</p>
                <p className="text-sm font-semibold text-white">
                  {formatDeadline(airdrop.deadline)}
                </p>
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">About</h3>
              <p className="text-gray-400 leading-relaxed">
                {airdrop.description}
              </p>
            </div>

            {/* Estimated reward */}
            <div className="glass-card p-4 border-neon-green/30">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Estimated Reward</p>
                  <p className="text-2xl font-orbitron font-bold text-neon-green">
                    {airdrop.estimated_reward}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-400">Reward Type</p>
                  <p className="text-lg font-semibold text-white">{airdrop.reward_type}</p>
                </div>
              </div>
            </div>

            {/* Requirements */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-3">Requirements</h3>
              <div className="space-y-2">
                {airdrop.requirements?.map((req, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center gap-3 p-3 bg-white/5"
                  >
                    <div className="w-6 h-6 rounded-full bg-neon-blue/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs text-neon-blue font-bold">{index + 1}</span>
                    </div>
                    <span className="text-gray-300">{req}</span>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Info grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-sm text-gray-400">Category</p>
                <Badge variant="outline" className="text-neon-purple border-neon-purple/30">
                  {airdrop.category}
                </Badge>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-gray-400">Blockchain</p>
                <p className="text-white font-semibold">{airdrop.blockchain}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-gray-400">Difficulty</p>
                <Badge variant="outline" className={cn(
                  airdrop.difficulty === 'easy' ? 'text-neon-green border-neon-green/30' :
                  airdrop.difficulty === 'medium' ? 'text-neon-yellow border-neon-yellow/30' :
                  'text-neon-pink border-neon-pink/30'
                )}>
                  {airdrop.difficulty}
                </Badge>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-gray-400">Tasks</p>
                <p className="text-white font-semibold">{airdrop.tasks_count} tasks</p>
              </div>
            </div>

            {/* Social links */}
            {airdrop.social_links && (
              <div>
                <h3 className="text-lg font-semibold text-white mb-3">Links</h3>
                <div className="flex gap-3">
                  {airdrop.social_links.twitter && (
                    <a
                      href={airdrop.social_links.twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-neon-blue/10 transition-colors"
                    >
                      <Twitter className="w-4 h-4 text-neon-blue" />
                      <span className="text-sm text-white">Twitter</span>
                    </a>
                  )}
                  {airdrop.social_links.discord && (
                    <a
                      href={airdrop.social_links.discord}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-neon-purple/10 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-neon-purple" />
                      <span className="text-sm text-white">Discord</span>
                    </a>
                  )}
                  {airdrop.social_links.website && (
                    <a
                      href={airdrop.social_links.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-neon-pink/10 transition-colors"
                    >
                      <Globe className="w-4 h-4 text-neon-pink" />
                      <span className="text-sm text-white">Website</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3 pt-4 border-t border-white/10">
              <Button
                variant="outline"
                className="flex-1 border-white/10"
                onClick={onClose}
              >
                Close
              </Button>
              {airdrop.status === 'active' && (
                <Button
                  className="flex-1 bg-cyber-gradient text-black font-bold hover:opacity-90"
                  onClick={() => {
                    onJoin?.(airdrop);
                    onClose();
                  }}
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Join Airdrop
                </Button>
              )}
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default AirdropDetailModal;

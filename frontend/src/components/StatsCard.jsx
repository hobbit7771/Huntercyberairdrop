import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

const StatsCard = ({ 
  title, 
  value, 
  change, 
  icon: Icon, 
  color = 'blue',
  delay = 0 
}) => {
  const colorClasses = {
    blue: {
      icon: 'text-neon-blue',
      bg: 'bg-neon-blue/10',
      border: 'border-neon-blue/30 hover:border-neon-blue/50',
      shadow: 'hover:shadow-neon-blue',
      glow: 'group-hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.5)]',
    },
    pink: {
      icon: 'text-neon-pink',
      bg: 'bg-neon-pink/10',
      border: 'border-neon-pink/30 hover:border-neon-pink/50',
      shadow: 'hover:shadow-neon-pink',
      glow: 'group-hover:drop-shadow-[0_0_8px_rgba(255,0,110,0.5)]',
    },
    purple: {
      icon: 'text-neon-purple',
      bg: 'bg-neon-purple/10',
      border: 'border-neon-purple/30 hover:border-neon-purple/50',
      shadow: 'hover:shadow-neon-purple',
      glow: 'group-hover:drop-shadow-[0_0_8px_rgba(180,0,255,0.5)]',
    },
    green: {
      icon: 'text-neon-green',
      bg: 'bg-neon-green/10',
      border: 'border-neon-green/30 hover:border-neon-green/50',
      shadow: 'hover:shadow-neon-green',
      glow: 'group-hover:drop-shadow-[0_0_8px_rgba(0,255,157,0.5)]',
    },
  };

  const colors = colorClasses[color] || colorClasses.blue;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      className={cn(
        'group relative glass-card p-6 transition-all duration-300 card-lift',
        colors.border,
        colors.shadow
      )}
      data-testid={`stats-card-${title.toLowerCase().replace(/\s+/g, '-')}`}
    >
      {/* Holographic overlay on hover */}
      <div className="absolute inset-0 holographic opacity-0 group-hover:opacity-30 transition-opacity duration-500 pointer-events-none" />
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div className={cn('p-2', colors.bg)}>
            <Icon className={cn('w-5 h-5 transition-all duration-300', colors.icon, colors.glow)} />
          </div>
          {change && (
            <span className={cn(
              'text-sm font-mono',
              change.startsWith('+') ? 'text-neon-green' : 'text-red-400'
            )}>
              {change}
            </span>
          )}
        </div>
        
        <p className="text-sm text-gray-400 uppercase tracking-wider mb-1">
          {title}
        </p>
        
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delay + 0.2 }}
          className="text-3xl font-orbitron font-bold text-white"
        >
          {value}
        </motion.p>
      </div>
    </motion.div>
  );
};

export default StatsCard;

import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Target,
  Clock,
  Wallet,
  PieChart,
  Search,
  Settings,
  BarChart3,
  X,
  Zap
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Active Airdrops', href: '/airdrops', icon: Target },
  { name: 'Upcoming', href: '/upcoming', icon: Clock },
  { name: 'My Participations', href: '/participations', icon: Wallet },
  { name: 'Portfolio', href: '/portfolio', icon: PieChart },
  { name: 'Project Explorer', href: '/explorer', icon: Search },
  { name: 'Analytics', href: '/analytics', icon: BarChart3 },
  { name: 'Settings', href: '/settings', icon: Settings },
];

const Sidebar = ({ open, onClose }) => {
  const location = useLocation();

  const SidebarContent = () => (
    <div className="flex grow flex-col gap-y-5 overflow-y-auto px-6 pb-4">
      {/* Logo */}
      <div className="flex h-20 shrink-0 items-center gap-3">
        <div className="relative">
          <div className="w-10 h-10 bg-cyber-gradient rounded flex items-center justify-center">
            <Zap className="w-6 h-6 text-black" />
          </div>
          <div className="absolute inset-0 bg-cyber-gradient rounded blur-lg opacity-50 animate-pulse" />
        </div>
        <div>
          <h1 className="text-2xl font-orbitron font-bold gradient-text">
            NEONDROP
          </h1>
          <p className="text-xs text-muted-foreground tracking-widest uppercase">
            Airdrop Hunter
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col">
        <ul className="flex flex-1 flex-col gap-y-2">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <li key={item.name}>
                <NavLink
                  to={item.href}
                  onClick={onClose}
                  className={cn(
                    'group flex gap-x-3 p-3 text-sm font-semibold leading-6 transition-all duration-300 relative overflow-hidden',
                    isActive
                      ? 'text-neon-blue bg-neon-blue/10 border-l-2 border-neon-blue'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  )}
                  data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {/* Hover effect */}
                  <span className="absolute inset-0 bg-gradient-to-r from-neon-blue/0 via-neon-blue/5 to-neon-blue/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  
                  <item.icon
                    className={cn(
                      'h-5 w-5 shrink-0 transition-all duration-300',
                      isActive ? 'text-neon-blue drop-shadow-[0_0_8px_rgba(0,240,255,0.8)]' : 'text-gray-400 group-hover:text-neon-blue'
                    )}
                  />
                  <span className="relative z-10">{item.name}</span>
                  
                  {/* Active indicator glow */}
                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute left-0 top-0 bottom-0 w-0.5 bg-neon-blue shadow-neon-blue"
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom stats */}
      <div className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-400 uppercase tracking-wider">Network Status</span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-neon-green rounded-full animate-pulse" />
            <span className="text-xs text-neon-green">Online</span>
          </span>
        </div>
        <div className="text-xs text-gray-500">
          Last sync: Just now
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile sidebar */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden"
              onClick={onClose}
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 z-50 w-72 bg-cyber-gray/95 backdrop-blur-xl border-r border-white/5 lg:hidden"
            >
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white transition-colors"
                data-testid="close-sidebar-btn"
              >
                <X className="w-5 h-5" />
              </button>
              <SidebarContent />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-72 lg:flex-col">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-cyber-gray/80 backdrop-blur-xl border-r border-white/5">
          <SidebarContent />
        </div>
      </div>
    </>
  );
};

export default Sidebar;

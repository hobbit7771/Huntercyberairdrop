import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Filter, Grid, List, Globe, ExternalLink } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import AirdropCard from '@/components/AirdropCard';
import api from '@/lib/api';
import { toast } from 'sonner';

const ProjectExplorer = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wallets, setWallets] = useState([]);
  const [search, setSearch] = useState('');
  const [blockchain, setBlockchain] = useState('');
  const [sortBy, setSortBy] = useState('reliability');

  useEffect(() => {
    fetchData();
  }, [blockchain]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (blockchain) params.append('blockchain', blockchain);

      const [projectsRes, walletsRes] = await Promise.all([
        api.get(`/airdrops?${params.toString()}`),
        api.get('/wallets')
      ]);
      setProjects(projectsRes.data);
      setWallets(walletsRes.data);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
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
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to join airdrop');
    }
  };

  const filteredProjects = projects
    .filter(p => {
      if (!search) return true;
      const searchLower = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(searchLower) ||
        p.symbol.toLowerCase().includes(searchLower) ||
        p.blockchain.toLowerCase().includes(searchLower)
      );
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'reliability':
          return b.reliability_score - a.reliability_score;
        case 'participants':
          return b.total_participants - a.total_participants;
        case 'reward':
          return b.potential === 'high' ? -1 : 1;
        default:
          return 0;
      }
    });

  const blockchains = [...new Set(projects.map(p => p.blockchain))];

  // Stats
  const totalProjects = projects.length;
  const activeProjects = projects.filter(p => p.status === 'active').length;
  const highPotential = projects.filter(p => p.potential === 'high').length;

  return (
    <div className="space-y-6" data-testid="project-explorer-page">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-orbitron font-bold text-white flex items-center gap-3">
          <Globe className="w-8 h-8 text-neon-green" />
          Project Explorer
        </h1>
        <p className="text-gray-400 mt-1">
          Discover and explore all blockchain projects
        </p>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-3 gap-4"
      >
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-orbitron font-bold text-white">{totalProjects}</p>
          <p className="text-sm text-gray-400">Total Projects</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-orbitron font-bold text-neon-green">{activeProjects}</p>
          <p className="text-sm text-gray-400">Active</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-orbitron font-bold text-neon-yellow">{highPotential}</p>
          <p className="text-sm text-gray-400">High Potential</p>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card p-4"
      >
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 bg-black/50 border-white/10 focus:border-neon-blue"
              data-testid="project-search-input"
            />
          </div>

          {/* Blockchain filter */}
          <Select value={blockchain} onValueChange={(v) => setBlockchain(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-full lg:w-48 bg-black/50 border-white/10">
              <SelectValue placeholder="Blockchain" />
            </SelectTrigger>
            <SelectContent className="bg-cyber-gray border-white/10">
              <SelectItem value="all">All Blockchains</SelectItem>
              {blockchains.map((chain) => (
                <SelectItem key={chain} value={chain}>{chain}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort */}
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full lg:w-48 bg-black/50 border-white/10">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent className="bg-cyber-gray border-white/10">
              <SelectItem value="reliability">Reliability Score</SelectItem>
              <SelectItem value="participants">Participants</SelectItem>
              <SelectItem value="reward">Reward Potential</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      {/* Projects grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card p-6 h-80 animate-pulse" />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="text-center py-20">
          <Search className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No projects found</h3>
          <p className="text-gray-400">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project, index) => (
            <AirdropCard
              key={project.id}
              airdrop={project}
              delay={0.05 * index}
              onJoin={handleJoinAirdrop}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectExplorer;

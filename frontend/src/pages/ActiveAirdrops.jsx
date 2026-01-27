import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Search, 
  Filter, 
  Target, 
  SlidersHorizontal,
  Grid,
  List,
  RefreshCw
} from 'lucide-react';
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

const ActiveAirdrops = () => {
  const [airdrops, setAirdrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wallets, setWallets] = useState([]);
  const [filters, setFilters] = useState({
    category: '',
    potential: '',
    blockchain: '',
    search: ''
  });
  const [viewMode, setViewMode] = useState('grid');

  useEffect(() => {
    fetchData();
  }, [filters.category, filters.potential, filters.blockchain]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('status', 'active');
      if (filters.category) params.append('category', filters.category);
      if (filters.potential) params.append('potential', filters.potential);
      if (filters.blockchain) params.append('blockchain', filters.blockchain);

      const [airdropsRes, walletsRes] = await Promise.all([
        api.get(`/airdrops?${params.toString()}`),
        api.get('/wallets')
      ]);
      setAirdrops(airdropsRes.data);
      setWallets(walletsRes.data);
    } catch (error) {
      console.error('Failed to fetch airdrops:', error);
      toast.error('Failed to load airdrops');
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

  const filteredAirdrops = airdrops.filter(airdrop => {
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      return (
        airdrop.name.toLowerCase().includes(searchLower) ||
        airdrop.symbol.toLowerCase().includes(searchLower) ||
        airdrop.description.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  const categories = ['retroactive', 'task-based', 'snapshot', 'lottery'];
  const potentials = ['high', 'medium', 'low'];
  const blockchains = [...new Set(airdrops.map(a => a.blockchain))];

  return (
    <div className="space-y-6" data-testid="active-airdrops-page">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-orbitron font-bold text-white flex items-center gap-3">
              <Target className="w-8 h-8 text-neon-blue" />
              Active Airdrops
            </h1>
            <p className="text-gray-400 mt-1">
              {filteredAirdrops.length} verified opportunities available
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              className="border-white/10"
            >
              {viewMode === 'grid' ? <List className="w-4 h-4" /> : <Grid className="w-4 h-4" />}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={fetchData}
              className="border-white/10"
              data-testid="refresh-btn"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-4"
      >
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search airdrops..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="pl-10 bg-black/50 border-white/10 focus:border-neon-blue"
              data-testid="search-input"
            />
          </div>

          {/* Category filter */}
          <Select
            value={filters.category}
            onValueChange={(value) => setFilters({ ...filters, category: value === 'all' ? '' : value })}
          >
            <SelectTrigger className="w-full lg:w-40 bg-black/50 border-white/10" data-testid="category-filter">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent className="bg-cyber-gray border-white/10">
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Potential filter */}
          <Select
            value={filters.potential}
            onValueChange={(value) => setFilters({ ...filters, potential: value === 'all' ? '' : value })}
          >
            <SelectTrigger className="w-full lg:w-40 bg-black/50 border-white/10" data-testid="potential-filter">
              <SelectValue placeholder="Potential" />
            </SelectTrigger>
            <SelectContent className="bg-cyber-gray border-white/10">
              <SelectItem value="all">All Potentials</SelectItem>
              {potentials.map((pot) => (
                <SelectItem key={pot} value={pot}>
                  {pot.charAt(0).toUpperCase() + pot.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Blockchain filter */}
          <Select
            value={filters.blockchain}
            onValueChange={(value) => setFilters({ ...filters, blockchain: value === 'all' ? '' : value })}
          >
            <SelectTrigger className="w-full lg:w-48 bg-black/50 border-white/10" data-testid="blockchain-filter">
              <SelectValue placeholder="Blockchain" />
            </SelectTrigger>
            <SelectContent className="bg-cyber-gray border-white/10">
              <SelectItem value="all">All Blockchains</SelectItem>
              {blockchains.map((chain) => (
                <SelectItem key={chain} value={chain}>
                  {chain}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Active filters */}
        {(filters.category || filters.potential || filters.blockchain) && (
          <div className="flex items-center gap-2 mt-4 pt-4 border-t border-white/5">
            <span className="text-sm text-gray-400">Active filters:</span>
            {filters.category && (
              <Badge
                variant="outline"
                className="cursor-pointer hover:bg-white/10"
                onClick={() => setFilters({ ...filters, category: '' })}
              >
                {filters.category} ×
              </Badge>
            )}
            {filters.potential && (
              <Badge
                variant="outline"
                className="cursor-pointer hover:bg-white/10"
                onClick={() => setFilters({ ...filters, potential: '' })}
              >
                {filters.potential} ×
              </Badge>
            )}
            {filters.blockchain && (
              <Badge
                variant="outline"
                className="cursor-pointer hover:bg-white/10"
                onClick={() => setFilters({ ...filters, blockchain: '' })}
              >
                {filters.blockchain} ×
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFilters({ category: '', potential: '', blockchain: '', search: '' })}
              className="text-neon-pink text-xs"
            >
              Clear all
            </Button>
          </div>
        )}
      </motion.div>

      {/* Airdrops grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card p-6 h-80 animate-pulse">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-white/10 rounded" />
                <div className="flex-1">
                  <div className="h-4 bg-white/10 rounded w-24 mb-2" />
                  <div className="h-3 bg-white/10 rounded w-16" />
                </div>
              </div>
              <div className="space-y-3">
                <div className="h-3 bg-white/10 rounded w-full" />
                <div className="h-3 bg-white/10 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredAirdrops.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-20"
        >
          <Target className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No airdrops found</h3>
          <p className="text-gray-400">Try adjusting your filters or search query</p>
        </motion.div>
      ) : (
        <div className={`grid gap-6 ${
          viewMode === 'grid' 
            ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' 
            : 'grid-cols-1'
        }`}>
          {filteredAirdrops.map((airdrop, index) => (
            <AirdropCard
              key={airdrop.id}
              airdrop={airdrop}
              delay={0.05 * index}
              onJoin={handleJoinAirdrop}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default ActiveAirdrops;

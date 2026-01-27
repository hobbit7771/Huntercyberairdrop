import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Clock, Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import AirdropCard from '@/components/AirdropCard';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

const UpcomingAirdrops = () => {
  const [airdrops, setAirdrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('list'); // list or calendar

  useEffect(() => {
    fetchAirdrops();
  }, []);

  const fetchAirdrops = async () => {
    try {
      const response = await api.get('/airdrops?status=upcoming');
      setAirdrops(response.data);
    } catch (error) {
      console.error('Failed to fetch airdrops:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get dates with airdrops for calendar highlighting
  const airdropDates = airdrops
    .filter(a => a.start_date)
    .map(a => new Date(a.start_date));

  const formatDate = (dateString) => {
    if (!dateString) return 'TBD';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getDaysUntil = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    const now = new Date();
    const diff = date - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days;
  };

  return (
    <div className="space-y-6" data-testid="upcoming-airdrops-page">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-orbitron font-bold text-white flex items-center gap-3">
              <Clock className="w-8 h-8 text-neon-blue" />
              Upcoming Airdrops
            </h1>
            <p className="text-gray-400 mt-1">
              {airdrops.length} airdrops launching soon
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              onClick={() => setViewMode('list')}
              className={viewMode === 'list' ? 'bg-neon-blue text-black' : 'border-white/10'}
            >
              List
            </Button>
            <Button
              variant={viewMode === 'calendar' ? 'default' : 'outline'}
              onClick={() => setViewMode('calendar')}
              className={viewMode === 'calendar' ? 'bg-neon-blue text-black' : 'border-white/10'}
            >
              <CalendarIcon className="w-4 h-4 mr-2" />
              Calendar
            </Button>
          </div>
        </div>
      </motion.div>

      {viewMode === 'calendar' ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          {/* Calendar */}
          <div className="lg:col-span-1 glass-card p-6">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-none"
              modifiers={{
                airdrop: airdropDates
              }}
              modifiersStyles={{
                airdrop: {
                  backgroundColor: 'rgba(0, 240, 255, 0.2)',
                  borderRadius: '0'
                }
              }}
            />
            <div className="mt-4 pt-4 border-t border-white/10">
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <div className="w-4 h-4 bg-neon-blue/20" />
                <span>Airdrops launching</span>
              </div>
            </div>
          </div>

          {/* Airdrops for selected date */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xl font-semibold text-white">
              Launching {selectedDate?.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </h2>
            
            {airdrops.filter(a => {
              if (!a.start_date) return false;
              const airdropDate = new Date(a.start_date);
              return airdropDate.toDateString() === selectedDate?.toDateString();
            }).length === 0 ? (
              <div className="glass-card p-8 text-center">
                <Clock className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-400">No airdrops launching on this date</p>
              </div>
            ) : (
              airdrops.filter(a => {
                if (!a.start_date) return false;
                const airdropDate = new Date(a.start_date);
                return airdropDate.toDateString() === selectedDate?.toDateString();
              }).map((airdrop, index) => (
                <AirdropCard key={airdrop.id} airdrop={airdrop} delay={0.1 * index} />
              ))
            )}
          </div>
        </motion.div>
      ) : (
        <div className="space-y-4">
          {loading ? (
            <div className="space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="glass-card p-6 h-32 animate-pulse" />
              ))}
            </div>
          ) : airdrops.length === 0 ? (
            <div className="text-center py-20">
              <Clock className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No upcoming airdrops</h3>
              <p className="text-gray-400">Check back later for new opportunities</p>
            </div>
          ) : (
            airdrops.map((airdrop, index) => {
              const daysUntil = getDaysUntil(airdrop.start_date);
              
              return (
                <motion.div
                  key={airdrop.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * index }}
                  className="glass-card p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4"
                >
                  {/* Countdown */}
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <div className={cn(
                      'w-20 h-20 flex flex-col items-center justify-center',
                      daysUntil && daysUntil <= 7 ? 'bg-neon-pink/20' : 'bg-neon-blue/20'
                    )}>
                      {daysUntil !== null ? (
                        <>
                          <span className={cn(
                            'text-2xl font-orbitron font-bold',
                            daysUntil <= 7 ? 'text-neon-pink' : 'text-neon-blue'
                          )}>
                            {daysUntil}
                          </span>
                          <span className="text-xs text-gray-400">days</span>
                        </>
                      ) : (
                        <span className="text-sm text-gray-400">TBD</span>
                      )}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-bold text-white">{airdrop.name}</h3>
                      <Badge variant="outline" className="text-xs border-neon-blue/30 text-neon-blue">
                        {airdrop.category}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-400 line-clamp-2 mb-2">
                      {airdrop.description}
                    </p>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-gray-400">
                        Launch: <span className="text-white">{formatDate(airdrop.start_date)}</span>
                      </span>
                      <span className="text-gray-400">
                        Est. Reward: <span className="text-neon-green">{airdrop.estimated_reward}</span>
                      </span>
                    </div>
                  </div>

                  {/* Action */}
                  <Button
                    variant="outline"
                    className="border-neon-blue/30 hover:border-neon-blue hover:bg-neon-blue/10 flex-shrink-0"
                  >
                    Set Reminder
                  </Button>
                </motion.div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default UpcomingAirdrops;

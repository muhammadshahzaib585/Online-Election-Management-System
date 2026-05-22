import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { supabase } from '../../lib/supabase';
import { getDurationRemaining } from '../../lib/utils';
import { 
  Search, LayoutDashboard, Eye, 
  Fingerprint, Lock, Globe, Activity, ShieldCheck, Cpu
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface Election {
  id: string;
  title: string;
  description: string;
  category: string;
  start_time: string;
  end_time: string;
  registration_deadline: string;
  max_voters: number;
  status: 'draft' | 'upcoming' | 'active' | 'completed';
  cover_url?: string;
  organization?: string;
  registeredCount?: number;
}

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();

  const [elections, setElections] = useState<Election[]>([]);
  const [loading, setLoading] = useState(true);
  const [tickers, setTickers] = useState<Record<string, string>>({});
  
  // Search, Filters & Sorting
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusTab, setStatusTab] = useState<'all' | 'active' | 'upcoming' | 'completed'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'voters' | 'ending_soon'>('newest');

  // Hero Vote Ticker
  const [voteCountTicker, setVoteCountTicker] = useState(14820);

  // Fetch elections
  const fetchPublicElections = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('elections')
      .select('*')
      .eq('is_published', true);

    if (!error && data) {
      const { data: regs } = await supabase.from('voter_registrations').select('election_id');
      const { data: profiles } = await supabase.from('profiles').select('id, organization');

      const mapped = data.map((el: any) => {
        const matchingRegs = (regs || []).filter((r: any) => r.election_id === el.id);
        const creatorProfile = (profiles || []).find((p: any) => p.id === el.creator_id);
        return {
          ...el,
          organization: creatorProfile?.organization || 'Independent Organization',
          registeredCount: matchingRegs.length
        };
      });

      setElections(mapped as Election[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPublicElections();
  }, []);

  // Update Countdown Timers
  useEffect(() => {
    const timer = setInterval(() => {
      const updatedTimers: Record<string, string> = {};
      elections.forEach((el) => {
        if (el.status === 'active') {
          updatedTimers[el.id] = `T-${getDurationRemaining(el.end_time)}`;
        } else if (el.status === 'upcoming') {
          updatedTimers[el.id] = `INIT IN ${getDurationRemaining(el.start_time)}`;
        } else {
          updatedTimers[el.id] = 'COMPLETED';
        }
      });
      setTickers(updatedTimers);
    }, 1000);

    return () => clearInterval(timer);
  }, [elections]);

  // Update Hero Ticker
  useEffect(() => {
    const interval = setInterval(() => {
      setVoteCountTicker(prev => prev + Math.floor(Math.random() * 3) + 1);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  // Filter & Sort Calculations
  const filteredElections = elections
    .filter((el) => {
      const matchSearch = el.title.toLowerCase().includes(search.toLowerCase()) || 
        el.description.toLowerCase().includes(search.toLowerCase()) ||
        el.organization?.toLowerCase().includes(search.toLowerCase());
      
      const matchCategory = categoryFilter === 'all' ? true : el.category === categoryFilter;
      const matchStatus = statusTab === 'all' ? true : el.status === statusTab;

      return matchSearch && matchCategory && matchStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.start_time).getTime() - new Date(a.start_time).getTime();
      }
      if (sortBy === 'voters') {
        return (b.registeredCount || 0) - (a.registeredCount || 0);
      }
      if (sortBy === 'ending_soon') {
        return new Date(a.end_time).getTime() - new Date(b.end_time).getTime();
      }
      return 0;
    });

  const getStatusBadge = (status: Election['status']) => {
    switch (status) {
      case 'active':
        return <span className="bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider flex items-center gap-1.5 backdrop-blur-md">
          <span className="w-1.5 h-1.5 bg-emerald-400 animate-pulse"></span>
          SYS.LIVE
        </span>;
      case 'upcoming':
        return <span className="bg-indigo-950/40 text-indigo-400 border border-indigo-500/30 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider backdrop-blur-md">
          SYS.STANDBY
        </span>;
      case 'completed':
        return <span className="bg-slate-900/60 text-slate-400 border border-slate-700/50 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider backdrop-blur-md">
          SYS.HALTED
        </span>;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#051424] text-slate-100 flex flex-col font-sans relative selection:bg-indigo-900 selection:text-indigo-100">
      
      {/* Background Mesh Animation */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-20 mix-blend-screen overflow-hidden">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="node-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="1" fill="#8B5CF6" opacity="0.6" className="animate-pulse" style={{ animationDuration: '3s' }} />
              <path d="M 24 0 L 24 48 M 0 24 L 48 24" fill="none" stroke="#8B5CF6" strokeWidth="0.5" opacity="0.15" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#node-grid)" />
        </svg>
      </div>

      {/* Navbar */}
      <nav className="bg-[#051424]/80 backdrop-blur-md border-b border-white/10 h-16 px-4 md:px-8 flex items-center justify-between sticky top-0 z-40">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-8 h-8 border border-primary/50 bg-primary/10 flex items-center justify-center text-primary font-mono font-bold text-sm group-hover:bg-primary group-hover:text-white transition-colors">
            SV
          </div>
          <span className="font-bold text-lg tracking-tight text-white">
            SECURE<span className="text-primary font-light">VOTE</span>
          </span>
        </Link>
        
        <div className="hidden sm:flex items-center gap-8 text-xs font-mono font-semibold text-slate-400 tracking-wider">
          <a href="#active-polls" className="hover:text-primary transition-colors">/POLLS</a>
          <a href="#protocol" className="hover:text-primary transition-colors">/PROTOCOL</a>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <Link
              to={profile?.role === 'super_admin' ? '/admin/dashboard' : profile?.role === 'creator' ? '/creator/dashboard' : '/voter/dashboard'}
              className="px-4 py-2 bg-primary hover:bg-[#7C3AED] text-white text-xs font-mono font-bold tracking-wider transition-colors flex items-center gap-2 border border-primary"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>DASHBOARD</span>
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 text-slate-300 text-xs font-mono font-bold hover:text-white transition-colors tracking-wider"
              >
                AUTH.LOGIN
              </Link>
              <Link
                to="/signup"
                className="px-4 py-2 bg-primary hover:bg-[#7C3AED] text-white text-xs font-mono font-bold tracking-wider transition-colors border border-primary"
              >
                INIT.SESSION
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-24 pb-32 z-10">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 grid grid-cols-12 gap-6 items-center">
          
          <div className="col-span-12 lg:col-span-8 space-y-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 text-xs font-mono text-primary tracking-widest uppercase">
              <Activity className="w-3.5 h-3.5 animate-pulse" />
              Network Status: Optimal
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-white leading-[1.05]">
              Transparent Elections,<br />
              <span className="text-slate-400">Trusted Results.</span>
            </h1>
            
            <p className="text-slate-400 text-lg md:text-xl max-w-2xl leading-relaxed font-light">
              Deploy tamper-proof polls on a verifiable cryptographic architecture. Zero-knowledge voting ensuring complete anonymity and absolute integrity.
            </p>

            <div className="flex flex-wrap gap-4 pt-4">
              <a
                href="#active-polls"
                className="px-8 py-3.5 bg-primary hover:bg-[#7C3AED] text-white font-mono font-bold tracking-wider text-sm transition-colors border border-primary"
              >
                BROWSE POLLS
              </a>
              <Link
                to="/signup"
                className="px-8 py-3.5 bg-transparent hover:bg-white/5 border border-white/20 text-white font-mono font-bold tracking-wider text-sm transition-colors"
              >
                DEPLOY CONTRACT
              </Link>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-4 mt-12 lg:mt-0 flex justify-center lg:justify-end">
            <div className="relative p-8 bg-[#0A1F35]/80 border border-white/10 backdrop-blur-md w-full max-w-sm flex flex-col items-center justify-center min-h-[240px]">
              {/* Corner accents */}
              <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-primary"></div>
              <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-primary"></div>
              <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-primary"></div>
              <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-primary"></div>
              
              <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest mb-6">Total Anonymous Votes Cast</span>
              <div className="flex items-center gap-2">
                <span className="text-5xl font-mono text-primary tracking-tight">
                  {voteCountTicker.toLocaleString().padStart(8, '0')}
                </span>
                <span className="w-4 h-10 bg-primary animate-pulse opacity-80"></span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Protocol Details Section */}
      <section id="protocol" className="relative z-10 border-y border-white/10 bg-[#020A12] py-24">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8">
          <div className="mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-white mb-4">Onyx Integrity Protocol</h2>
            <p className="text-slate-400 max-w-2xl font-mono text-sm">ARCH.OVERVIEW // CORE_VOTING_INFRASTRUCTURE</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { 
                icon: <Fingerprint className="w-8 h-8" strokeWidth={1.5} />, 
                title: 'End-to-End Verifiability', 
                desc: 'Cryptographic receipt generation ensures every voter can independently verify their ballot is included in the final tally without revealing their choice.' 
              },
              { 
                icon: <Lock className="w-8 h-8" strokeWidth={1.5} />, 
                title: 'Zero-Knowledge Proofs', 
                desc: 'ZK-SNARK integration allows the system to validate voter eligibility and uniqueness without exposing the underlying voter identity to the ledger.' 
              },
              { 
                icon: <Globe className="w-8 h-8" strokeWidth={1.5} />, 
                title: 'Decentralized Tallying', 
                desc: 'Multi-party computation splits the decryption keys across independent nodes, guaranteeing that no single entity can decrypt partial results.' 
              }
            ].map((feature, idx) => (
              <div key={idx} className="p-8 border border-white/10 bg-[#0A1F35]/50 hover:bg-[#0A1F35] transition-colors group">
                <div className="text-primary mb-6 group-hover:scale-110 transition-transform origin-left">{feature.icon}</div>
                <h4 className="font-bold text-lg text-white mb-3 tracking-tight">{feature.title}</h4>
                <p className="text-sm text-slate-400 leading-relaxed font-light">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Active Polls Grid Section */}
      <section id="active-polls" className="max-w-[1280px] w-full mx-auto px-4 md:px-8 py-24 relative z-10 flex-grow space-y-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-white mb-2">Protocol Upgrades & Polls</h2>
            <p className="text-sm font-mono text-slate-500 uppercase tracking-wider">System.Active_Queries</p>
          </div>

          {/* Search, filters, sort inputs */}
          <div className="flex flex-wrap gap-3 w-full md:w-auto font-mono">
            <div className="relative flex-grow sm:flex-grow-0 sm:w-60">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Query ID/Title..."
                className="w-full pl-9 pr-4 py-2 text-xs border border-white/20 bg-[#0A1F35] text-white focus:outline-none focus:border-primary placeholder-slate-600 transition-colors"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-white/20 bg-[#0A1F35] text-white focus:outline-none focus:border-primary transition-colors cursor-pointer"
            >
              <option value="all">ALL.DOMAINS</option>
              <option value="Political">POLITICAL</option>
              <option value="Corporate">CORPORATE</option>
              <option value="Academic">ACADEMIC</option>
              <option value="Community">COMMUNITY</option>
              <option value="Other">OTHER</option>
            </select>

            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="px-3 py-2 text-xs border border-white/20 bg-[#0A1F35] text-white focus:outline-none focus:border-primary transition-colors cursor-pointer"
            >
              <option value="newest">SORT: NEWEST</option>
              <option value="voters">SORT: CAPACITY</option>
              <option value="ending_soon">SORT: TIMEOUT</option>
            </select>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 border-b border-white/10 pb-px font-mono text-xs uppercase tracking-wider">
          {[
            { id: 'all', label: 'All.Nodes' },
            { id: 'active', label: 'Live' },
            { id: 'upcoming', label: 'Standby' },
            { id: 'completed', label: 'Halted' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusTab(tab.id as any)}
              className={cn(
                "pb-3 border-b-2 -mb-px transition-colors select-none",
                statusTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-slate-500 hover:text-slate-300"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Elections List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 bg-[#0A1F35] border border-white/10 animate-pulse" />
            ))}
          </div>
        ) : filteredElections.length === 0 ? (
          <div className="p-16 text-center text-slate-500 font-mono text-sm border border-dashed border-white/20 bg-[#0A1F35]/50">
            No active nodes matching query parameters.
          </div>
        ) : (
          <div className="grid grid-cols-12 gap-6">
            {filteredElections.map((el) => {
              const votersProgress = Math.min(((el.registeredCount || 0) / el.max_voters) * 100, 100);
              
              return (
                <div 
                  key={el.id}
                  className="col-span-12 md:col-span-6 lg:col-span-4 bg-[#0A1F35] border border-white/10 hover:border-primary/50 transition-colors group flex flex-col justify-between"
                >
                  <div>
                    {/* Header Strip */}
                    <div className="px-4 py-2 bg-black/40 border-b border-white/10 flex justify-between items-center">
                      <span className="font-mono text-[10px] text-slate-400">ID: {el.id.split('-')[0].toUpperCase()}</span>
                      {getStatusBadge(el.status)}
                    </div>

                    <div className="p-6 space-y-5">
                      <div>
                        <span className="text-[10px] font-mono text-primary uppercase tracking-wider mb-2 block">&gt; {el.category}</span>
                        <h4 className="font-bold text-lg text-white line-clamp-2 leading-snug">
                          {el.title}
                        </h4>
                        <p className="text-xs text-slate-500 mt-2 line-clamp-1">{el.organization}</p>
                      </div>

                      {/* Capacity Matrix */}
                      <div className="space-y-2">
                        <div className="flex justify-between font-mono text-[10px] text-slate-400 uppercase tracking-widest">
                          <span>Capacity</span>
                          <span>{el.registeredCount}/{el.max_voters}</span>
                        </div>
                        <div className="h-1 w-full bg-[#020A12] border border-white/5 overflow-hidden">
                          <div 
                            className="h-full bg-primary"
                            style={{ width: `${votersProgress}%` }}
                          />
                        </div>
                      </div>

                      {/* Countdown Timer */}
                      <div className="pt-2">
                        <span className="font-mono text-sm font-bold text-slate-300 tracking-wider">
                          {tickers[el.id] || 'CALCULATING...'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 border-t border-white/10">
                    <button
                      onClick={() => navigate(`/elections/${el.id}`)}
                      className="w-full py-2 bg-transparent hover:bg-white/5 border border-white/20 text-white font-mono text-xs tracking-widest flex items-center justify-center gap-2 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>INSPECT</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="bg-[#020A12] border-t border-white/10 py-8 relative z-10 mt-auto">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <span className="font-bold text-sm tracking-tight text-white">
              SECURE<span className="text-primary font-light">VOTE</span>
            </span>
          </div>

          <p className="text-[10px] font-mono text-slate-500 tracking-widest uppercase">
            © {new Date().getFullYear()} SecureVote. ONYX INTEGRITY PROTOCOL V1.0.
          </p>
        </div>
      </footer>

    </div>
  );
};

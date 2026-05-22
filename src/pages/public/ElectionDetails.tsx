import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useToastStore } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import { formatDateTime, logAudit } from '../../lib/utils';
import { 
  ArrowLeft, Calendar, Users, BarChart3, CheckSquare, Award, Clock, ArrowRight, ShieldCheck, Mail
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import confetti from 'canvas-confetti';

interface Candidate {
  id: string;
  name: string;
  designation: string;
  photo_url: string;
  manifesto: string;
  votesCount?: number;
}

interface ElectionDetail {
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
  is_locked: boolean;
}

export const ElectionDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  const { showToast } = useToastStore();

  const [election, setElection] = useState<ElectionDetail | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);

  // Voter registration state for current logged-in voter
  const [regStatus, setRegStatus] = useState<'not_registered' | 'pending' | 'approved' | 'rejected'>('not_registered');
  const [hasVoted, setHasVoted] = useState(false);
  const [registeredVoterCount, setRegisteredVoterCount] = useState(0);

  // Total cast votes
  const [votesCastCount, setVotesCastCount] = useState(0);

  // Winner metadata
  const [winner, setWinner] = useState<Candidate | null>(null);

  // Fetch election detail and related lists
  const fetchData = async () => {
    if (!id) return;
    setLoading(true);

    const { data: elec } = await supabase
      .from('elections')
      .select('*')
      .eq('id', id)
      .single();

    if (!elec) {
      showToast('Error', 'Election not found', 'error');
      navigate('/');
      return;
    }
    setElection(elec as ElectionDetail);

    // Fetch Candidates & aggregate vote counts
    const { data: cands } = await supabase
      .from('candidates')
      .select('*')
      .eq('election_id', id)
      .order('display_order', { ascending: true });

    // Fetch votes count per candidate
    // In demo mode or if RLS allows, we query the votes table count
    const { data: votes } = await supabase.from('votes').select('candidate_id');
    const candVotesMap = (cands || []).map((cand: any) => {
      const count = (votes || []).filter((v: any) => v.candidate_id === cand.id).length;
      return {
        ...cand,
        votesCount: count
      };
    });
    setCandidates(candVotesMap);
    setVotesCastCount((votes || []).length);

    // Calculate Winner if completed
    if (elec.status === 'completed' && candVotesMap.length > 0) {
      let maxVotes = -1;
      let topCand = null;
      candVotesMap.forEach((c) => {
        if (c.votesCount > maxVotes) {
          maxVotes = c.votesCount;
          topCand = c;
        }
      });
      setWinner(topCand);
    }

    // Fetch total registered voters
    const { data: regs } = await supabase
      .from('voter_registrations')
      .select('*')
      .eq('election_id', id);
    
    const approvedRegs = (regs || []).filter((r: any) => r.status === 'approved');
    setRegisteredVoterCount(approvedRegs.length);

    // Check user registration state if voter is logged in
    if (user && profile?.role === 'voter') {
      const userReg = (regs || []).find((r: any) => r.voter_id === user.id);
      if (userReg) {
        setRegStatus(userReg.status);
      } else {
        setRegStatus('not_registered');
      }

      // Check if user has already voted
      // We look up user's secret ID code registration status
      const { data: secrets } = await supabase
        .from('secret_ids')
        .select('id, is_used')
        .eq('election_id', id)
        .eq('voter_id', user.id)
        .single();
      
      if (secrets && secrets.is_used) {
        setHasVoted(true);
      }
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [id, user, profile?.id]);

  // Confetti trigger for completed winner
  useEffect(() => {
    if (election?.status === 'completed' && winner) {
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 }
      });
    }
  }, [election?.status, winner]);

  // Action: Participate
  const handleParticipate = async () => {
    if (!user || !id) {
      showToast('Authentication Required', 'Please sign in as a voter to participate.', 'info');
      navigate('/login');
      return;
    }

    try {
      const { error } = await supabase
        .from('voter_registrations')
        .insert({
          election_id: id,
          voter_id: user.id,
          status: 'pending'
        });

      if (error) throw error;
      showToast('Request Submitted', 'Your registration request is pending creator approval.', 'success');
      
      await logAudit('voter_registered', 'voter_registrations', null, { election_id: id });
      fetchData();
    } catch (err: any) {
      showToast('Registration Failed', err.message || 'An error occurred', 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brandBg-light dark:bg-brandBg-dark">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium">Loading election details...</p>
        </div>
      </div>
    );
  }

  if (!election) return null;

  // Chart data formatting
  const chartData = candidates.map(c => ({
    name: c.name,
    Votes: c.votesCount || 0
  }));

  const colors = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-brandBg-dark flex flex-col text-slate-800 dark:text-slate-100 pb-16">
      
      {/* Top Navigation */}
      <nav className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-850 h-16 px-4 md:px-8 flex items-center justify-between sticky top-0 z-40 transition-colors">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
            E
          </div>
          <span className="font-bold text-base tracking-tight dark:text-white">SECURE VOTE</span>
        </Link>
        <Link 
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Elections</span>
        </Link>
      </nav>

      {/* Main Body */}
      <main className="max-w-[1280px] w-full mx-auto px-4 md:px-8 py-8 flex-grow">
        
        {/* Cover image banner */}
        <div className="relative h-64 md:h-80 rounded-2xl overflow-hidden mb-8 border border-slate-150 dark:border-brandBorder-dark shadow-sm">
          <img 
            src={election.cover_url || 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&q=80&w=800&h=300'} 
            alt={election.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 text-white">
              <span className="bg-indigo-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-md uppercase tracking-wider">
                {election.category}
              </span>
              <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">{election.title}</h1>
            </div>
            
            <div className="flex gap-2">
              <span className="bg-white/10 text-white backdrop-blur-md border border-white/20 px-3 py-1 rounded-xl text-xs font-semibold">
                Status: {election.status.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT: Candidates & Chart */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Description */}
            <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-3">About this Election</h3>
              <p className="text-sm text-slate-650 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                {election.description}
              </p>
            </div>

            {/* Candidates Grid */}
            <div className="space-y-4">
              <h3 className="text-xl font-bold dark:text-white">Candidates Vetted</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {candidates.map((cand) => (
                  <div 
                    key={cand.id}
                    className="bg-white dark:bg-brandSurface-dark border border-slate-100 dark:border-brandBorder-dark rounded-2xl p-6 shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex gap-4 items-center mb-4">
                        <img 
                          src={cand.photo_url} 
                          alt={cand.name} 
                          className="w-14 h-14 rounded-full object-cover border-2 border-indigo-50"
                        />
                        <div>
                          <h4 className="font-bold text-base dark:text-white leading-tight">{cand.name}</h4>
                          <p className="text-xs text-slate-450 text-slate-400 font-semibold">{cand.designation}</p>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-450 leading-relaxed bg-slate-50/60 dark:bg-slate-800/20 p-3.5 rounded-xl border border-slate-100/50">
                        {cand.manifesto}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* LIVE RESULTS CHART */}
            {(election.status === 'active' || election.status === 'completed') && (
              <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-bold dark:text-white flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-indigo-650 text-indigo-600" />
                    <span>Live Election Results</span>
                  </h3>
                  <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-950/30 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span>
                    Realtime Updates
                  </span>
                </div>

                <div className="h-64 pt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <XAxis type="number" stroke="#94a3b8" fontSize={12} />
                      <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} width={80} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#1e293b', 
                          border: 'none', 
                          borderRadius: '8px',
                          color: '#fff',
                          fontSize: '12px'
                        }} 
                      />
                      <Bar dataKey="Votes" radius={[0, 8, 8, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* WINNER CARD completed */}
            {election.status === 'completed' && winner && (
              <div className="bg-emerald-50/30 dark:bg-emerald-950/10 border-2 border-emerald-500/30 rounded-2xl p-6 shadow-md flex flex-col md:flex-row items-center gap-6 animate-page-enter">
                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center text-emerald-500 text-2xl flex-shrink-0">
                  <Award className="w-10 h-10 animate-bounce" />
                </div>
                <div>
                  <h4 className="text-emerald-800 dark:text-emerald-400 font-bold text-lg">Election Complete! Winner Declared</h4>
                  <div className="flex gap-4 items-center mt-3">
                    <img 
                      src={winner.photo_url} 
                      alt={winner.name} 
                      className="w-12 h-12 rounded-full object-cover border border-emerald-200"
                    />
                    <div>
                      <h5 className="font-bold text-base dark:text-white leading-tight">{winner.name}</h5>
                      <p className="text-xs text-slate-400 font-semibold">{winner.designation}</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-medium">
                    Secured a total of <strong>{winner.votesCount}</strong> votes.
                  </p>
                </div>
              </div>
            )}

          </div>

          {/* RIGHT: Sidebar Panel */}
          <div className="space-y-6">
            
            {/* Participation Card */}
            <div className="bg-white dark:bg-brandSurface-dark border border-slate-100 dark:border-brandBorder-dark rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="text-base font-bold dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <span>Voter Panel</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Your credentials are encrypted. Cast votes securely with a custom secret token key.
              </p>

              <div className="pt-2">
                {!user ? (
                  <Link
                    to="/login"
                    className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-md text-sm active:scale-[0.98]"
                  >
                    <span>Sign In to Participate</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : profile?.role !== 'voter' ? (
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border text-center text-xs text-slate-500">
                    Host and creator profiles do not cast votes.
                  </div>
                ) : (
                  /* Voter status panels */
                  <div className="space-y-4">
                    {regStatus === 'not_registered' && (
                      <button
                        onClick={handleParticipate}
                        className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-md text-sm active:scale-[0.98]"
                      >
                        <span>I Want to Participate</span>
                      </button>
                    )}

                    {regStatus === 'pending' && (
                      <div className="p-4 bg-amber-50 dark:bg-amber-950/15 border border-amber-100 dark:border-amber-900/30 rounded-xl text-center">
                        <p className="text-xs font-bold text-amber-700 dark:text-amber-400">Registration Pending</p>
                        <p className="text-[10px] text-slate-550 text-slate-400 mt-1">Awaiting list lock by election creator.</p>
                      </div>
                    )}

                    {regStatus === 'approved' && !election.is_locked && (
                      <div className="p-4 bg-emerald-50 dark:bg-emerald-950/15 border border-emerald-100 dark:border-emerald-900/30 rounded-xl text-center">
                        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Registration Approved</p>
                        <p className="text-[10px] text-slate-400 mt-1">Waiting for list to be locked and secret token codes to generate.</p>
                      </div>
                    )}

                    {regStatus === 'approved' && election.is_locked && !hasVoted && election.status === 'active' && (
                      <button
                        onClick={() => navigate(`/vote/${election.id}`)}
                        className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-md text-sm active:scale-[0.98]"
                      >
                        <span>Vote Now</span>
                        <ArrowRight className="w-4 h-4 animate-pulse" />
                      </button>
                    )}

                    {regStatus === 'approved' && election.is_locked && !hasVoted && election.status === 'upcoming' && (
                      <div className="p-4 bg-indigo-50 dark:bg-indigo-950/15 border border-indigo-100 dark:border-indigo-900/30 rounded-xl text-center">
                        <p className="text-xs font-bold text-indigo-700 dark:text-indigo-400">List Locked & Approved</p>
                        <p className="text-[10px] text-slate-400 mt-1">Please retrieve your Secret ID. Voting starts soon.</p>
                      </div>
                    )}

                    {hasVoted && (
                      <div className="p-4 bg-emerald-50 dark:bg-emerald-950/15 border border-emerald-100 dark:border-emerald-900/30 rounded-xl text-center flex flex-col items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-500">
                          <ShieldCheck className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Vote Cast Successfully</p>
                        <p className="text-[10px] text-slate-450 dark:text-slate-400">Your ballot is securely sealed and audited.</p>
                      </div>
                    )}

                    {regStatus === 'rejected' && (
                      <div className="p-4 bg-red-50 dark:bg-red-950/15 border border-red-150 rounded-xl text-center text-xs text-red-500 font-bold">
                        Voter Request Disapproved by Admin.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Schedule Info Card */}
            <div className="bg-white dark:bg-brandSurface-dark border border-slate-100 dark:border-brandBorder-dark rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="text-base font-bold dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-650 text-indigo-600" />
                <span>Timestamps</span>
              </h3>

              <div className="space-y-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-450">Registration Closes:</span>
                  <span className="font-semibold dark:text-white">{formatDateTime(election.registration_deadline)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-450">Voting Starts:</span>
                  <span className="font-semibold dark:text-white">{formatDateTime(election.start_time)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-450">Voting Ends:</span>
                  <span className="font-semibold dark:text-white">{formatDateTime(election.end_time)}</span>
                </div>
              </div>
            </div>

            {/* Voter Stats Card */}
            <div className="bg-white dark:bg-brandSurface-dark border border-slate-100 dark:border-brandBorder-dark rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="text-base font-bold dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-650 text-indigo-600" />
                <span>Voter Demographics</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-450">Max Poll Limit:</span>
                  <span className="font-bold dark:text-white">{election.max_voters}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-450">Enrolled Voters:</span>
                  <span className="font-bold dark:text-white">{registeredVoterCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-450">Ballots Submitted:</span>
                  <span className="font-bold dark:text-white">{votesCastCount}</span>
                </div>
              </div>
            </div>

          </div>

        </div>

      </main>

    </div>
  );
};

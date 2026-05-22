import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useToastStore } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import { formatDateTime } from '../../lib/utils';
import { 
  Key, ShieldCheck, Mail, Vote, Copy, Eye, EyeOff, CheckCircle2, AlertCircle, HelpCircle
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface WaitlistItem {
  id: string;
  election_id: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  elections?: {
    title: string;
    status: string;
    is_locked: boolean;
  };
}

interface SecretKey {
  id: string;
  election_id: string;
  code: string;
  is_used: boolean;
  elections?: {
    title: string;
    status: string;
  };
}

export const VoterDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToastStore();

  const [activeTab, setActiveTab] = useState<'waitlists' | 'vault'>('waitlists');
  const [waitlist, setWaitlist] = useState<WaitlistItem[]>([]);
  const [keys, setKeys] = useState<SecretKey[]>([]);
  const [loading, setLoading] = useState(true);

  // Key reveal visibility states (ID maps to boolean)
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});

  const fetchVoterData = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const voterId = session?.user?.id;
      if (!voterId) return;

      // 1. Fetch waitlist registrations
      const { data: regs } = await supabase
        .from('voter_registrations')
        .select('*')
        .eq('voter_id', voterId)
        .order('created_at', { ascending: false });

      // Fetch election metadata
      const { data: elecs } = await supabase.from('elections').select('id, title, status, is_locked');

      const mappedRegs = (regs || []).map((r: any) => {
        const elec = (elecs || []).find(e => e.id === r.election_id);
        return {
          ...r,
          elections: {
            title: elec?.title || 'Unknown Election',
            status: elec?.status || 'draft',
            is_locked: elec?.is_locked || false
          }
        };
      });
      setWaitlist(mappedRegs as WaitlistItem[]);

      // 2. Fetch voter keys (secret IDs)
      const { data: secrets } = await supabase
        .from('secret_ids')
        .select('*')
        .eq('voter_id', voterId);

      const mappedKeys = (secrets || []).map((s: any) => {
        const elec = (elecs || []).find(e => e.id === s.election_id);
        return {
          ...s,
          elections: {
            title: elec?.title || 'Unknown Election',
            status: elec?.status || 'draft'
          }
        };
      });
      setKeys(mappedKeys as SecretKey[]);

    } catch (err) {
      showToast('Error', 'Failed to retrieve voter workspace details', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVoterData();
  }, []);

  const handleCopyKey = (code: string) => {
    navigator.clipboard.writeText(code);
    showToast('Copied', 'Voting key copied to clipboard.', 'success');
  };

  const toggleKeyReveal = (id: string) => {
    setRevealedKeys(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight dark:text-white">Voter Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Track your waitlist status and access your ballot token keys
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex gap-2 border-b border-slate-100 dark:border-brandBorder-dark pb-px">
          <button
            onClick={() => setActiveTab('waitlists')}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 -mb-px transition-all select-none",
              activeTab === 'waitlists'
                ? "border-indigo-650 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
                : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-350"
            )}
          >
            Waitlists & Statuses
          </button>
          <button
            onClick={() => setActiveTab('vault')}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 -mb-px transition-all select-none",
              activeTab === 'vault'
                ? "border-indigo-650 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
                : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-350"
            )}
          >
            Secret ID Key Vault
          </button>
        </div>

        {/* Tab Contents: Waitlists */}
        {activeTab === 'waitlists' && (
          <div className="glass-card overflow-hidden">
            <div className="p-6 border-b border-slate-50 dark:border-brandBorder-dark flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold dark:text-white">Waitlist Registrations</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Elections you requested to join. Creators lock the rosters to generate keys.</p>
              </div>
              <Link 
                to="/"
                className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-xl"
              >
                Browse Elections
              </Link>
            </div>

            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-8 text-center text-slate-500">
                  Retrieving waitlist registries...
                </div>
              ) : waitlist.length === 0 ? (
                <div className="p-12 text-center text-slate-400 dark:text-slate-500 text-sm">
                  You are not currently registered in any elections.
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase border-b border-slate-100 dark:border-brandBorder-dark">
                      <th className="py-4 px-6">Election Title</th>
                      <th className="py-4 px-6">Roster Status</th>
                      <th className="py-4 px-6">Requested On</th>
                      <th className="py-4 px-6">Enrollment Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-brandBorder-dark">
                    {waitlist.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/10">
                        <td className="py-4 px-6 font-semibold dark:text-white">
                          {item.elections?.title}
                        </td>
                        <td className="py-4 px-6 text-xs font-medium dark:text-slate-350">
                          {item.elections?.is_locked ? 'Sealed (Locked)' : 'Open waitlist'}
                        </td>
                        <td className="py-4 px-6 text-slate-400 text-xs">
                          {formatDateTime(item.created_at)}
                        </td>
                        <td className="py-4 px-6">
                          <span className={cn(
                            "px-2.5 py-1 rounded-full text-xs font-semibold border",
                            item.status === 'approved' && "bg-emerald-550/10 bg-emerald-50 text-emerald-705 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30",
                            item.status === 'pending' && "bg-amber-50 text-amber-705 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30",
                            item.status === 'rejected' && "bg-red-50 text-red-705 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30"
                          )}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Tab Contents: Key Vault */}
        {activeTab === 'vault' && (
          <div className="space-y-6">
            <div className="bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-950/30 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400 flex-shrink-0">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm dark:text-white">Ballot Secrecy Boundary</h4>
                <p className="text-[10px] text-slate-450 dark:text-slate-400 leading-relaxed max-w-xl">
                  These secret tokens are for verification. To cast a ballot anonymously, copy your key, click "Enter Booth", complete hCaptcha, and submit your choice.
                </p>
              </div>
            </div>

            {loading ? (
              <div className="p-8 text-center text-slate-500">
                Loading Secret Key vault...
              </div>
            ) : keys.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-brandSurface-dark text-sm">
                No secret keys generated yet. approved waitlist enrollees will see keys once creators lock lists.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {keys.map((k) => {
                  const isRevealed = revealedKeys[k.id] || false;
                  
                  return (
                    <div 
                      key={k.id}
                      className="glass-card p-6 flex flex-col justify-between"
                    >
                      <div className="space-y-4">
                        <div className="flex justify-between items-start gap-4">
                          <h3 className="font-bold text-base dark:text-white leading-tight">{k.elections?.title}</h3>
                          <span className={cn(
                            "px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                            k.is_used 
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400" 
                              : "bg-amber-50 text-amber-705 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400"
                          )}>
                            {k.is_used ? 'Voted' : 'Not Voted'}
                          </span>
                        </div>

                        {/* Masked/Revealed Key container */}
                        <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 p-4 rounded-xl flex items-center justify-between">
                          <div className="font-mono text-sm tracking-widest font-bold">
                            {isRevealed ? k.code : '••••-••••-••••'}
                          </div>
                          
                          <div className="flex gap-2">
                            <button
                              onClick={() => toggleKeyReveal(k.id)}
                              className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-550 dark:text-slate-455 transition-colors"
                              title={isRevealed ? 'Hide Key' : 'Reveal Key'}
                            >
                              {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                            <button
                              onClick={() => handleCopyKey(k.code)}
                              className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-550 dark:text-slate-455 transition-colors"
                              title="Copy Key"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Vote Boot Action button */}
                      <div className="border-t border-slate-50 dark:border-slate-800/80 pt-4 mt-6 flex justify-end">
                        {k.is_used ? (
                          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5 py-2">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Ballot sealed in database</span>
                          </span>
                        ) : k.elections?.status === 'active' ? (
                          <button
                            onClick={() => navigate(`/vote/${k.election_id}`)}
                            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 shadow-sm shadow-emerald-50 dark:shadow-none hover:shadow-emerald-200"
                          >
                            <Vote className="w-4 h-4" />
                            <span>Enter Voting Booth</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-450 dark:text-slate-500 italic py-2">
                            Voting opens once election starts ({k.elections?.status})
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>
    </DashboardLayout>
  );
};

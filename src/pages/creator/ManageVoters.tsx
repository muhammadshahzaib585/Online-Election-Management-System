import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ConfirmModal } from '../../components/shared/ConfirmModal';
import { useToastStore } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import { formatDateTime, logAudit } from '../../lib/utils';
import { ArrowLeft, Check, X, ShieldAlert, Lock, Search, Filter, HelpCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

interface VoterRegistration {
  id: string;
  election_id: string;
  voter_id: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  profiles?: {
    full_name: string;
    email: string;
    phone: string;
  };
}

export const ManageVoters: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToastStore();

  const [electionTitle, setElectionTitle] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [registrations, setRegistrations] = useState<VoterRegistration[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Lock List Modal State
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);
  const [locking, setLocking] = useState(false);

  const fetchData = async () => {
    if (!id) return;
    setLoading(true);

    // Fetch election metadata
    const { data: elec } = await supabase
      .from('elections')
      .select('title, is_locked')
      .eq('id', id)
      .single();

    if (!elec) {
      showToast('Error', 'Election not found', 'error');
      navigate('/creator/dashboard');
      return;
    }
    setElectionTitle(elec.title);
    setIsLocked(elec.is_locked);

    // Fetch registrations
    const { data: regs } = await supabase
      .from('voter_registrations')
      .select('*')
      .eq('election_id', id)
      .order('created_at', { ascending: false });

    // Map profiles
    const { data: profiles } = await supabase.from('profiles').select('id, full_name, email, phone');
    const mapped = (regs || []).map((r: any) => {
      const prof = (profiles || []).find((p: any) => p.id === r.voter_id);
      return {
        ...r,
        profiles: {
          full_name: prof?.full_name || 'Voter Profile',
          email: prof?.email || 'N/A',
          phone: prof?.phone || 'N/A'
        }
      };
    });

    setRegistrations(mapped as VoterRegistration[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  // Action: Approve Voter
  const handleApprove = async (regId: string) => {
    try {
      const { error } = await supabase
        .from('voter_registrations')
        .update({ status: 'approved' })
        .eq('id', regId);

      if (error) throw error;
      showToast('Voter Approved', 'Waitlist enrollment request approved.', 'success');
      fetchData();
    } catch (err: any) {
      showToast('Approval Failed', err.message || 'An error occurred', 'error');
    }
  };

  // Action: Reject Voter
  const handleReject = async (regId: string) => {
    try {
      const { error } = await supabase
        .from('voter_registrations')
        .update({ status: 'rejected' })
        .eq('id', regId);

      if (error) throw error;
      showToast('Voter Disapproved', 'Voter waitlist request rejected.', 'warning');
      fetchData();
    } catch (err: any) {
      showToast('Rejection Failed', err.message || 'An error occurred', 'error');
    }
  };

  // Action: Lock list and generate Secret IDs
  const handleLockList = async () => {
    if (!id) return;
    setLocking(true);

    try {
      // 1. Update election.is_locked = true and status = 'upcoming' (if currently draft or upcoming, we set to upcoming)
      const { error: elecError } = await supabase
        .from('elections')
        .update({ is_locked: true })
        .eq('id', id);

      if (elecError) throw elecError;

      // 2. Generate secret IDs for all APPROVED registrations
      const approvedRegs = registrations.filter(r => r.status === 'approved');
      
      if (approvedRegs.length === 0) {
        showToast('Lock Canceled', 'No approved voters. Please approve voters before locking list.', 'warning');
        setIsLockModalOpen(false);
        setLocking(false);
        return;
      }

      // Prepare Secret ID payloads
      const secretIdPayloads = approvedRegs.map((reg) => {
        // Generate random masked ID, e.g. POLL-XFT67-0021
        const randomString = Math.random().toString(36).substring(2, 7).toUpperCase();
        const randIdNum = Math.floor(Math.random() * 9000) + 1000;
        const code = `POLL-${randomString}-${randIdNum}`;
        
        return {
          election_id: id,
          voter_id: reg.voter_id,
          code: code,
          is_used: false
        };
      });

      // Insert into secret_ids
      const { error: secretError } = await supabase
        .from('secret_ids')
        .insert(secretIdPayloads);

      if (secretError) throw secretError;

      // 3. Add Notifications for approved voters to retrieve keys
      const notifPayloads = approvedRegs.map(reg => ({
        user_id: reg.voter_id,
        title: 'Secret Ballot Key Ready',
        body: `The voter list for "${electionTitle}" is locked. Your anonymous ballot token code has been generated. Retrieve it from your voter dashboard.`,
        type: 'info'
      }));

      await supabase.from('notifications').insert(notifPayloads);

      // Audit Log
      await logAudit('voter_list_locked', 'elections', id, { approved_voters_count: approvedRegs.length });

      showToast('List Locked Successfully', `Voter roster locked. ${approvedRegs.length} Secret ID tokens generated.`, 'success');
      setIsLockModalOpen(false);
      fetchData();
    } catch (err: any) {
      showToast('Locking Failed', err.message || 'An error occurred', 'error');
    } finally {
      setLocking(false);
    }
  };

  // Filter & Search logic
  const filteredRegs = registrations.filter(reg => {
    const matchSearch = 
      reg.profiles?.full_name.toLowerCase().includes(search.toLowerCase()) ||
      reg.profiles?.email.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' ? true : reg.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <DashboardLayout>
      <div className="space-y-8">
        
        {/* Back link */}
        <Link 
          to="/creator/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight dark:text-white">Manage Voters waitlist</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Election: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{electionTitle}</span>
            </p>
          </div>
          
          {!isLocked && (
            <button
              onClick={() => setIsLockModalOpen(true)}
              className="px-5 py-2.5 bg-indigo-650 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm flex items-center gap-2 shadow-md hover:shadow-indigo-200 transition-all active:scale-[0.98]"
            >
              <Lock className="w-4 h-4" />
              <span>Lock List & Generate Keys</span>
            </button>
          )}
        </div>

        {/* Lock State Banner */}
        {isLocked && (
          <div className="bg-emerald-50 dark:bg-emerald-950/15 border border-emerald-100 dark:border-emerald-900/30 p-4 rounded-2xl flex items-center gap-3">
            <div className="w-9 h-9 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg flex items-center justify-center text-emerald-500 flex-shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-emerald-850 dark:text-emerald-400 text-sm">Voter Roster is Sealed</h4>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Waitlist is closed. Anonymous polling token keys have been dispatched to all approved voters.
              </p>
            </div>
          </div>
        )}

        {/* Filter Toolbar */}
        <div className="bg-white dark:bg-brandSurface-dark rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-50 dark:border-brandBorder-dark flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative w-full sm:max-w-xs">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Search className="w-5 h-5" />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search voters..."
                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white focus:outline-none"
              />
            </div>
            
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white focus:outline-none"
            >
              <option value="all">All Enrollees</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Roster Table */}
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-8 text-center text-slate-550">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                Retrieving waitlist...
              </div>
            ) : filteredRegs.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                No voters found matching current criteria.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase border-b border-slate-100 dark:border-brandBorder-dark">
                    <th className="py-4 px-6">Voter Full Name</th>
                    <th className="py-4 px-6">Email Address</th>
                    <th className="py-4 px-6">Phone Number</th>
                    <th className="py-4 px-6">Enrolled On</th>
                    <th className="py-4 px-6">Status</th>
                    {!isLocked && <th className="py-4 px-6 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-brandBorder-dark">
                  {filteredRegs.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/15">
                      <td className="py-4 px-6 font-semibold dark:text-white">
                        {reg.profiles?.full_name}
                      </td>
                      <td className="py-4 px-6 text-slate-550 dark:text-slate-400 text-sm">
                        {reg.profiles?.email}
                      </td>
                      <td className="py-4 px-6 text-slate-550 dark:text-slate-400 text-sm">
                        {reg.profiles?.phone}
                      </td>
                      <td className="py-4 px-6 text-slate-400 text-xs">
                        {formatDateTime(reg.created_at)}
                      </td>
                      <td className="py-4 px-6">
                        <span className={cn(
                          "px-2.5 py-1 rounded-full text-xs font-semibold border",
                          reg.status === 'approved' && "bg-emerald-50 text-emerald-700 border-emerald-250 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30",
                          reg.status === 'pending' && "bg-amber-50 text-amber-700 border-amber-250 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30",
                          reg.status === 'rejected' && "bg-red-50 text-red-700 border-red-250 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30"
                        )}>
                          {reg.status}
                        </span>
                      </td>
                      {!isLocked && (
                        <td className="py-4 px-6 text-right">
                          <div className="flex gap-2 justify-end">
                            {reg.status !== 'approved' && (
                              <button
                                onClick={() => handleApprove(reg.id)}
                                className="p-1.5 bg-emerald-50 dark:bg-emerald-950/15 hover:bg-emerald-100 text-emerald-650 dark:text-emerald-400 rounded-lg transition-colors"
                                title="Approve Request"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            )}
                            {reg.status !== 'rejected' && (
                              <button
                                onClick={() => handleReject(reg.id)}
                                className="p-1.5 bg-red-50 dark:bg-red-950/15 hover:bg-red-100 text-red-650 dark:text-red-400 rounded-lg transition-colors"
                                title="Reject Request"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* LOCK CONFIRMATION MODAL */}
        <ConfirmModal
          isOpen={isLockModalOpen}
          onClose={() => setIsLockModalOpen(false)}
          onConfirm={handleLockList}
          title="Lock Voter List & Disburse Keys"
          message="Are you sure you want to seal the waitlist? This action will freeze voter enrollment. Anonymous ballot keys will automatically be generated and loaded into the voter dashboards."
          confirmText="Seal & Lock List"
          type="warning"
        />

      </div>
    </DashboardLayout>
  );
};

import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useToastStore } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import { formatDateTime } from '../../lib/utils';
import { 
  Users, CheckSquare, FileText, AlertCircle, ShieldAlert, Settings, ArrowRight, Activity 
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface Election {
  id: string;
  title: string;
  category: string;
  status: 'draft' | 'upcoming' | 'active' | 'completed';
  created_at: string;
  profiles?: {
    full_name: string;
  };
}

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToastStore();

  const [metrics, setMetrics] = useState({
    totalCreators: 0,
    totalVoters: 0,
    totalElections: 0,
    pendingRequests: 0
  });

  const [elections, setElections] = useState<Election[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch metrics and elections list
  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch user roles metrics
      const { data: profiles } = await supabase.from('profiles').select('role, is_approved');
      const totalCreators = (profiles || []).filter(p => p.role === 'creator').length;
      const totalVoters = (profiles || []).filter(p => p.role === 'voter').length;

      // 2. Fetch requests
      const { data: requests } = await supabase.from('election_requests').select('status');
      const pendingRequests = (requests || []).filter(r => r.status === 'pending').length;

      // 3. Fetch elections
      const { data: elecs, error: elecError } = await supabase
        .from('elections')
        .select('*')
        .order('created_at', { ascending: false });

      if (elecError) throw elecError;

      // Map profiles for creator_id names
      const mapped = (elecs || []).map((el: any) => {
        const prof = (profiles || []).find((p: any) => p.id === el.creator_id);
        return {
          ...el,
          profiles: {
            full_name: prof?.full_name || 'Creator Profile'
          }
        };
      });

      setElections(mapped as Election[]);
      setMetrics({
        totalCreators,
        totalVoters,
        totalElections: (elecs || []).length,
        pendingRequests
      });
    } catch (err: any) {
      showToast('Error', 'Failed to refresh admin stats', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Action: Toggle election status directly (Super Admin override)
  const handleToggleStatus = async (elecId: string, currentStatus: Election['status']) => {
    let nextStatus: Election['status'] = 'draft';
    if (currentStatus === 'draft') nextStatus = 'upcoming';
    else if (currentStatus === 'upcoming') nextStatus = 'active';
    else if (currentStatus === 'active') nextStatus = 'completed';
    else nextStatus = 'draft';

    try {
      const { error } = await supabase
        .from('elections')
        .update({ status: nextStatus })
        .eq('id', elecId);

      if (error) throw error;
      showToast('Status Override', `Election status updated to ${nextStatus.toUpperCase()}`, 'success');
      fetchDashboardData();
    } catch (err: any) {
      showToast('Action Failed', err.message || 'Could not update status', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight dark:text-white">Admin Overview</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Global governance controls and system statistics
          </p>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-450 text-slate-400 uppercase">Voter Enrollment</p>
              <h3 className="text-3xl font-bold text-slate-800 dark:text-white mt-2">{metrics.totalVoters}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/20 text-indigo-650 text-indigo-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">Approved Creators</p>
              <h3 className="text-3xl font-bold text-slate-800 dark:text-white mt-2">{metrics.totalCreators}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-950/20 text-cyan-600 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">Elections Hosted</p>
              <h3 className="text-3xl font-bold text-slate-800 dark:text-white mt-2">{metrics.totalElections}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 flex items-center justify-center">
              <CheckSquare className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-amber-500 uppercase">Pending Requests</p>
              <h3 className="text-3xl font-bold text-amber-500 mt-2">{metrics.pendingRequests}</h3>
            </div>
            <button 
              onClick={() => navigate('/admin/requests')}
              className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/20 text-amber-500 flex items-center justify-center hover:bg-amber-100 transition-colors"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Elections Ledger Table */}
        <div className="bg-white dark:bg-brandSurface-dark rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-50 dark:border-brandBorder-dark">
            <h3 className="text-lg font-bold dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-600" />
              <span>Global Elections Index</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">Override states and monitor election lifecycles</p>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-8 text-center text-slate-500">
                Loading database index...
              </div>
            ) : elections.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                No elections registered.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-550 dark:text-slate-400 text-xs font-semibold uppercase border-b border-slate-100 dark:border-brandBorder-dark">
                    <th className="py-4 px-6">Election Title</th>
                    <th className="py-4 px-6">Category</th>
                    <th className="py-4 px-6">Host / Creator</th>
                    <th className="py-4 px-6">Created On</th>
                    <th className="py-4 px-6">Status Badge</th>
                    <th className="py-4 px-6 text-right">Overrides</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-brandBorder-dark">
                  {elections.map((elec) => (
                    <tr key={elec.id} className="hover:bg-slate-550/10 hover:bg-slate-50/50">
                      <td className="py-4 px-6 font-semibold dark:text-white">
                        {elec.title}
                      </td>
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400 text-sm">
                        {elec.category}
                      </td>
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400 text-sm">
                        {elec.profiles?.full_name}
                      </td>
                      <td className="py-4 px-6 text-slate-400 text-xs">
                        {formatDateTime(elec.created_at)}
                      </td>
                      <td className="py-4 px-6">
                        <span className={cn(
                          "px-2.5 py-1 rounded-full text-xs font-semibold border capitalize",
                          elec.status === 'active' && "bg-red-50 text-red-750 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30",
                          elec.status === 'upcoming' && "bg-indigo-50 text-indigo-755 border-indigo-200 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30",
                          elec.status === 'completed' && "bg-emerald-50 text-emerald-705 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30",
                          elec.status === 'draft' && "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-350 dark:border-slate-700"
                        )}>
                          {elec.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleToggleStatus(elec.id, elec.status)}
                          className="px-3 py-1.5 border border-indigo-200/50 hover:bg-indigo-650 hover:text-white dark:border-indigo-900/30 dark:hover:bg-indigo-600 text-indigo-600 dark:text-indigo-455 text-xs font-bold rounded-lg transition-all"
                        >
                          Step Status
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

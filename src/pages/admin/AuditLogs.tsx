import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useToastStore } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import { formatDateTime } from '../../lib/utils';
import { 
  Search, Filter, ShieldCheck, Clock, Terminal, ArrowUpDown, ChevronLeft, ChevronRight, XCircle, Eye
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: any;
  created_at: string;
  profiles?: {
    full_name: string;
    email: string;
    role: string;
  };
}

export const AuditLogs: React.FC = () => {
  const { showToast } = useToastStore();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Pagination
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Drawer inspector
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Map profiles for actor names
      const { data: profiles } = await supabase.from('profiles').select('id, full_name, email, role');
      const mapped = (data || []).map((log: any) => {
        const prof = (profiles || []).find((p: any) => p.id === log.actor_id);
        return {
          ...log,
          profiles: prof ? {
            full_name: prof.full_name,
            email: prof.email,
            role: prof.role
          } : undefined
        };
      });

      setLogs(mapped as AuditLog[]);
    } catch (err: any) {
      showToast('Error', 'Failed to retrieve system audit trails', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Filter calculations
  const filteredLogs = logs.filter(log => {
    const actorName = log.profiles?.full_name.toLowerCase() || 'system';
    const actorEmail = log.profiles?.email.toLowerCase() || 'system@election.gov';
    
    const matchSearch = 
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.entity_type.toLowerCase().includes(search.toLowerCase()) ||
      actorName.includes(search.toLowerCase()) ||
      actorEmail.includes(search.toLowerCase());

    const matchAction = actionFilter === 'all' ? true : log.action === actionFilter;

    return matchSearch && matchAction;
  });

  // Unique actions list for dropdown filter
  const uniqueActions = Array.from(new Set(logs.map(l => l.action)));

  // Pagination
  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredLogs.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight dark:text-white">Audit & Transparency</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Sealed system-wide events and tamper-proof ledger logs
          </p>
        </div>

        {/* Toolbar */}
        <div className="bg-white dark:bg-brandSurface-dark rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-50 dark:border-brandBorder-dark flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative w-full sm:max-w-xs">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Search className="w-5 h-5" />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                placeholder="Search audit ledger..."
                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white focus:outline-none"
              />
            </div>
            
            <select
              value={actionFilter}
              onChange={(e) => { setActionFilter(e.target.value); setCurrentPage(1); }}
              className="px-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white focus:outline-none"
            >
              <option value="all">All Action Types</option>
              {uniqueActions.map(act => (
                <option key={act} value={act}>{act.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          {/* Logs Table */}
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-8 text-center text-slate-500">
                Opening ledger records...
              </div>
            ) : currentItems.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                No system logs recorded matching criteria.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase border-b border-slate-100 dark:border-brandBorder-dark">
                    <th className="py-4 px-6">Timestamp</th>
                    <th className="py-4 px-6">Actor / User</th>
                    <th className="py-4 px-6">Action Event</th>
                    <th className="py-4 px-6">Entity Context</th>
                    <th className="py-4 px-6 text-right">Ledger Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-brandBorder-dark font-mono text-xs">
                  {currentItems.map((log) => (
                    <tr 
                      key={log.id} 
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-850/10 cursor-pointer"
                      onClick={() => { setSelectedLog(log); setIsInspectorOpen(true); }}
                    >
                      <td className="py-4 px-6 text-slate-450 dark:text-slate-400">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="py-4 px-6 font-semibold dark:text-white">
                        {log.profiles ? `${log.profiles.full_name} (${log.profiles.email})` : 'System Process'}
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50 dark:bg-indigo-950/20 px-2 py-0.5 rounded border border-indigo-100/10">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-450">
                        {log.entity_type} {log.entity_id ? `(#${log.entity_id.substring(0, 8)})` : ''}
                      </td>
                      <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => { setSelectedLog(log); setIsInspectorOpen(true); }}
                          className="p-1 text-slate-450 hover:text-indigo-650 dark:hover:text-indigo-400"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-50 dark:border-brandBorder-dark flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredLogs.length)} of {filteredLogs.length} items
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 rounded-lg"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 rounded-lg select-none">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 rounded-lg"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* LEDGER INSPECTOR DRAWER */}
        {isInspectorOpen && selectedLog && (
          <div className="fixed inset-0 z-45 flex justify-end">
            <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40" onClick={() => setIsInspectorOpen(false)} />
            
            <div className="relative w-full max-w-lg bg-white dark:bg-brandSurface-dark h-full p-8 shadow-2xl flex flex-col z-50 overflow-y-auto animate-page-enter">
              <div className="flex items-center justify-between pb-4 border-b border-slate-50 dark:border-slate-800 mb-6">
                <h3 className="text-xl font-bold dark:text-white flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-indigo-650" />
                  <span>Ledger Inspector</span>
                </h3>
                <button onClick={() => setIsInspectorOpen(false)} className="text-slate-400">
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-6 flex-grow">
                <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl space-y-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-450">Event UUID:</span>
                    <span className="font-semibold truncate max-w-[200px] dark:text-white">{selectedLog.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-450">Timestamp:</span>
                    <span className="font-semibold dark:text-white">{new Date(selectedLog.created_at).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-450">Action Event:</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">{selectedLog.action}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-450">Entity Context:</span>
                    <span className="font-semibold dark:text-white">{selectedLog.entity_type} ({selectedLog.entity_id || 'Global'})</span>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Meta Parameters JSON</h4>
                  <pre className="bg-slate-950 text-emerald-400 p-4 rounded-xl border border-slate-900 font-mono text-xs overflow-x-auto leading-relaxed max-h-72">
                    {JSON.stringify(selectedLog.metadata || {}, null, 2)}
                  </pre>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-50 dark:border-slate-800">
                <button
                  onClick={() => setIsInspectorOpen(false)}
                  className="w-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 py-3 font-semibold rounded-xl text-sm"
                >
                  Close Inspector
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
};

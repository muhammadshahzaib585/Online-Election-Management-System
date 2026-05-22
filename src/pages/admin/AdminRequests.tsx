import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useToastStore } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import { formatDateTime, logAudit } from '../../lib/utils';
import { 
  FileText, CheckCircle, XCircle, Search, Filter, ArrowUpDown, ChevronLeft, ChevronRight, Eye, ShieldAlert 
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface ElectionRequest {
  id: string;
  creator_id: string;
  purpose: string;
  organization: string;
  email: string;
  phone: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  created_at: string;
  profiles?: {
    full_name: string;
  };
}

export const AdminRequests: React.FC = () => {
  const [requests, setRequests] = useState<ElectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToastStore();

  // Filter & Pagination State
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<keyof ElectionRequest>('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Drawer State
  const [selectedRequest, setSelectedRequest] = useState<ElectionRequest | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Reject Modal State
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectErrors, setRejectErrors] = useState('');

  // Fetch Requests
  const fetchRequests = async () => {
    setLoading(true);
    // Fetch election requests and profiles
    const { data, error } = await supabase
      .from('election_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      showToast('Error', 'Failed to fetch election requests', 'error');
    } else {
      // In Supabase, if profile is not fetched automatically, let's map creator_id from profiles
      const { data: profiles } = await supabase.from('profiles').select('id, full_name');
      const mapped = (data || []).map((req: any) => {
        const prof = (profiles || []).find((p: any) => p.id === req.creator_id);
        return {
          ...req,
          profiles: {
            full_name: prof?.full_name || 'Unknown User'
          }
        };
      });
      setRequests(mapped as ElectionRequest[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // Action: Approve
  const handleApprove = async (req: ElectionRequest) => {
    try {
      // Update request status
      const { error: reqError } = await supabase
        .from('election_requests')
        .update({ status: 'approved', reviewed_at: new Date().toISOString() })
        .eq('id', req.id);

      if (reqError) throw reqError;

      // Update profile is_approved = true and role = creator
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ is_approved: true, role: 'creator' })
        .eq('id', req.creator_id);

      if (profileError) throw profileError;

      // Add to Notifications
      await supabase.from('notifications').insert({
        user_id: req.creator_id,
        title: 'Creator Request Approved',
        body: 'Congratulations! Your election creator request has been approved. You can now host elections.',
        type: 'success'
      });

      // Audit Log
      await logAudit('request_approved', 'election_requests', req.id, { creator_id: req.creator_id });

      showToast('Request Approved', 'User promoted to Creator successfully.', 'success');
      setIsDrawerOpen(false);
      fetchRequests();
    } catch (err: any) {
      showToast('Approval Failed', err.message || 'An error occurred', 'error');
    }
  };

  // Action: Reject
  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      setRejectErrors('Rejection reason is required');
      return;
    }
    if (!selectedRequest) return;

    try {
      // Update request status
      const { error: reqError } = await supabase
        .from('election_requests')
        .update({ 
          status: 'rejected', 
          rejection_reason: rejectionReason,
          reviewed_at: new Date().toISOString() 
        })
        .eq('id', selectedRequest.id);

      if (reqError) throw reqError;

      // Add Notification
      await supabase.from('notifications').insert({
        user_id: selectedRequest.creator_id,
        title: 'Creator Request Rejected',
        body: `Your request was not approved. Reason: ${rejectionReason}`,
        type: 'error'
      });

      // Audit Log
      await logAudit('request_rejected', 'election_requests', selectedRequest.id, { 
        creator_id: selectedRequest.creator_id, 
        reason: rejectionReason 
      });

      showToast('Request Rejected', 'Election creator request rejected.', 'warning');
      setIsRejectModalOpen(false);
      setIsDrawerOpen(false);
      setRejectionReason('');
      fetchRequests();
    } catch (err: any) {
      showToast('Rejection Failed', err.message || 'An error occurred', 'error');
    }
  };

  // Stats
  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 'pending').length,
    approved: requests.filter(r => r.status === 'approved').length,
    rejected: requests.filter(r => r.status === 'rejected').length,
  };

  // Sort & Filter logic
  const handleSort = (field: keyof ElectionRequest) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredRequests = requests
    .filter(req => {
      const matchSearch = 
        req.profiles?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        req.organization?.toLowerCase().includes(search.toLowerCase()) ||
        req.email?.toLowerCase().includes(search.toLowerCase()) ||
        req.purpose?.toLowerCase().includes(search.toLowerCase());
      
      const matchStatus = statusFilter === 'all' ? true : req.status === statusFilter;
      
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      // Handle nested profile object
      if (sortField === 'profiles') {
        aVal = a.profiles?.full_name || '';
        bVal = b.profiles?.full_name || '';
      }

      if (aVal === undefined) return 1;
      if (bVal === undefined) return -1;
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

  // Pagination
  const totalPages = Math.ceil(filteredRequests.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredRequests.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight dark:text-white">Creator Requests</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Review requests from users who want to host elections
            </p>
          </div>
        </div>

        {/* Stats Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Requests</p>
            <h3 className="text-3xl font-bold text-slate-800 dark:text-white mt-2">{stats.total}</h3>
          </div>
          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm">
            <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider">Pending</p>
            <h3 className="text-3xl font-bold text-amber-500 mt-2">{stats.pending}</h3>
          </div>
          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm">
            <p className="text-xs font-semibold text-emerald-500 uppercase tracking-wider">Approved</p>
            <h3 className="text-3xl font-bold text-emerald-500 mt-2">{stats.approved}</h3>
          </div>
          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm">
            <p className="text-xs font-semibold text-red-500 uppercase tracking-wider">Rejected</p>
            <h3 className="text-3xl font-bold text-red-500 mt-2">{stats.rejected}</h3>
          </div>
        </div>

        {/* Filters and Table Area */}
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
                placeholder="Search requests..."
                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
            </div>
            
            <div className="flex gap-3 w-full sm:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                className="w-full sm:w-auto px-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-8 text-center text-slate-500 dark:text-slate-400">
                <div className="w-8 h-8 border-4 border-indigo-650 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                Loading requests...
              </div>
            ) : currentItems.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                No creator requests match your filters.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase border-b border-slate-100 dark:border-brandBorder-dark">
                    <th className="py-4 px-6 cursor-pointer" onClick={() => handleSort('profiles')}>
                      <div className="flex items-center gap-1.5">
                        <span>Creator Name</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="py-4 px-6 cursor-pointer" onClick={() => handleSort('organization')}>
                      <div className="flex items-center gap-1.5">
                        <span>Organization</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="py-4 px-6 cursor-pointer" onClick={() => handleSort('email')}>
                      <div className="flex items-center gap-1.5">
                        <span>Email</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="py-4 px-6 cursor-pointer" onClick={() => handleSort('created_at')}>
                      <div className="flex items-center gap-1.5">
                        <span>Submitted</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-brandBorder-dark">
                  {currentItems.map((req) => (
                    <tr 
                      key={req.id} 
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10 cursor-pointer transition-colors"
                      onClick={() => { setSelectedRequest(req); setIsDrawerOpen(true); }}
                    >
                      <td className="py-4 px-6 font-semibold dark:text-white">
                        {req.profiles?.full_name}
                      </td>
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400">
                        {req.organization}
                      </td>
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400">
                        {req.email}
                      </td>
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400 text-xs">
                        {formatDateTime(req.created_at)}
                      </td>
                      <td className="py-4 px-6">
                        <span className={cn(
                          "px-2.5 py-1 rounded-full text-xs font-semibold border",
                          req.status === 'approved' && "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30",
                          req.status === 'pending' && "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30",
                          req.status === 'rejected' && "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30"
                        )}>
                          {req.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => { setSelectedRequest(req); setIsDrawerOpen(true); }}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-indigo-600 dark:text-indigo-400 transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-50 dark:border-brandBorder-dark flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredRequests.length)} of {filteredRequests.length} items
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-4 py-2 text-xs font-semibold text-slate-750 dark:text-slate-350 bg-slate-50 dark:bg-slate-800 rounded-lg select-none">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* SIDE DETAILS DRAWER */}
        {isDrawerOpen && selectedRequest && (
          <div className="fixed inset-0 z-40 flex justify-end">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" 
              onClick={() => setIsDrawerOpen(false)} 
            />
            
            {/* Drawer Body */}
            <div className="relative w-full max-w-lg bg-white dark:bg-brandSurface-dark h-full p-8 shadow-2xl flex flex-col z-50 overflow-y-auto animate-page-enter">
              <div className="flex items-center justify-between pb-4 border-b border-slate-50 dark:border-slate-800/80 mb-6">
                <h3 className="text-xl font-bold dark:text-white">Request Details</h3>
                <button 
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 transition-colors"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              {/* Profile summary */}
              <div className="space-y-6 flex-grow">
                <div>
                  <h4 className="text-xs font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wider mb-2">Creator Profile</h4>
                  <div className="bg-slate-50 dark:bg-slate-800/30 rounded-xl p-4 space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500 dark:text-slate-400">Full Name:</span>
                      <span className="font-semibold dark:text-white">{selectedRequest.profiles?.full_name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500 dark:text-slate-400">Email:</span>
                      <span className="font-semibold dark:text-white truncate max-w-xs">{selectedRequest.email}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500 dark:text-slate-400">Phone:</span>
                      <span className="font-semibold dark:text-white">{selectedRequest.phone || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wider mb-2">Host Details</h4>
                  <div className="bg-slate-50 dark:bg-slate-800/30 rounded-xl p-4 space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500 dark:text-slate-400">Organization:</span>
                      <span className="font-semibold dark:text-white">{selectedRequest.organization}</span>
                    </div>
                    <div className="flex flex-col text-sm pt-2 border-t border-slate-100 dark:border-slate-800/50">
                      <span className="text-slate-500 dark:text-slate-400 mb-1">Purpose Description:</span>
                      <span className="font-medium text-slate-700 dark:text-slate-350 leading-relaxed text-sm bg-white dark:bg-slate-800/80 p-3 rounded-lg border border-slate-100 dark:border-brandBorder-dark">
                        {selectedRequest.purpose}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedRequest.status === 'rejected' && (
                  <div>
                    <h4 className="text-xs font-bold text-red-500 uppercase tracking-wider mb-2">Rejection Reason</h4>
                    <div className="bg-red-50 dark:bg-red-950/15 border border-red-100 dark:border-red-950/30 rounded-xl p-4">
                      <p className="text-sm text-red-800 dark:text-red-400 leading-relaxed">
                        {selectedRequest.rejection_reason}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons (Only visible if status is pending) */}
              {selectedRequest.status === 'pending' && (
                <div className="flex gap-4 pt-6 border-t border-slate-100 dark:border-slate-850">
                  <button
                    onClick={() => setIsRejectModalOpen(true)}
                    className="w-1/2 bg-red-50 hover:bg-red-100 dark:bg-red-950/10 dark:hover:bg-red-950/20 text-red-600 dark:text-red-400 font-semibold py-3 px-6 rounded-xl transition-all text-sm active:scale-[0.98]"
                  >
                    Reject Request
                  </button>
                  <button
                    onClick={() => handleApprove(selectedRequest)}
                    className="w-1/2 bg-emerald-650 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-md shadow-emerald-100 dark:shadow-none hover:shadow-emerald-200 text-sm active:scale-[0.98]"
                  >
                    Approve Creator
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* REJECT MODAL */}
        {isRejectModalOpen && selectedRequest && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsRejectModalOpen(false)} />
            <div className="bg-white dark:bg-brandSurface-dark rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 dark:border-brandBorder-dark z-10 animate-page-enter">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">Reject Creator Request</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Please provide a reason for rejecting the request from {selectedRequest.profiles?.full_name}.
              </p>

              <form onSubmit={handleRejectSubmit} className="mt-4 space-y-4">
                <div>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => { setRejectionReason(e.target.value); setRejectErrors(''); }}
                    placeholder="Enter reason..."
                    rows={4}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  {rejectErrors && (
                    <span className="text-xs text-red-500 mt-1.5 block">{rejectErrors}</span>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsRejectModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-350 text-sm font-semibold rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-red-150 dark:shadow-none hover:shadow-red-200"
                  >
                    Confirm Rejection
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
};

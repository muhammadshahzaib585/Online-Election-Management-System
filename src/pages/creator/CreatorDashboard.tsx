import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ConfirmModal } from '../../components/shared/ConfirmModal';
import { useToastStore } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import { formatDateTime, logAudit } from '../../lib/utils';
import { jsPDF } from 'jspdf';
import { 
  Plus, Edit, Trash2, Users, UserCheck, Calendar, Play, Square, Award, Download, CheckSquare, BarChart3, Lock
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
  is_locked: boolean;
  created_at: string;
  registeredCount?: number;
  votesCount?: number;
}

export const CreatorDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToastStore();

  const [elections, setElections] = useState<Election[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [selectedElection, setSelectedElection] = useState<Election | null>(null);
  const [modalType, setModalType] = useState<'delete' | 'start' | 'end' | 'none'>('none');

  const fetchCreatorData = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const creatorId = session?.user?.id;
      if (!creatorId) return;

      // Fetch elections
      const { data: elecs, error } = await supabase
        .from('elections')
        .select('*')
        .eq('creator_id', creatorId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch registration counts
      const { data: regs } = await supabase.from('voter_registrations').select('election_id');
      const { data: votes } = await supabase.from('votes').select('election_id');

      const mapped = (elecs || []).map((el: any) => {
        const countRegs = (regs || []).filter((r: any) => r.election_id === el.id).length;
        const countVotes = (votes || []).filter((v: any) => v.election_id === el.id).length;
        return {
          ...el,
          registeredCount: countRegs,
          votesCount: countVotes
        };
      });

      setElections(mapped as Election[]);
    } catch (err: any) {
      showToast('Error', 'Failed to retrieve elections', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCreatorData();
  }, []);

  // Life Cycle Operations: Delete
  const handleDeleteElection = async () => {
    if (!selectedElection) return;
    try {
      const { error } = await supabase
        .from('elections')
        .delete()
        .eq('id', selectedElection.id);

      if (error) throw error;
      showToast('Election Deleted', 'Draft election removed successfully.', 'warning');
      await logAudit('election_deleted', 'elections', selectedElection.id, { title: selectedElection.title });
      
      setSelectedElection(null);
      setModalType('none');
      fetchCreatorData();
    } catch (err: any) {
      showToast('Error', 'Failed to delete election', 'error');
    }
  };

  // Life Cycle Operations: Start
  const handleStartElection = async () => {
    if (!selectedElection) return;
    try {
      const { error } = await supabase
        .from('elections')
        .update({ 
          status: 'active',
          start_time: new Date().toISOString() // Override start time to now
        })
        .eq('id', selectedElection.id);

      if (error) throw error;

      // Send notifications to approved voters
      const { data: approvedVoters } = await supabase
        .from('voter_registrations')
        .select('voter_id')
        .eq('election_id', selectedElection.id)
        .eq('status', 'approved');

      if (approvedVoters && approvedVoters.length > 0) {
        const notifPayloads = approvedVoters.map(v => ({
          user_id: v.voter_id,
          title: 'Voting Is Live!',
          body: `Voting for "${selectedElection.title}" is now open. Enter the booth to cast your ballot.`,
          type: 'success'
        }));
        await supabase.from('notifications').insert(notifPayloads);
      }

      showToast('Election Live', `Polls for "${selectedElection.title}" are now open.`, 'success');
      await logAudit('election_started', 'elections', selectedElection.id, { title: selectedElection.title });
      
      setSelectedElection(null);
      setModalType('none');
      fetchCreatorData();
    } catch (err: any) {
      showToast('Error', 'Failed to start election', 'error');
    }
  };

  // Life Cycle Operations: End
  const handleEndElection = async () => {
    if (!selectedElection) return;
    try {
      const { error } = await supabase
        .from('elections')
        .update({ 
          status: 'completed',
          end_time: new Date().toISOString()
        })
        .eq('id', selectedElection.id);

      if (error) throw error;

      // Notify voters
      const { data: approvedVoters } = await supabase
        .from('voter_registrations')
        .select('voter_id')
        .eq('election_id', selectedElection.id)
        .eq('status', 'approved');

      if (approvedVoters && approvedVoters.length > 0) {
        const notifPayloads = approvedVoters.map(v => ({
          user_id: v.voter_id,
          title: 'Election Results Published',
          body: `Voting for "${selectedElection.title}" has concluded. You can now view the results.`,
          type: 'info'
        }));
        await supabase.from('notifications').insert(notifPayloads);
      }

      showToast('Election Closed', `Polls for "${selectedElection.title}" are now sealed.`, 'success');
      await logAudit('election_ended', 'elections', selectedElection.id, { title: selectedElection.title });
      
      setSelectedElection(null);
      setModalType('none');
      fetchCreatorData();
    } catch (err: any) {
      showToast('Error', 'Failed to close election', 'error');
    }
  };

  // Action: Export Audit Logs (JSON format download)
  const handleDownloadAuditLogs = async (elec: Election) => {
    try {
      // Fetch votes ledger (strictly decoupled)
      const { data: votes } = await supabase
        .from('votes')
        .select('id, candidate_id, created_at')
        .eq('election_id', elec.id);

      const { data: candidates } = await supabase
        .from('candidates')
        .select('id, name')
        .eq('election_id', elec.id);

      const mappedLogs = (votes || []).map(v => {
        const candName = (candidates || []).find(c => c.id === v.candidate_id)?.name || 'Unknown Candidate';
        return {
          ballot_id: v.id,
          candidate_voted: candName,
          timestamp: v.created_at,
          verification: 'SECURE_DECOUPLED_LEDGER'
        };
      });

      const blob = new Blob([JSON.stringify(mappedLogs, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${elec.title.replace(/\s+/g, '-').toLowerCase()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      showToast('Logs Downloaded', 'Audit ledger log file saved.', 'success');
    } catch (err) {
      showToast('Export Failed', 'An error occurred during export.', 'error');
    }
  };

  // Action: Download Results PDF
  const handleDownloadResultsPDF = async (elec: Election) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Fetch Candidates & Votes count
    const { data: cands } = await supabase.from('candidates').select('*').eq('election_id', elec.id);
    const { data: votes } = await supabase.from('votes').select('*').eq('election_id', elec.id);

    const results = (cands || []).map(c => {
      const count = (votes || []).filter(v => v.candidate_id === c.id).length;
      return { ...c, votesCount: count };
    }).sort((a, b) => b.votesCount - a.votesCount);

    const winnerCand = results[0];

    // PDF Styling
    doc.setDrawColor(99, 102, 241);
    doc.setLineWidth(1.5);
    doc.rect(10, 10, 190, 277);

    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(30, 41, 59);
    doc.text('ELECTION TALLY REPORT', 105, 30, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 105, 36, { align: 'center' });

    doc.setDrawColor(226, 232, 240);
    doc.line(20, 44, 190, 44);

    // Metadata
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(71, 85, 105);
    doc.text('Election Title:', 25, 55);
    doc.setFont('helvetica', 'normal');
    doc.text(elec.title, 60, 55);

    doc.setFont('helvetica', 'bold');
    doc.text('Category:', 25, 65);
    doc.setFont('helvetica', 'normal');
    doc.text(elec.category, 60, 65);

    doc.setFont('helvetica', 'bold');
    doc.text('Total Votes Cast:', 25, 75);
    doc.setFont('helvetica', 'normal');
    doc.text(`${votes?.length || 0} votes`, 60, 75);

    doc.line(20, 85, 190, 85);

    // Candidates tallies
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(30, 41, 59);
    doc.text('Final Candidate Tallies', 25, 98);

    doc.setFontSize(10);
    let yPos = 110;
    results.forEach((cand, idx) => {
      doc.setFont('helvetica', 'bold');
      doc.text(`${idx + 1}. ${cand.name}`, 25, yPos);
      doc.setFont('helvetica', 'normal');
      doc.text(cand.designation, 25, yPos + 5);
      
      doc.setFont('helvetica', 'bold');
      doc.text(`${cand.votesCount} votes`, 150, yPos + 3);
      
      doc.setDrawColor(241, 245, 249);
      doc.line(25, yPos + 10, 185, yPos + 10);
      yPos += 16;
    });

    // Winner box
    if (winnerCand) {
      doc.setDrawColor(16, 185, 129);
      doc.setFillColor(240, 253, 244);
      doc.roundedRect(25, yPos + 10, 160, 25, 3, 3, 'FD');
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(22, 101, 52);
      doc.text('DECLARED WINNER:', 35, yPos + 20);
      doc.setFontSize(14);
      doc.text(winnerCand.name.toUpperCase(), 35, yPos + 28);
    }

    doc.save(`results-${elec.title.replace(/\s+/g, '-').toLowerCase()}.pdf`);
    showToast('PDF Downloaded', 'Final results report saved as PDF.', 'success');
  };

  const stats = {
    total: elections.length,
    active: elections.filter(e => e.status === 'active').length,
    voters: elections.reduce((sum, e) => sum + (e.registeredCount || 0), 0),
    votes: elections.reduce((sum, e) => sum + (e.votesCount || 0), 0),
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight dark:text-white">Host Workspace</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Manage your elections, vetting rosters, and audit tallies
            </p>
          </div>
          <Link
            to="/creator/elections/new"
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm flex items-center gap-2 shadow-md shadow-indigo-100 hover:shadow-indigo-200 transition-all active:scale-[0.98]"
          >
            <Plus className="w-5 h-5" />
            <span>Create Election</span>
          </Link>
        </div>

        {/* Stats Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm">
            <p className="text-xs font-semibold text-slate-400 uppercase">Elections Hosted</p>
            <h3 className="text-3xl font-bold text-slate-800 dark:text-white mt-2">{stats.total}</h3>
          </div>
          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm">
            <p className="text-xs font-semibold text-indigo-650 text-indigo-600 uppercase">Active Polls</p>
            <h3 className="text-3xl font-bold text-indigo-650 text-indigo-600 mt-2">{stats.active}</h3>
          </div>
          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm">
            <p className="text-xs font-semibold text-cyan-600 uppercase">Enrolled Voters</p>
            <h3 className="text-3xl font-bold text-cyan-650 text-cyan-600 mt-2">{stats.voters}</h3>
          </div>
          <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm">
            <p className="text-xs font-semibold text-emerald-500 uppercase">Total Votes Cast</p>
            <h3 className="text-3xl font-bold text-emerald-500 mt-2">{stats.votes}</h3>
          </div>
        </div>

        {/* Elections Grid */}
        {loading ? (
          <div className="p-8 text-center text-slate-500">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            Loading elections index...
          </div>
        ) : elections.length === 0 ? (
          <div className="p-12 text-center text-slate-400 border border-dashed rounded-2xl bg-white dark:bg-brandSurface-dark border-slate-200 dark:border-slate-800">
            <p className="font-semibold text-lg">No elections created yet</p>
            <p className="text-xs text-slate-500 mt-1 mb-4">Click "Create Election" to start your first voting poll.</p>
            <Link
              to="/creator/elections/new"
              className="px-4 py-2 border border-slate-200 text-slate-700 dark:text-slate-300 hover:bg-slate-50 rounded-xl text-xs"
            >
              Get Started
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {elections.map((elec) => (
              <div 
                key={elec.id}
                className="bg-white dark:bg-brandSurface-dark border border-slate-100 dark:border-brandBorder-dark rounded-2xl p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start gap-4 mb-3">
                    <span className="bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-350 text-[10px] font-bold px-2.5 py-0.5 rounded-md uppercase">
                      {elec.category}
                    </span>
                    <span className={cn(
                      "px-2.5 py-0.5 rounded-full text-[10px] font-bold border capitalize",
                      elec.status === 'active' && "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30",
                      elec.status === 'upcoming' && "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30",
                      elec.status === 'completed' && "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30",
                      elec.status === 'draft' && "bg-slate-50 text-slate-650 border-slate-200 dark:bg-slate-800 dark:text-slate-350 dark:border-slate-700"
                    )}>
                      {elec.status}
                    </span>
                  </div>

                  <h3 className="font-bold text-lg dark:text-white leading-snug">{elec.title}</h3>
                  
                  <div className="grid grid-cols-2 gap-4 mt-6 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-slate-400" />
                      <span>{elec.registeredCount} / {elec.max_voters} Registered</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckSquare className="w-4 h-4 text-slate-400" />
                      <span>{elec.votesCount} Votes Cast</span>
                    </div>
                  </div>
                </div>

                {/* Context-Specific Action Buttons */}
                <div className="border-t border-slate-50 dark:border-slate-800/80 pt-4 mt-6">
                  
                  {elec.status === 'draft' && (
                    <div className="flex flex-wrap gap-2 justify-end">
                      <Link 
                        to={`/creator/elections/${elec.id}/candidates`}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold transition-colors"
                      >
                        Candidates
                      </Link>
                      <Link 
                        to={`/creator/elections/${elec.id}/voters`}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold transition-colors"
                      >
                        Waitlist
                      </Link>
                      <button
                        onClick={() => navigate(`/creator/elections/${elec.id}/edit`)}
                        className="p-2 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-850 dark:hover:text-slate-200 rounded-lg"
                        title="Edit Details"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => { setSelectedElection(elec); setModalType('delete'); }}
                        className="p-2 border border-red-200 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/15 rounded-lg"
                        title="Delete Election"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {elec.status === 'upcoming' && (
                    <div className="flex flex-wrap gap-2 justify-between items-center">
                      <div className="flex gap-2">
                        <Link 
                          to={`/creator/elections/${elec.id}/candidates`}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-750 dark:text-slate-300 rounded-lg text-xs font-semibold"
                        >
                          Candidates
                        </Link>
                        <Link 
                          to={`/creator/elections/${elec.id}/voters`}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-750 dark:text-slate-300 rounded-lg text-xs font-semibold"
                        >
                          Roster
                        </Link>
                      </div>
                      
                      {elec.is_locked ? (
                        <button
                          onClick={() => { setSelectedElection(elec); setModalType('start'); }}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm active:scale-[0.97]"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Start Poll</span>
                        </button>
                      ) : (
                        <span className="text-[10px] text-amber-500 font-bold bg-amber-50 dark:bg-amber-950/15 px-2 py-1 rounded border border-amber-100 dark:border-amber-900/30 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          <span>Unlock & Lock List First</span>
                        </span>
                      )}
                    </div>
                  )}

                  {elec.status === 'active' && (
                    <div className="flex flex-wrap gap-2 justify-between items-center">
                      <Link 
                        to={`/creator/elections/${elec.id}/voters`}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-750 dark:text-slate-300 rounded-lg text-xs font-semibold"
                      >
                        Monitor Voters
                      </Link>
                      
                      <button
                        onClick={() => { setSelectedElection(elec); setModalType('end'); }}
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm active:scale-[0.97]"
                      >
                        <Square className="w-3.5 h-3.5" />
                        <span>Stop Poll</span>
                      </button>
                    </div>
                  )}

                  {elec.status === 'completed' && (
                    <div className="flex flex-wrap gap-2 justify-between items-center">
                      <Link 
                        to={`/elections/${elec.id}`}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-750 dark:text-slate-350 rounded-lg text-xs font-semibold flex items-center gap-1"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>View Results</span>
                      </Link>

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleDownloadAuditLogs(elec)}
                          className="p-2 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-250 rounded-lg"
                          title="Download Decoupled Audit Logs (JSON)"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDownloadResultsPDF(elec)}
                          className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-lg text-xs font-bold flex items-center gap-1"
                        >
                          <span>Results PDF</span>
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            ))}
          </div>
        )}

        {/* DELETE CONFIRM */}
        <ConfirmModal
          isOpen={modalType === 'delete'}
          onClose={() => { setSelectedElection(null); setModalType('none'); }}
          onConfirm={handleDeleteElection}
          title="Delete Election Draft"
          message={`Are you sure you want to delete "${selectedElection?.title}"? All configurations and candidates will be lost permanently.`}
          confirmText="Delete Draft"
          type="danger"
        />

        {/* START CONFIRM */}
        <ConfirmModal
          isOpen={modalType === 'start'}
          onClose={() => { setSelectedElection(null); setModalType('none'); }}
          onConfirm={handleStartElection}
          title="Open Polls"
          message={`Ready to start voting for "${selectedElection?.title}"? The poll will be open immediately and approved voters can cast ballots.`}
          confirmText="Start Voting Now"
          type="info"
        />

        {/* STOP CONFIRM */}
        <ConfirmModal
          isOpen={modalType === 'end'}
          onClose={() => { setSelectedElection(null); setModalType('none'); }}
          onConfirm={handleEndElection}
          title="Seal Polls & Terminate Voting"
          message={`Are you sure you want to stop voting for "${selectedElection?.title}"? This will close ballot entries, compile results, and declare the winner.`}
          confirmText="Stop & Seal Polls"
          type="danger"
        />

      </div>
    </DashboardLayout>
  );
};

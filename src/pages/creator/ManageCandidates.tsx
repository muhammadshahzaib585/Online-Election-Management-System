import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ConfirmModal } from '../../components/shared/ConfirmModal';
import { useToastStore } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import { logAudit } from '../../lib/utils';
import { Plus, Edit3, Trash2, ArrowLeft, Image as ImageIcon, XCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

interface Candidate {
  id: string;
  election_id: string;
  name: string;
  designation: string;
  photo_url: string;
  manifesto: string;
  display_order: number;
}

export const ManageCandidates: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToastStore();

  const [electionTitle, setElectionTitle] = useState('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);

  // Form Drawer State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [manifesto, setManifesto] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Delete Modal State
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingCand, setDeletingCand] = useState<Candidate | null>(null);

  // Fetch election & candidates details
  const fetchData = async () => {
    if (!id) return;
    setLoading(true);

    const { data: elec } = await supabase
      .from('elections')
      .select('title, creator_id')
      .eq('id', id)
      .single();

    if (!elec) {
      showToast('Error', 'Election not found', 'error');
      navigate('/creator/dashboard');
      return;
    }
    setElectionTitle(elec.title);

    const { data: cands } = await supabase
      .from('candidates')
      .select('*')
      .eq('election_id', id)
      .order('display_order', { ascending: true });

    setCandidates((cands || []) as Candidate[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleOpenAdd = () => {
    setEditingCandidate(null);
    setName('');
    setDesignation('');
    setPhotoUrl('');
    setManifesto('');
    setErrors({});
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (cand: Candidate) => {
    setEditingCandidate(cand);
    setName(cand.name);
    setDesignation(cand.designation);
    setPhotoUrl(cand.photo_url);
    setManifesto(cand.manifesto);
    setErrors({});
    setIsDrawerOpen(true);
  };

  const handlePhotoUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          setPhotoUrl(result);
          showToast('Photo Uploaded', 'Candidate portrait updated successfully.', 'success');
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Candidate Name is required';
    if (!designation.trim()) errs.designation = 'Designation is required';
    if (!photoUrl) errs.photo = 'Candidate Photo is required';
    if (!manifesto || manifesto.length < 25 || manifesto.length > 250) {
      errs.manifesto = 'Manifesto must be between 25 and 250 characters';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !id) return;

    setSaving(true);
    try {
      const payload = {
        election_id: id,
        name,
        designation,
        photo_url: photoUrl,
        manifesto,
        display_order: editingCandidate ? editingCandidate.display_order : candidates.length
      };

      if (editingCandidate) {
        // Update
        const { error } = await supabase
          .from('candidates')
          .update(payload)
          .eq('id', editingCandidate.id);

        if (error) throw error;
        showToast('Candidate Updated', `${name} details updated.`, 'success');
        
        await logAudit('candidate_updated', 'candidates', editingCandidate.id, { name });
      } else {
        // Insert
        const { data, error } = await supabase
          .from('candidates')
          .insert(payload);

        if (error) throw error;
        
        const newId = Array.isArray(data) ? data[0]?.id : data?.id || 'mock-id';
        showToast('Candidate Added', `${name} registered as a candidate.`, 'success');
        
        await logAudit('candidate_added', 'candidates', newId, { name });
      }

      setIsDrawerOpen(false);
      fetchData();
    } catch (err: any) {
      showToast('Save Failed', err.message || 'An error occurred', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingCand) return;
    try {
      const { error } = await supabase
        .from('candidates')
        .delete()
        .eq('id', deletingCand.id);

      if (error) throw error;

      showToast('Candidate Removed', `${deletingCand.name} has been removed.`, 'warning');
      await logAudit('candidate_deleted', 'candidates', deletingCand.id, { name: deletingCand.name });
      
      setIsDeleteOpen(false);
      setDeletingCand(null);
      fetchData();
    } catch (err: any) {
      showToast('Delete Failed', err.message || 'An error occurred', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        
        {/* Back Link */}
        <Link 
          to="/creator/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight dark:text-white">Manage Candidates</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Election: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{electionTitle}</span>
            </p>
          </div>
          <button
            onClick={handleOpenAdd}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm flex items-center gap-2 shadow-md shadow-indigo-100 dark:shadow-none hover:shadow-indigo-200 transition-all active:scale-[0.98]"
          >
            <Plus className="w-5 h-5" />
            <span>Add Candidate</span>
          </button>
        </div>

        {/* Candidates Grid */}
        {loading ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            Loading candidates...
          </div>
        ) : candidates.length === 0 ? (
          <div className="p-12 text-center text-slate-400 dark:text-slate-550 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-brandSurface-dark">
            <p className="font-semibold text-lg">No candidates registered</p>
            <p className="text-xs text-slate-500 mt-1 mb-4">You need a minimum of 2 candidates to publish an election.</p>
            <button
              onClick={handleOpenAdd}
              className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-350 hover:bg-slate-50 rounded-xl text-xs"
            >
              Add Candidate
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                      className="w-16 h-16 rounded-full object-cover border-2 border-indigo-50 dark:border-slate-800"
                    />
                    <div>
                      <h4 className="font-bold text-base dark:text-white leading-tight">{cand.name}</h4>
                      <p className="text-xs text-slate-400 font-semibold mt-0.5">{cand.designation}</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-450 leading-relaxed line-clamp-4 bg-slate-50/50 dark:bg-slate-800/10 p-3 rounded-xl">
                    {cand.manifesto}
                  </p>
                </div>

                <div className="flex gap-2 justify-end mt-6 border-t border-slate-50 dark:border-slate-800 pt-4">
                  <button
                    onClick={() => handleOpenEdit(cand)}
                    className="p-2 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 rounded-lg transition-all"
                    title="Edit Candidate"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => { setDeletingCand(cand); setIsDeleteOpen(true); }}
                    className="p-2 border border-red-200 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/15 rounded-lg transition-all"
                    title="Delete Candidate"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ADD/EDIT DRAWER */}
        {isDrawerOpen && (
          <div className="fixed inset-0 z-40 flex justify-end">
            <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsDrawerOpen(false)} />
            <div className="relative w-full max-w-lg bg-white dark:bg-brandSurface-dark h-full p-8 shadow-2xl flex flex-col z-50 overflow-y-auto animate-page-enter">
              <div className="flex items-center justify-between pb-4 border-b border-slate-50 dark:border-slate-800 mb-6">
                <h3 className="text-xl font-bold dark:text-white">
                  {editingCandidate ? 'Edit Candidate' : 'Add Candidate'}
                </h3>
                <button 
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-6 flex-grow">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Candidate Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => { setName(e.target.value); setErrors(prev => ({ ...prev, name: '' })); }}
                    className={cn(
                      "w-full px-4 py-2 text-sm rounded-xl border bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2",
                      errors.name ? "border-red-550" : "border-slate-200 dark:border-slate-700"
                    )}
                  />
                  {errors.name && <span className="text-xs text-red-500 mt-1 block">{errors.name}</span>}
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Designation / Affiliation</label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => { setDesignation(e.target.value); setErrors(prev => ({ ...prev, designation: '' })); }}
                    className={cn(
                      "w-full px-4 py-2 text-sm rounded-xl border bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2",
                      errors.designation ? "border-red-550" : "border-slate-200 dark:border-slate-700"
                    )}
                  />
                  {errors.designation && <span className="text-xs text-red-500 mt-1 block">{errors.designation}</span>}
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Candidate Photo</label>
                  <div className="flex gap-4 items-center">
                    <button
                      type="button"
                      onClick={handlePhotoUpload}
                      className="px-4 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-xs hover:bg-slate-100 flex items-center gap-2"
                    >
                      <ImageIcon className="w-4 h-4" />
                      <span>Choose Portrait</span>
                    </button>
                    {photoUrl && (
                      <img 
                        src={photoUrl} 
                        alt="Candidate preview" 
                        className="w-12 h-12 object-cover rounded-full border border-slate-100"
                      />
                    )}
                  </div>
                  {errors.photo && <span className="text-xs text-red-500 mt-1 block">{errors.photo}</span>}
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Manifesto Description (25-250 chars)</label>
                  <textarea
                    value={manifesto}
                    onChange={(e) => { setManifesto(e.target.value); setErrors(prev => ({ ...prev, manifesto: '' })); }}
                    rows={6}
                    maxLength={250}
                    placeholder="Enter the candidate's agenda, promises, and biography..."
                    className={cn(
                      "w-full p-4 rounded-xl border bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 text-sm",
                      errors.manifesto ? "border-red-550" : "border-slate-200 dark:border-slate-700"
                    )}
                  />
                  {errors.manifesto && <span className="text-xs text-red-500 mt-1 block">{errors.manifesto}</span>}
                </div>

                <div className="flex gap-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(false)}
                    className="w-1/2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 py-3 font-semibold rounded-xl text-sm transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-1/2 bg-indigo-600 hover:bg-indigo-500 text-white py-3 font-semibold rounded-xl text-sm transition-all shadow-md shadow-indigo-150 hover:shadow-indigo-200"
                  >
                    {saving ? 'Saving...' : 'Save Candidate'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        <ConfirmModal
          isOpen={isDeleteOpen}
          onClose={() => { setIsDeleteOpen(false); setDeletingCand(null); }}
          onConfirm={handleDelete}
          title="Remove Candidate"
          message={`Are you sure you want to remove ${deletingCand?.name}? This action cannot be undone and will delete all their campaign records.`}
          confirmText="Yes, Delete"
          type="danger"
        />

      </div>
    </DashboardLayout>
  );
};

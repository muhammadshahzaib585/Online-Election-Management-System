import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useToastStore } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import { logAudit } from '../../lib/utils';
import { 
  Plus, Trash2, Calendar, FileText, Image as ImageIcon, Users, ChevronRight, ChevronLeft, Check, ArrowUp, ArrowDown
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface CandidateInput {
  id?: string;
  name: string;
  designation: string;
  photo_url: string;
  manifesto: string;
}

export const CreateElection: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { showToast } = useToastStore();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Step 1: Basic Info
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'Political' | 'Corporate' | 'Academic' | 'Community' | 'Other'>('Academic');
  const [coverUrl, setCoverUrl] = useState('');

  // Step 2: Schedule
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [maxVoters, setMaxVoters] = useState<number>(100);

  // Step 3: Candidates
  const [candidates, setCandidates] = useState<CandidateInput[]>([
    { name: '', designation: '', photo_url: '', manifesto: '' },
    { name: '', designation: '', photo_url: '', manifesto: '' },
  ]);

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fetch data if editing
  useEffect(() => {
    if (id) {
      const fetchElection = async () => {
        setLoading(true);
        const { data, error } = await supabase
          .from('elections')
          .select('*')
          .eq('id', id)
          .single();

        if (error || !data) {
          showToast('Error', 'Failed to fetch election details', 'error');
          navigate('/creator/dashboard');
          return;
        }

        if (data.status !== 'draft') {
          showToast('Access Denied', 'Only draft elections can be edited', 'warning');
          navigate('/creator/dashboard');
          return;
        }

        setTitle(data.title);
        setDescription(data.description);
        setCategory(data.category);
        setStartTime(data.start_time.substring(0, 16));
        setEndTime(data.end_time.substring(0, 16));
        setRegistrationDeadline(data.registration_deadline.substring(0, 16));
        setMaxVoters(data.max_voters);

        // Fetch candidates
        const { data: candData } = await supabase
          .from('candidates')
          .select('*')
          .eq('election_id', id)
          .order('display_order', { ascending: true });

        if (candData && candData.length > 0) {
          setCandidates(candData);
        }
        setLoading(false);
      };
      fetchElection();
    }
  }, [id]);

  // Image Upload helpers
  const handleImageUpload = (type: 'cover' | 'candidate', index?: number) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          if (type === 'cover') {
            setCoverUrl(result);
            showToast('Image Uploaded', 'Cover image updated successfully.', 'success');
          } else if (index !== undefined) {
            const updated = [...candidates];
            updated[index].photo_url = result;
            setCandidates(updated);
            showToast('Image Uploaded', `Photo for candidate ${index + 1} updated successfully.`, 'success');
          }
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  // Step 1 Validation
  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'Election Title is required';
    if (!description.trim()) errs.description = 'Description is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Step 2 Validation
  const validateStep2 = () => {
    const errs: Record<string, string> = {};
    if (!startTime) errs.startTime = 'Start Time is required';
    if (!endTime) errs.endTime = 'End Time is required';
    if (!registrationDeadline) errs.registrationDeadline = 'Registration Deadline is required';
    if (maxVoters <= 0) errs.maxVoters = 'Max Voters must be positive';

    if (startTime && endTime && new Date(startTime) >= new Date(endTime)) {
      errs.endTime = 'End Time must be after Start Time';
    }
    if (registrationDeadline && startTime && new Date(registrationDeadline) >= new Date(startTime)) {
      errs.registrationDeadline = 'Registration Deadline must be before Start Time';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Step 3 Validation
  const validateStep3 = () => {
    const errs: Record<string, string> = {};
    if (candidates.length < 2) {
      errs.candidatesCount = 'A minimum of 2 candidates is required';
    }

    candidates.forEach((cand, idx) => {
      if (!cand.name.trim()) errs[`cand-${idx}-name`] = 'Candidate Name is required';
      if (!cand.designation.trim()) errs[`cand-${idx}-designation`] = 'Designation is required';
      if (!cand.photo_url) errs[`cand-${idx}-photo`] = 'Candidate photo is required';
      if (!cand.manifesto || cand.manifesto.length < 25 || cand.manifesto.length > 250) {
        errs[`cand-${idx}-manifesto`] = 'Manifesto must be between 25 and 250 characters';
      }
    });

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Candidate modification helpers
  const addCandidate = () => {
    setCandidates([...candidates, { name: '', designation: '', photo_url: '', manifesto: '' }]);
  };

  const removeCandidate = (index: number) => {
    if (candidates.length <= 2) {
      showToast('Validation Error', 'You must have at least 2 candidates.', 'warning');
      return;
    }
    setCandidates(candidates.filter((_, i) => i !== index));
  };

  const updateCandidateField = (index: number, field: keyof CandidateInput, value: string) => {
    const updated = [...candidates];
    updated[index] = { ...updated[index], [field]: value };
    setCandidates(updated);
  };

  const moveCandidate = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === candidates.length - 1) return;

    const newIdx = direction === 'up' ? index - 1 : index + 1;
    const updated = [...candidates];
    const temp = updated[index];
    updated[index] = updated[newIdx];
    updated[newIdx] = temp;
    setCandidates(updated);
  };

  // Save Election
  const saveElection = async (publish: boolean) => {
    try {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      const creatorId = session?.user?.id;

      if (!creatorId) {
        showToast('Session Expired', 'Please log in again.', 'error');
        return;
      }

      const payload = {
        creator_id: creatorId,
        title,
        description,
        category,
        start_time: new Date(startTime).toISOString(),
        end_time: new Date(endTime).toISOString(),
        registration_deadline: new Date(registrationDeadline).toISOString(),
        max_voters: maxVoters,
        status: publish ? 'upcoming' : 'draft',
        is_published: publish,
      };

      let electionId = id;

      if (id) {
        // Update existing election
        const { error } = await supabase
          .from('elections')
          .update(payload)
          .eq('id', id);

        if (error) throw error;
        
        // Delete old candidates to rewrite them
        await supabase.from('candidates').delete().eq('election_id', id);
        
        showToast('Election Saved', 'Election details updated successfully.', 'success');
      } else {
        // Create new election
        const { data, error } = await supabase
          .from('elections')
          .insert(payload);

        if (error) throw error;
        
        // Fetch new ID (handling mock vs real return structure)
        electionId = Array.isArray(data) ? data[0]?.id : data?.id;
        
        // If data is empty (or we're running real DB insert returning empty due to RLS/policies output config),
        // we fallback or fetch the latest draft election created by this creator.
        if (!electionId) {
          const { data: latest } = await supabase
            .from('elections')
            .select('id')
            .eq('creator_id', creatorId)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();
          electionId = latest?.id;
        }

        showToast('Election Created', 'New election draft created successfully.', 'success');
      }

      if (!electionId) {
        throw new Error('Could not retrieve election reference');
      }

      // Save Candidates
      const candsPayload = candidates.map((cand, idx) => ({
        election_id: electionId,
        name: cand.name,
        designation: cand.designation,
        photo_url: cand.photo_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200&h=200',
        manifesto: cand.manifesto,
        display_order: idx
      }));

      const { error: candError } = await supabase
        .from('candidates')
        .insert(candsPayload);

      if (candError) throw candError;

      // Audit Log
      await logAudit(
        publish ? 'election_published' : 'election_created',
        'elections',
        electionId,
        { title }
      );

      navigate('/creator/dashboard');
    } catch (err: any) {
      showToast('Save Failed', err.message || 'An error occurred', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight dark:text-white">
            {id ? 'Edit Election' : 'Create New Election'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Complete the 4-step wizard to setup your online poll
          </p>
        </div>

        {/* Steps Indicators */}
        <div className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm flex items-center justify-around">
          {[
            { stepNum: 1, label: 'Basic Info', icon: <FileText className="w-4 h-4" /> },
            { stepNum: 2, label: 'Schedule', icon: <Calendar className="w-4 h-4" /> },
            { stepNum: 3, label: 'Candidates', icon: <Users className="w-4 h-4" /> },
            { stepNum: 4, label: 'Publish', icon: <Check className="w-4 h-4" /> },
          ].map((s) => (
            <div 
              key={s.stepNum}
              className={cn(
                "flex items-center gap-2 text-sm font-semibold select-none",
                step === s.stepNum ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400"
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-xl flex items-center justify-center border-2 transition-colors",
                step === s.stepNum 
                  ? "border-indigo-650 border-indigo-600 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400"
                  : step > s.stepNum 
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/10 text-emerald-500"
                    : "border-slate-200 dark:border-slate-800 text-slate-400"
              )}>
                {step > s.stepNum ? <Check className="w-4 h-4" /> : s.icon}
              </div>
              <span className="hidden sm:inline">{s.label}</span>
            </div>
          ))}
        </div>

        {/* STEP CONTENT CORES */}
        <div className="bg-white dark:bg-brandSurface-dark p-8 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm">
          
          {/* STEP 1: Basic Info */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Election Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => { setTitle(e.target.value); setErrors(prev => ({ ...prev, title: '' })); }}
                  placeholder="e.g. Apex Tech Club Board Elections 2026"
                  className={cn(
                    "w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 transition-all dark:text-white",
                    errors.title ? "border-red-500 focus:ring-red-100" : "border-slate-200 dark:border-slate-700 focus:ring-indigo-150 focus:border-indigo-500"
                  )}
                />
                {errors.title && <span className="text-xs text-red-500 mt-1.5 block">{errors.title}</span>}
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => { setDescription(e.target.value); setErrors(prev => ({ ...prev, description: '' })); }}
                  placeholder="Provide a comprehensive summary of the election, including details on eligibility and voting steps..."
                  rows={6}
                  className={cn(
                    "w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 transition-all dark:text-white",
                    errors.description ? "border-red-500 focus:ring-red-100" : "border-slate-200 dark:border-slate-700 focus:ring-indigo-150 focus:border-indigo-500"
                  )}
                />
                {errors.description && <span className="text-xs text-red-500 mt-1.5 block">{errors.description}</span>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e: any) => setCategory(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:text-white"
                  >
                    <option value="Political">Political</option>
                    <option value="Corporate">Corporate</option>
                    <option value="Academic">Academic</option>
                    <option value="Community">Community</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Cover Image
                  </label>
                  <div className="flex gap-4 items-center">
                    <button
                      type="button"
                      onClick={() => handleImageUpload('cover')}
                      className="px-4 py-2.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm hover:bg-slate-100 transition-colors flex items-center gap-2"
                    >
                      <ImageIcon className="w-4 h-4" />
                      <span>Upload cover image</span>
                    </button>
                    {coverUrl && (
                      <img 
                        src={coverUrl} 
                        alt="Election Cover" 
                        className="w-16 h-10 object-cover rounded-lg border border-slate-100"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Schedule & Limits */}
          {step === 2 && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Registration Deadline
                  </label>
                  <input
                    type="datetime-local"
                    value={registrationDeadline}
                    onChange={(e) => { setRegistrationDeadline(e.target.value); setErrors(prev => ({ ...prev, registrationDeadline: '' })); }}
                    className={cn(
                      "w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 dark:text-white",
                      errors.registrationDeadline ? "border-red-500" : "border-slate-200 dark:border-slate-700"
                    )}
                  />
                  {errors.registrationDeadline && <span className="text-xs text-red-500 mt-1.5 block">{errors.registrationDeadline}</span>}
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Start Date/Time
                  </label>
                  <input
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => { setStartTime(e.target.value); setErrors(prev => ({ ...prev, startTime: '' })); }}
                    className={cn(
                      "w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 dark:text-white",
                      errors.startTime ? "border-red-500" : "border-slate-200 dark:border-slate-700"
                    )}
                  />
                  {errors.startTime && <span className="text-xs text-red-500 mt-1.5 block">{errors.startTime}</span>}
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                    End Date/Time
                  </label>
                  <input
                    type="datetime-local"
                    value={endTime}
                    onChange={(e) => { setEndTime(e.target.value); setErrors(prev => ({ ...prev, endTime: '' })); }}
                    className={cn(
                      "w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 dark:text-white",
                      errors.endTime ? "border-red-500" : "border-slate-200 dark:border-slate-700"
                    )}
                  />
                  {errors.endTime && <span className="text-xs text-red-500 mt-1.5 block">{errors.endTime}</span>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Max Allowed Voters
                </label>
                <input
                  type="number"
                  value={maxVoters}
                  onChange={(e) => { setMaxVoters(parseInt(e.target.value) || 0); setErrors(prev => ({ ...prev, maxVoters: '' })); }}
                  className={cn(
                    "w-full max-w-xs px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 dark:text-white",
                    errors.maxVoters ? "border-red-500" : "border-slate-200 dark:border-slate-700"
                  )}
                />
                {errors.maxVoters && <span className="text-xs text-red-500 mt-1.5 block">{errors.maxVoters}</span>}
              </div>

              {/* Visual Timeline Preview */}
              {(registrationDeadline || startTime || endTime) && (
                <div className="bg-slate-50 dark:bg-slate-800/30 p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark">
                  <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-6">Schedule Timeline Preview</h4>
                  <div className="flex flex-col md:flex-row gap-6 justify-between items-start md:items-center relative">
                    
                    {/* Line Connector */}
                    <div className="hidden md:block absolute left-4 right-4 h-1 bg-slate-200 dark:bg-slate-700 top-4 z-0" />

                    {[
                      { label: 'Registration Closes', val: registrationDeadline, color: 'border-amber-500 text-amber-500' },
                      { label: 'Voting Opens', val: startTime, color: 'border-indigo-500 text-indigo-500' },
                      { label: 'Voting Closes', val: endTime, color: 'border-emerald-500 text-emerald-500' }
                    ].map((time, idx) => (
                      <div key={idx} className="flex md:flex-col items-center gap-4 md:gap-2 z-10 bg-slate-50 dark:bg-brandSurface-dark md:bg-transparent p-2 md:p-0 rounded-lg">
                        <div className={cn("w-9 h-9 rounded-xl border-2 flex items-center justify-center font-bold text-sm bg-white dark:bg-slate-800 shadow-sm", time.color)}>
                          {idx + 1}
                        </div>
                        <div className="text-left md:text-center">
                          <p className="text-xs font-bold dark:text-white">{time.label}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {time.val ? new Date(time.val).toLocaleString() : 'Not Set'}
                          </p>
                        </div>
                      </div>
                    ))}

                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Candidates List */}
          {step === 3 && (
            <div className="space-y-8">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-slate-800 dark:text-white">Candidates List</h3>
                <button
                  type="button"
                  onClick={addCandidate}
                  className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 font-semibold rounded-xl text-sm flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Candidate</span>
                </button>
              </div>

              {errors.candidatesCount && (
                <div className="p-3 bg-red-50 dark:bg-red-950/10 border border-red-150 rounded-xl text-xs text-red-650 text-red-500 font-medium">
                  {errors.candidatesCount}
                </div>
              )}

              <div className="space-y-6">
                {candidates.map((cand, idx) => (
                  <div 
                    key={idx}
                    className="p-6 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-slate-100 dark:border-brandBorder-dark space-y-4 relative"
                  >
                    
                    {/* Index & Order Actions */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/25 px-2.5 py-1 rounded-lg">
                        Candidate #{idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => moveCandidate(idx, 'up')}
                          disabled={idx === 0}
                          className="p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveCandidate(idx, 'down')}
                          disabled={idx === candidates.length - 1}
                          className="p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCandidate(idx)}
                          className="p-1.5 border border-red-200 bg-white dark:bg-slate-800 text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/15"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Inputs */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      <div className="sm:col-span-2 space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">Candidate Name</label>
                          <input
                            type="text"
                            value={cand.name}
                            onChange={(e) => {
                              updateCandidateField(idx, 'name', e.target.value);
                              setErrors(prev => ({ ...prev, [`cand-${idx}-name`]: '' }));
                            }}
                            className={cn(
                              "w-full px-3 py-2 rounded-xl border bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm",
                              errors[`cand-${idx}-name`] ? "border-red-500" : "border-slate-250 border-slate-200 dark:border-slate-700"
                            )}
                          />
                          {errors[`cand-${idx}-name`] && <span className="text-[10px] text-red-500 mt-1 block">{errors[`cand-${idx}-name`]}</span>}
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">Designation / Role</label>
                          <input
                            type="text"
                            value={cand.designation}
                            onChange={(e) => {
                              updateCandidateField(idx, 'designation', e.target.value);
                              setErrors(prev => ({ ...prev, [`cand-${idx}-designation`]: '' }));
                            }}
                            className={cn(
                              "w-full px-3 py-2 rounded-xl border bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm",
                              errors[`cand-${idx}-designation`] ? "border-red-500" : "border-slate-250 border-slate-200 dark:border-slate-700"
                            )}
                          />
                          {errors[`cand-${idx}-designation`] && <span className="text-[10px] text-red-500 mt-1 block">{errors[`cand-${idx}-designation`]}</span>}
                        </div>
                      </div>

                      <div className="flex flex-col justify-center items-center p-4 bg-white dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700 rounded-2xl relative">
                        {cand.photo_url ? (
                          <img 
                            src={cand.photo_url} 
                            alt={cand.name || 'Candidate'} 
                            className="w-20 h-20 rounded-full object-cover border-2 border-indigo-50"
                          />
                        ) : (
                          <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400">
                            <ImageIcon className="w-8 h-8" />
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => handleImageUpload('candidate', idx)}
                          className="mt-3 text-xs font-bold text-indigo-600 hover:text-indigo-500"
                        >
                          Upload Photo
                        </button>
                        {errors[`cand-${idx}-photo`] && <span className="text-[10px] text-red-500 mt-1 block">{errors[`cand-${idx}-photo`]}</span>}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">Manifesto Description (25-250 chars)</label>
                      <textarea
                        value={cand.manifesto}
                        onChange={(e) => {
                          updateCandidateField(idx, 'manifesto', e.target.value);
                          setErrors(prev => ({ ...prev, [`cand-${idx}-manifesto`]: '' }));
                        }}
                        rows={3}
                        maxLength={250}
                        placeholder="Detail candidate's goals and promises..."
                        className={cn(
                          "w-full px-3 py-2 rounded-xl border bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm",
                          errors[`cand-${idx}-manifesto`] ? "border-red-500" : "border-slate-250 border-slate-200 dark:border-slate-700"
                        )}
                      />
                      {errors[`cand-${idx}-manifesto`] && <span className="text-[10px] text-red-500 mt-1 block">{errors[`cand-${idx}-manifesto`]}</span>}
                    </div>

                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4: Review & Publish */}
          {step === 4 && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-slate-800 dark:text-white">Review Election Summary</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-slate-50 dark:border-slate-800">
                <div className="sm:col-span-2 space-y-4">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Category Tag</span>
                    <p className="text-sm font-semibold dark:text-white text-indigo-650 text-indigo-600 mt-0.5">{category}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Election Title</span>
                    <p className="text-lg font-bold dark:text-white mt-0.5">{title}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Description Summary</span>
                    <p className="text-sm text-slate-600 dark:text-slate-450 leading-relaxed mt-1 bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl border border-slate-100 dark:border-brandBorder-dark">
                      {description}
                    </p>
                  </div>
                </div>

                <div className="space-y-4 bg-slate-50 dark:bg-slate-800/30 p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark">
                  <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Schedule Metrics</h4>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Registration Closes</span>
                    <p className="text-xs font-semibold mt-0.5 dark:text-white">{new Date(registrationDeadline).toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Start Time</span>
                    <p className="text-xs font-semibold mt-0.5 dark:text-white">{new Date(startTime).toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">End Time</span>
                    <p className="text-xs font-semibold mt-0.5 dark:text-white">{new Date(endTime).toLocaleString()}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Max Voters Capacity</span>
                    <p className="text-sm font-bold mt-0.5 dark:text-white">{maxVoters} voters</p>
                  </div>
                </div>
              </div>

              {/* Candidates preview */}
              <div className="space-y-4 pt-6 border-t border-slate-50 dark:border-slate-800">
                <h4 className="text-sm font-bold text-slate-800 dark:text-white">Candidates Vetted ({candidates.length})</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {candidates.map((cand, idx) => (
                    <div key={idx} className="flex gap-4 p-4 border border-slate-200 dark:border-brandBorder-dark rounded-xl bg-slate-50/20">
                      <img 
                        src={cand.photo_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200&h=200'} 
                        alt={cand.name} 
                        className="w-12 h-12 rounded-full object-cover border border-slate-100"
                      />
                      <div>
                        <h5 className="text-sm font-bold dark:text-white">{cand.name}</h5>
                        <p className="text-[10px] text-slate-400 font-semibold">{cand.designation}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-450 line-clamp-2 mt-1">{cand.manifesto}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* Nav buttons */}
          <div className="flex justify-between items-center mt-8 pt-6 border-t border-slate-100 dark:border-slate-850">
            <button
              type="button"
              onClick={() => setStep(prev => Math.max(prev - 1, 1))}
              disabled={step === 1}
              className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm disabled:opacity-30 transition-colors"
            >
              Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={() => {
                  if (step === 1 && validateStep1()) setStep(2);
                  if (step === 2 && validateStep2()) setStep(3);
                  if (step === 3 && validateStep3()) setStep(4);
                }}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm flex items-center gap-2 active:scale-[0.98] transition-all"
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => saveElection(false)}
                  disabled={loading}
                  className="px-5 py-2.5 bg-slate-150 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm hover:bg-slate-200 dark:bg-slate-800 transition-colors"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  onClick={() => saveElection(true)}
                  disabled={loading}
                  className="px-6 py-2.5 bg-indigo-650 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm active:scale-[0.98] transition-all"
                >
                  {loading ? 'Saving...' : 'Publish Election'}
                </button>
              </div>
            )}
          </div>

        </div>

      </div>
    </DashboardLayout>
  );
};

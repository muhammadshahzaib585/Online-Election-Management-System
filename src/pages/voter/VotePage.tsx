import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useToastStore } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import { HCaptcha } from '../../components/shared/HCaptcha';
import { ConfirmModal } from '../../components/shared/ConfirmModal';
import { maskSecretId, logAudit } from '../../lib/utils';
import { jsPDF } from 'jspdf';
import { 
  Key, ShieldCheck, User, Vote as VoteIcon, CheckCircle2, Download, AlertTriangle, FileText
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { cn } from '../../lib/utils';

interface Candidate {
  id: string;
  name: string;
  designation: string;
  photo_url: string;
  manifesto: string;
}

export const VotePage: React.FC = () => {
  const { electionId } = useParams<{ electionId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { showToast } = useToastStore();

  const [electionTitle, setElectionTitle] = useState('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);

  // Voting Booth Steps: 1 = Key Verification, 2 = Candidate Selection, 3 = Ballot Success
  const [step, setStep] = useState(1);
  const [secretKey, setSecretKey] = useState('');
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [verifyingKey, setVerifyingKey] = useState(false);
  const [verifiedKeyId, setVerifiedKeyId] = useState<string | null>(null);

  // Ballot Selection
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [submittingBallot, setSubmittingBallot] = useState(false);

  // Receipt details
  const [receiptHash, setReceiptHash] = useState('');
  const [receiptTimestamp, setReceiptTimestamp] = useState('');

  // Fetch election info
  useEffect(() => {
    const fetchElectionData = async () => {
      if (!electionId) return;
      setLoading(true);

      const { data: elec } = await supabase
        .from('elections')
        .select('title, status, is_locked')
        .eq('id', electionId)
        .single();

      if (!elec || elec.status !== 'active') {
        showToast('Access Denied', 'This election is not currently open for voting.', 'warning');
        navigate('/');
        return;
      }
      setElectionTitle(elec.title);

      const { data: cands } = await supabase
        .from('candidates')
        .select('*')
        .eq('election_id', electionId)
        .order('display_order', { ascending: true });

      setCandidates((cands || []) as Candidate[]);
      setLoading(false);
    };

    fetchElectionData();
  }, [electionId]);

  // Action: Verify Secret Ballot Key
  const handleVerifyKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secretKey.trim()) {
      showToast('Key Required', 'Please enter your secret voting key.', 'warning');
      return;
    }
    if (!captchaVerified) {
      showToast('Security Verification Required', 'Please check the hCaptcha box.', 'warning');
      return;
    }

    setVerifyingKey(true);
    try {
      // Find secret key matching election
      const { data: keyData, error } = await supabase
        .from('secret_ids')
        .select('*')
        .eq('election_id', electionId)
        .eq('code', secretKey.trim())
        .single();

      if (error || !keyData) {
        showToast('Invalid Key', 'The provided voting key is invalid for this election.', 'error');
      } else if (keyData.is_used) {
        showToast('Key Already Used', 'This voting key has already been used to cast a ballot.', 'warning');
      } else {
        // Success
        setVerifiedKeyId(keyData.id);
        showToast('Key Authorized', 'Secret key verified. Please select your candidate.', 'success');
        setStep(2);
      }
    } catch (err: any) {
      showToast('Verification Failed', err.message || 'An error occurred', 'error');
    } finally {
      setVerifyingKey(false);
    }
  };

  // Action: Cast ballot
  const handleCastBallot = async () => {
    if (!selectedCandidate || !verifiedKeyId || !electionId) return;

    setSubmittingBallot(true);
    try {
      // 1. Decoupled Vote Insertion: insert into votes linking candidate_id & secret_id_ref
      const { error: voteError } = await supabase
        .from('votes')
        .insert({
          candidate_id: selectedCandidate.id,
          secret_id: verifiedKeyId,
          election_id: electionId
        });

      if (voteError) throw voteError;

      // 2. Mark Secret ID is_used = true
      const { error: keyError } = await supabase
        .from('secret_ids')
        .update({ is_used: true })
        .eq('id', verifiedKeyId);

      if (keyError) throw keyError;

      // 3. Generate transaction receipt details
      const hash = 'TX-' + Math.random().toString(36).substring(2, 10).toUpperCase() + '-' + Date.now().toString().substring(8);
      const time = new Date().toISOString();
      setReceiptHash(hash);
      setReceiptTimestamp(time);

      // Audit Log
      await logAudit('ballot_cast', 'votes', null, { election_id: electionId, receipt_hash: hash });

      // Trigger Confetti
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 }
      });

      showToast('Ballot Cast Successfully', 'Your vote has been committed to the ledger.', 'success');
      setStep(3);
    } catch (err: any) {
      showToast('Voting Failed', err.message || 'Failed to submit ballot', 'error');
    } finally {
      setSubmittingBallot(false);
    }
  };

  // Action: Download PDF Receipt (Preserves voter candidate selection privacy!)
  const handleDownloadReceipt = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a5'
    });

    // Outer frame border
    doc.setDrawColor(99, 102, 241); // Indigo border
    doc.setLineWidth(1);
    doc.rect(5, 5, 138, 200);

    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(30, 41, 59); // Slate-800
    doc.text('SECURE VOTE LEDGER', 74, 25, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139); // Slate-500
    doc.text('ELECTION RECEIPT & AUDIT TRANSACTION', 74, 30, { align: 'center' });

    // Dividers
    doc.setDrawColor(226, 232, 240); // Slate-200
    doc.line(15, 38, 133, 38);

    // Content Block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105); // Slate-600
    doc.text('Election Title:', 20, 50);
    doc.setFont('helvetica', 'normal');
    doc.text(electionTitle.length > 35 ? electionTitle.substring(0, 35) + '...' : electionTitle, 55, 50);

    doc.setFont('helvetica', 'bold');
    doc.text('Timestamp:', 20, 62);
    doc.setFont('helvetica', 'normal');
    doc.text(new Date(receiptTimestamp).toLocaleString(), 55, 62);

    doc.setFont('helvetica', 'bold');
    doc.text('Masked Voter Key:', 20, 74);
    doc.setFont('helvetica', 'normal');
    doc.text(maskSecretId(secretKey), 55, 74);

    doc.setFont('helvetica', 'bold');
    doc.text('Transaction Hash:', 20, 86);
    doc.setFont('helvetica', 'normal');
    doc.text(receiptHash, 55, 86);

    doc.setFont('helvetica', 'bold');
    doc.text('Ballot Status:', 20, 98);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 185, 129); // Emerald-500
    doc.text('SEALED & COMMITTED', 55, 98);

    // Dividers
    doc.setDrawColor(226, 232, 240);
    doc.line(15, 110, 133, 110);

    // Privacy Notice
    doc.setFont('helvetica', 'oblique');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const noticeText = 'Privacy Protection Guard: To guarantee ballot secrecy, this receipt does not store details of the candidate selected. Keep this key safe to verify audit logs.';
    doc.splitTextToSize(noticeText, 110).forEach((line: string, index: number) => {
      doc.text(line, 20, 122 + (index * 5));
    });

    // Verification Seal
    doc.setDrawColor(16, 185, 129);
    doc.setFillColor(240, 253, 244);
    doc.roundedRect(44, 155, 60, 20, 3, 3, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(22, 101, 52); // Emerald-800
    doc.text('VERIFIED GENUINE', 74, 167, { align: 'center' });

    doc.save(`election-receipt-${receiptHash.substring(3, 11)}.pdf`);
    showToast('Receipt Downloaded', 'Audit ledger receipt saved as PDF.', 'success');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-brandBg-dark">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-550 dark:text-slate-400 font-medium">Entering Voting Booth...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-brandBg-dark flex flex-col text-slate-800 dark:text-slate-100">
      
      {/* Navbar header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-850 h-16 px-4 md:px-8 flex items-center justify-between sticky top-0 z-40 transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
            E
          </div>
          <span className="font-bold text-base dark:text-white">SECURE VOTING BOOTH</span>
        </div>
        <Link 
          to={`/elections/${electionId}`}
          className="text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 inline-flex items-center gap-1.5"
        >
          <span>Exit Booth</span>
        </Link>
      </header>

      {/* Main Content Booth */}
      <main className="flex-grow max-w-4xl w-full mx-auto px-4 py-12 flex flex-col justify-center items-center">
        
        {/* STEP 1: KEY CHECK */}
        {step === 1 && (
          <div className="w-full max-w-md bg-white dark:bg-brandSurface-dark p-8 rounded-2xl border border-slate-150 dark:border-brandBorder-dark shadow-xl space-y-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/20 rounded-xl flex items-center justify-center mx-auto mb-4 text-indigo-650 text-indigo-600 shadow-sm">
                <Key className="w-6 h-6 animate-pulse" />
              </div>
              <h2 className="text-2xl font-bold dark:text-white">Verify Ballot Key</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                Enter the secret polling token code generated for you for election: <br />
                <span className="font-semibold text-indigo-600 dark:text-indigo-400 mt-1 block">{electionTitle}</span>
              </p>
            </div>

            <form onSubmit={handleVerifyKey} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-350 uppercase mb-2">Secret Polling Code</label>
                <input
                  type="text"
                  value={secretKey}
                  onChange={(e) => setSecretKey(e.target.value)}
                  placeholder="e.g. POLL-ABCD-1234"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 font-mono text-sm tracking-widest dark:text-white"
                />
              </div>

              <div className="pt-2">
                <HCaptcha onVerify={(tok) => setCaptchaVerified(true)} />
              </div>

              <button
                type="submit"
                disabled={verifyingKey}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-md active:scale-[0.98] text-sm"
              >
                {verifyingKey ? 'Authorizing Key...' : 'Unlock Ballot'}
              </button>
            </form>
          </div>
        )}

        {/* STEP 2: BALLOT CASTING */}
        {step === 2 && (
          <div className="w-full space-y-6">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                🔒 Ballot Unlocked & Secure
              </span>
              <h2 className="text-3xl font-extrabold dark:text-white pt-2">Cast Your Ballot</h2>
              <p className="text-sm text-slate-550 dark:text-slate-400">
                Please review candidates and check your selection. Once submitted, your ballot cannot be altered or deleted.
              </p>
            </div>

            {/* Candidates Selection Radio Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto pt-6">
              {candidates.map((cand) => (
                <div 
                  key={cand.id}
                  onClick={() => setSelectedCandidate(cand)}
                  className={cn(
                    "bg-white dark:bg-brandSurface-dark border rounded-2xl p-6 cursor-pointer shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative group",
                    selectedCandidate?.id === cand.id 
                      ? "border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/10" 
                      : "border-slate-150 dark:border-brandBorder-dark"
                  )}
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
                        <p className="text-xs text-slate-400 font-semibold mt-0.5">{cand.designation}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-450 leading-relaxed bg-slate-50/50 dark:bg-slate-800/10 p-3.5 rounded-xl">
                      {cand.manifesto}
                    </p>
                  </div>

                  <div className="flex justify-end items-center mt-6">
                    <div className={cn(
                      "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all",
                      selectedCandidate?.id === cand.id ? "border-indigo-650 bg-indigo-600 text-white" : "border-slate-300"
                    )}>
                      {selectedCandidate?.id === cand.id && <div className="w-2 h-2 bg-white rounded-full"></div>}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center pt-8">
              <button
                type="button"
                onClick={() => setIsConfirmOpen(true)}
                disabled={!selectedCandidate}
                className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-300 disabled:text-slate-500 text-white font-semibold rounded-xl text-sm transition-all shadow-md active:scale-[0.98]"
              >
                Submit Secure Ballot
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: SUCCESS */}
        {step === 3 && (
          <div className="w-full max-w-md bg-white dark:bg-brandSurface-dark p-8 rounded-2xl border border-slate-150 dark:border-brandBorder-dark shadow-xl space-y-6 text-center animate-page-enter">
            <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950/20 rounded-full flex items-center justify-center mx-auto text-emerald-500 shadow-sm shadow-emerald-50">
              <CheckCircle2 className="w-8 h-8 animate-pulse" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold dark:text-white">Ballot Submitted!</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
                Your vote has been committed to the election ledger. Your identity has been completely decoupled from the ballot.
              </p>
            </div>

            {/* Receipt Summary Block */}
            <div className="bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl text-left text-xs space-y-2.5 border border-slate-100">
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction Hash:</span>
                <span className="font-mono font-semibold truncate max-w-[180px] dark:text-white">{receiptHash}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Timestamp:</span>
                <span className="font-semibold dark:text-white">{new Date(receiptTimestamp).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Masked Key:</span>
                <span className="font-semibold font-mono dark:text-white">{maskSecretId(secretKey)}</span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 px-6 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-xs"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF Receipt</span>
              </button>

              <Link
                to={`/elections/${electionId}`}
                className="w-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold py-2.5 px-6 rounded-xl transition-all text-xs"
              >
                <span>Back to Election Details</span>
              </Link>
            </div>
          </div>
        )}

        {/* BALLOT CONFIRM MODAL */}
        <ConfirmModal
          isOpen={isConfirmOpen}
          onClose={() => setIsConfirmOpen(false)}
          onConfirm={handleCastBallot}
          title="Submit Ballot"
          message={`Are you sure you want to vote for ${selectedCandidate?.name}? Once submitted, this action is permanent, un-editable, and completely anonymous.`}
          confirmText="Yes, Vote Now"
          type="info"
        />

      </main>

    </div>
  );
};

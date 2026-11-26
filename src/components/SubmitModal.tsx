import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  X,
  CheckCircle2,
  Mail,
  Sparkles,
  Loader2,
  ShieldCheck,
  Trash2,
  ExternalLink,
  Check,
  Lock,
  LogOut,
} from 'lucide-react';
import { MixItem, MoodGenre, MOOD_GENRES } from '../data/mixes';
import {
  fetchMixcloudMetadata,
  fetchSoundCloudMetadata,
  normalizeCloudcastKey,
} from '../utils/widgetApis';
import { clampString, sanitizeTags } from '../firebase';
import { CoverArtwork } from './CoverArtwork';

const SUBMISSION_CONTACT_EMAIL = 'maurice@nagacodex.cloud';

export interface PendingSubmission {
  ticketId: string;
  submittedByUid?: string;
  submittedByEmail?: string;
  djName: string;
  mixTitle: string;
  mixUrl: string;
  cloudcastKey: string;
  creatorProfileUrl: string;
  coverArt: string;
  genre: Exclude<MoodGenre, 'ALL'>;
  bpm: string;
  duration: string;
  durationSeconds: number;
  tags: string[];
  notes: string;
  senderEmail: string;
  platform: 'Mixcloud' | 'SoundCloud';
  submittedAt: string;
  status?: 'pending' | 'approved' | 'declined';
}

export interface SubmissionNotificationResult {
  emailSent: boolean;
  reason?: string;
  message?: string;
}

interface SubmitModalProps {
  isOpen: boolean;
  initialTab?: 'submit' | 'approval';
  onClose: () => void;
  onOpenPolicy: () => void;
  pendingSubmissions: PendingSubmission[];
  approvedMixes: MixItem[];
  approvedMixesCount: number;
  userEmail: string | null;
  isAdmin: boolean;
  authBusy: boolean;
  onSignInWithGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSubmitForApproval: (
    submission: PendingSubmission
  ) => Promise<SubmissionNotificationResult>;
  onApproveSubmission: (ticketId: string) => Promise<void>;
  onDeclineSubmission: (ticketId: string) => Promise<void>;
  onRemoveApprovedMix: (mixId: string) => Promise<void>;
}

function inferGenreFromTags(tags: string[], title: string): Exclude<MoodGenre, 'ALL'> {
  const combined = `${tags.join(' ')} ${title}`.toLowerCase();
  if (/reggae|dub|roots|rocksteady|ska|ambient|brazil|chill/.test(combined)) {
    return 'AMBIENT / DUB';
  }
  if (/hip-hop|hip hop|r&b|soul|funk|jazz|turntablism/.test(combined)) {
    return 'HIP-HOP / SOUL';
  }
  if (/shatta|dancehall|techno|cumbia|salsa|moombahton|3-step|club|bounce/.test(combined)) {
    return 'CLUB / TECHNO';
  }
  if (/late night|kompa|zouk|rumba|lovers rock/.test(combined)) {
    return 'LATE NIGHT';
  }
  return 'ELECTRONIC';
}

export function SubmitModal({
  isOpen,
  initialTab = 'submit',
  onClose,
  onOpenPolicy,
  pendingSubmissions,
  approvedMixes,
  approvedMixesCount,
  userEmail,
  isAdmin,
  authBusy,
  onSignInWithGoogle,
  onSignOut,
  onSubmitForApproval,
  onApproveSubmission,
  onDeclineSubmission,
  onRemoveApprovedMix,
}: SubmitModalProps) {
  const [activeTab, setActiveTab] = useState<'submit' | 'approval'>(initialTab);
  const [submitting, setSubmitting] = useState(false);

  const [djName, setDjName] = useState('');
  const [mixTitle, setMixTitle] = useState('');
  const [mixUrl, setMixUrl] = useState('');
  const [cloudcastKey, setCloudcastKey] = useState('');
  const [creatorProfileUrl, setCreatorProfileUrl] = useState('');
  const [coverArt, setCoverArt] = useState('');
  const [duration, setDuration] = useState('60:00');
  const [durationSeconds, setDurationSeconds] = useState(3600);
  const [tags, setTags] = useState<string[]>([]);
  const [genre, setGenre] = useState<Exclude<MoodGenre, 'ALL'>>('ELECTRONIC');
  const [bpm, setBpm] = useState('');
  const [notes, setNotes] = useState('');
  const [email, setEmail] = useState('');
  const [agreedPolicy, setAgreedPolicy] = useState(false);

  const [autoFillLoading, setAutoFillLoading] = useState(false);
  const [autoFillNotice, setAutoFillNotice] = useState<string | null>(null);
  const lastFetchedUrlRef = useRef('');

  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<PendingSubmission | null>(null);
  const [emailResult, setEmailResult] = useState<SubmissionNotificationResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (userEmail && !email) {
      setEmail(userEmail);
    }
  }, [userEmail, email]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const validateSourceUrl = (rawUrl: string): 'Mixcloud' | 'SoundCloud' | null => {
    try {
      const parsed = new URL(rawUrl.trim());
      const host = parsed.hostname.toLowerCase();
      if (host.includes('mixcloud.com')) return 'Mixcloud';
      if (host.includes('soundcloud.com')) return 'SoundCloud';
      return null;
    } catch {
      return null;
    }
  };

  const runAutoFill = async (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return;
    const platform = validateSourceUrl(trimmed);
    if (platform === 'SoundCloud') {
      setAutoFillLoading(true);
      setAutoFillNotice(null);
      lastFetchedUrlRef.current = trimmed;
      const info = await fetchSoundCloudMetadata(trimmed);
      // A newer URL was pasted while this one was loading.
      if (lastFetchedUrlRef.current !== trimmed) return;
      setAutoFillLoading(false);
      if (!info) {
        setAutoFillNotice('Could not read this SoundCloud link — check it is public, or fill details manually.');
        return;
      }
      setMixTitle(info.title);
      setDjName(info.djName);
      setCloudcastKey('');
      setCreatorProfileUrl(info.creatorProfileUrl);
      setCoverArt(info.coverArt);
      setDuration('60:00');
      setDurationSeconds(3600);
      setTags([]);
      setGenre(inferGenreFromTags([], info.title));
      if (!notes.trim() && info.description) {
        setNotes(info.description.slice(0, 220));
      }
      setAutoFillNotice('Auto-filled from SoundCloud');
      return;
    }
    if (platform !== 'Mixcloud') {
      setAutoFillNotice(null);
      return;
    }

    const key = normalizeCloudcastKey(trimmed);
    if (key.split('/').filter(Boolean).length < 2) return;

    setAutoFillLoading(true);
    setAutoFillNotice(null);
    lastFetchedUrlRef.current = trimmed;

    const meta = await fetchMixcloudMetadata(key);
    setAutoFillLoading(false);

    if (!meta) {
      setAutoFillNotice('Could not reach Mixcloud metadata — you can fill details manually.');
      return;
    }

    setMixTitle(meta.title);
    setDjName(meta.djName);
    setCloudcastKey(meta.cloudcastKey);
    setCreatorProfileUrl(meta.creatorProfileUrl);
    setCoverArt(meta.coverArt ?? '');
    setDuration(meta.duration);
    setDurationSeconds(meta.durationSeconds);
    setTags(meta.tags);
    setGenre(inferGenreFromTags(meta.tags, meta.title));
    if (!notes.trim() && meta.description) {
      setNotes(meta.description.slice(0, 220));
    }
    setAutoFillNotice(`Auto-filled from Mixcloud (${meta.duration})`);
  };

  // Auto-trigger Mixcloud metadata fetch as user pastes a valid Mixcloud show URL
  useEffect(() => {
    const trimmed = mixUrl.trim();
    if (!trimmed || trimmed === lastFetchedUrlRef.current) return;
    const platform = validateSourceUrl(trimmed);
    if (!platform) return;
    const key = normalizeCloudcastKey(trimmed);
    if (key.split('/').filter(Boolean).length < 2) return;

    const timer = window.setTimeout(() => {
      void runAutoFill(trimmed);
    }, 350);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mixUrl]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!userEmail) {
      setError('Please sign in with Google first to submit a mix into the live approval queue.');
      return;
    }

    if (!djName.trim() || !mixTitle.trim()) {
      setError('Please enter both your selector name and mix title.');
      return;
    }

    const detectedPlatform = validateSourceUrl(mixUrl);
    if (!detectedPlatform) {
      setError('Please provide a valid public Mixcloud or SoundCloud URL (https://...).');
      return;
    }

    if (!agreedPolicy) {
      setError(
        'Please confirm DJ responsibility and our Copyright & Embeds Policy before submitting.'
      );
      return;
    }

    const normalizedKey =
      detectedPlatform === 'Mixcloud'
        ? cloudcastKey || normalizeCloudcastKey(mixUrl)
        : '';
    const profileSegment = normalizedKey.split('/').filter(Boolean)[0] ?? '';
    const fallbackProfileUrl =
      creatorProfileUrl ||
      (detectedPlatform === 'Mixcloud' && profileSegment
        ? `https://www.mixcloud.com/${profileSegment}/`
        : mixUrl.trim());

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const record: PendingSubmission = {
      ticketId: `NR-SUB-${randomCode}-${Date.now().toString(36).toUpperCase()}`,
      djName: clampString(djName, 120),
      mixTitle: clampString(mixTitle, 200),
      mixUrl: clampString(mixUrl, 500),
      cloudcastKey: clampString(normalizedKey, 300),
      creatorProfileUrl: clampString(fallbackProfileUrl, 500),
      coverArt: clampString(coverArt, 600),
      genre,
      bpm: clampString(bpm || '118 BPM', 40),
      duration: clampString(duration || '60:00', 20),
      durationSeconds: Number(durationSeconds) || 3600,
      tags: sanitizeTags(tags, [genre, detectedPlatform]),
      notes: clampString(
        notes.trim() ||
          `${detectedPlatform} set submitted by ${djName.trim()} via Naga Radio Hub.`,
        500
      ),
      senderEmail: clampString(email || userEmail, 254),
      platform: detectedPlatform,
      submittedAt: new Date().toISOString().slice(0, 10),
    };

    try {
      setSubmitting(true);
      const notifyOutcome = await onSubmitForApproval(record);
      setEmailResult(notifyOutcome);
      setSubmitted(record);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save submission right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setDjName('');
    setMixTitle('');
    setMixUrl('');
    setCloudcastKey('');
    setCreatorProfileUrl('');
    setCoverArt('');
    setDuration('60:00');
    setDurationSeconds(3600);
    setTags([]);
    setBpm('');
    setNotes('');
    setEmail('');
    setAgreedPolicy(false);
    setAutoFillNotice(null);
    lastFetchedUrlRef.current = '';
    setError(null);
    setEmailResult(null);
    setSubmitted(null);
  };

  const genreOptions = MOOD_GENRES.filter((g): g is Exclude<MoodGenre, 'ALL'> => g !== 'ALL');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#121316]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-mix-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden overscroll-contain bg-[#FFFDF7] border-[3px] border-[#121316] shadow-[8px_8px_0px_#121316] text-[#121316]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header & Mode Switch */}
        <div className="bg-[#2E6BFF] text-white border-b-[3px] border-[#121316]">
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <p className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#F4C430]">
                NAGA CURATION DESK · WITH APPROVAL
              </p>
              <h2
                id="submit-mix-title"
                className="font-display text-lg font-extrabold uppercase tracking-tight text-white"
              >
                {activeTab === 'submit' ? 'SUBMIT A MIX FOR APPROVAL' : 'CURATOR APPROVAL QUEUE'}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close submit modal"
              className="p-2 text-[#121316] border-2 border-[#121316] bg-[#F4C430] hover:bg-[#FF5A36] shadow-[2px_2px_0px_#121316] cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Modal Sub-Tabs */}
          <div className="px-6 pb-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('submit')}
              className={`px-3.5 py-1.5 border-2 border-[#121316] font-mono text-xs font-bold uppercase tracking-[0.06em] cursor-pointer transition-colors ${
                activeTab === 'submit'
                  ? 'bg-[#F4C430] text-[#121316] shadow-[2px_2px_0px_#121316]'
                  : 'bg-[#121316]/30 text-white hover:bg-[#121316]/60'
              }`}
            >
              SUBMIT A MIX
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('approval')}
              className={`px-3.5 py-1.5 border-2 border-[#121316] font-mono text-xs font-bold uppercase tracking-[0.06em] cursor-pointer transition-colors tabular-nums ${
                activeTab === 'approval'
                  ? 'bg-[#22C58B] text-[#121316] shadow-[2px_2px_0px_#121316]'
                  : 'bg-[#121316]/30 text-white hover:bg-[#121316]/60'
              }`}
            >
              APPROVAL QUEUE ({pendingSubmissions.length})
            </button>
          </div>
        </div>

        {activeTab === 'approval' ? (
          <div className="p-6 space-y-5">
            {!userEmail ? (
              <div className="border-2 border-[#121316] bg-[#FAF5E8] shadow-[4px_4px_0px_#121316] p-6 text-center space-y-4">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-[#F4C430] border-2 border-[#121316] shadow-[2px_2px_0px_#121316]">
                  <Lock className="w-5 h-5 text-[#121316]" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#2E6BFF]">
                    CURATOR ADMIN LOGIN REQUIRED
                  </p>
                  <h3 className="font-display text-lg font-extrabold uppercase text-[#121316]">
                    SIGN IN TO MANAGE APPROVALS
                  </h3>
                  <p className="text-xs text-[#4B525C] max-w-md mx-auto leading-relaxed">
                    Sign in with Google using your authorized curator email (<strong className="text-[#121316]">sonic13.CH@gmail.com</strong> or <strong className="text-[#121316]">maurice@nagacodex.cloud</strong>) to approve or decline submitted mixes.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void onSignInWithGoogle()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#22C58B] disabled:opacity-60 text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#F4C430] font-display text-xs font-extrabold uppercase tracking-[0.05em] cursor-pointer min-h-[42px]"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  {authBusy ? 'OPENING GOOGLE SIGN-IN...' : 'SIGN IN AS ADMIN (GOOGLE)'}
                </button>
              </div>
            ) : !isAdmin ? (
              <div className="border-2 border-[#121316] bg-[#FAF5E8] shadow-[4px_4px_0px_#FF5A36] p-6 text-center space-y-4">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#FF5A36]">
                  CURATOR ACCESS RESTRICTED
                </p>
                <h3 className="font-display text-lg font-extrabold uppercase text-[#121316]">
                  SIGNED IN AS {userEmail}
                </h3>
                <p className="text-xs text-[#4B525C] max-w-md mx-auto leading-relaxed">
                  Only authorized curator accounts (<strong className="text-[#121316]">sonic13.CH@gmail.com</strong> or <strong className="text-[#121316]">maurice@nagacodex.cloud</strong>) can approve or publish mixes into live rotation.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void onSignInWithGoogle()}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#F4C430] text-[#121316] border-2 border-[#121316] shadow-[2px_2px_0px_#121316] hover:bg-[#22C58B] font-mono text-xs font-bold uppercase tracking-[0.05em] cursor-pointer"
                  >
                    SWITCH GOOGLE ACCOUNT
                  </button>
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-[#121316] border-2 border-[#121316] font-mono text-xs font-bold uppercase tracking-[0.05em] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    SIGN OUT
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold uppercase tracking-[0.06em] text-[#4B525C] pb-3 border-b-2 border-[#121316]/15">
                  <span>ADMIN: {userEmail}</span>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span>PENDING: {pendingSubmissions.length}</span>
                    <span>LIVE COMMUNITY: {approvedMixesCount}</span>
                  </div>
                </div>

                {pendingSubmissions.length === 0 ? (
                  <div className="border-2 border-[#121316] bg-[#FAF5E8] p-6 text-center space-y-3">
                    <p className="font-display text-base font-extrabold uppercase text-[#121316]">
                      Approval queue is empty
                    </p>
                    <p className="text-xs text-[#4B525C] max-w-md mx-auto">
                      Paste any Mixcloud link in Submit a Mix to auto-fill its artwork, title, and tags and stage it here for curator approval.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('submit')}
                      className="px-4 py-2 bg-[#F4C430] text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] font-mono text-xs font-bold uppercase tracking-[0.06em] cursor-pointer"
                    >
                      SUBMIT A MIX
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingSubmissions.map((item) => (
                      <article
                        key={item.ticketId}
                        className="border-2 border-[#121316] bg-white shadow-[4px_4px_0px_#121316] p-4 flex flex-col sm:flex-row gap-4"
                      >
                        <div className="w-20 h-20 shrink-0 border-2 border-[#121316] bg-[#121316] overflow-hidden">
                          <CoverArtwork
                            src={item.coverArt}
                            cloudcastKey={item.cloudcastKey}
                            alt={`${item.mixTitle} artwork`}
                            title={item.mixTitle}
                            djName={item.djName}
                            episode={item.ticketId}
                            fallbackHue="from-[#2E6BFF] via-[#F4C430] to-[#121316]"
                            compact
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.06em]">
                            <span className="text-[#FF5A36] tabular-nums">
                              {item.ticketId} · PENDING APPROVAL
                            </span>
                            <span className="text-[#4B525C] tabular-nums">
                              {item.genre} · {item.duration}
                            </span>
                          </div>

                          <h3 className="font-display text-base font-extrabold uppercase text-[#121316] truncate">
                            {item.mixTitle}
                          </h3>
                          <p className="text-xs text-[#4B525C]">
                            DJ: <strong className="text-[#121316]">{item.djName}</strong> · Tags:{' '}
                            {item.tags.join(', ')}
                          </p>
                          {item.senderEmail && (
                            <p className="text-[11px] font-mono text-[#4B525C]">
                              Contact: {item.senderEmail}
                            </p>
                          )}

                          <div className="pt-2 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void onApproveSubmission(item.ticketId)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#22C58B] text-[#121316] border-2 border-[#121316] shadow-[2px_2px_0px_#121316] hover:bg-[#F4C430] font-mono text-xs font-bold uppercase tracking-[0.05em] cursor-pointer min-h-[38px]"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              APPROVE TO ROTATION
                            </button>

                            <button
                              type="button"
                              onClick={() => void onDeclineSubmission(item.ticketId)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[#FF5A36] border-2 border-[#121316] hover:bg-[#FF5A36] hover:text-[#121316] font-mono text-xs font-bold uppercase tracking-[0.05em] cursor-pointer min-h-[38px]"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              DECLINE
                            </button>

                            <a
                              href={item.mixUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-mono font-bold uppercase text-[#2E6BFF] hover:underline"
                            >
                              VERIFY SOURCE <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {approvedMixes.length > 0 && (
                  <div className="pt-4 border-t-2 border-[#121316]/15 space-y-3">
                    <p className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#4B525C]">
                      LIVE COMMUNITY ROTATION ({approvedMixes.length})
                    </p>
                    <div className="space-y-2">
                      {approvedMixes.map((mix) => (
                        <div
                          key={mix.id}
                          className="flex items-center justify-between gap-3 px-3 py-2 bg-[#FAF5E8] border-2 border-[#121316] text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-bold text-[#2E6BFF] mr-2">
                              {mix.episode}
                            </span>
                            <span className="font-bold text-[#121316]">{mix.title}</span>
                            <span className="text-[#4B525C]"> · {mix.djName}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void onRemoveApprovedMix(mix.id)}
                            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 bg-white text-[#FF5A36] border border-[#121316] hover:bg-[#FF5A36] hover:text-[#121316] font-mono text-[11px] font-bold uppercase cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            REMOVE
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ) : submitted ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-3 bg-[#FAF5E8] border-2 border-[#121316] p-4 shadow-[4px_4px_0px_#22C58B]">
              <CheckCircle2 className="w-6 h-6 text-[#22C58B] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-2">
                <p className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#2E6BFF] tabular-nums">
                  PENDING CURATOR APPROVAL · {submitted.ticketId}
                </p>
                <h3 className="font-display text-xl font-extrabold uppercase text-[#121316]">
                  {submitted.mixTitle}
                </h3>
                <p className="text-sm text-[#4B525C] leading-relaxed">
                  {emailResult?.emailSent ? (
                    <>
                      Staged in the Approval Queue and an automated email alert was sent to{' '}
                      <strong className="text-[#121316]">{SUBMISSION_CONTACT_EMAIL}</strong>.
                    </>
                  ) : emailResult?.reason === 'EMAIL_SANDBOX_RESTRICTION' ? (
                    <>
                      Staged in the live Firestore Approval Queue. Resend test mode only delivers to your Resend signup email unless a custom domain is verified at{' '}
                      <strong className="text-[#121316]">resend.com/domains</strong> — you can still send manually below to{' '}
                      <a
                        href={`mailto:${SUBMISSION_CONTACT_EMAIL}`}
                        className="font-bold text-[#2E6BFF] underline"
                      >
                        {SUBMISSION_CONTACT_EMAIL}
                      </a>
                      .
                    </>
                  ) : (
                    <>
                      Staged in the live Firestore Approval Queue. Automated background email alerts require <code className="font-mono text-xs bg-white px-1 border border-[#121316]/30">RESEND_API_KEY</code> in Secrets — or click below to send via your mail app to{' '}
                      <a
                        href={`mailto:${SUBMISSION_CONTACT_EMAIL}`}
                        className="font-bold text-[#2E6BFF] underline"
                      >
                        {SUBMISSION_CONTACT_EMAIL}
                      </a>
                      .
                    </>
                  )}{' '}
                  Once approved, <span className="text-[#121316] font-bold">{submitted.djName}</span>&rsquo;s {submitted.platform} embed goes live in rotation.
                </p>
                {!emailResult?.emailSent && emailResult?.message && (
                  <p className="text-xs font-mono text-[#121316] bg-[#F4C430]/35 border border-[#121316] px-2.5 py-1.5">
                    {emailResult.message}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t-2 border-[#121316]/15">
              <button
                type="button"
                onClick={() => setActiveTab('approval')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#22C58B] text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#F4C430] font-mono text-xs font-bold uppercase tracking-[0.06em] cursor-pointer min-h-[40px]"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                OPEN APPROVAL QUEUE ({pendingSubmissions.length})
              </button>

              <a
                href={`mailto:${SUBMISSION_CONTACT_EMAIL}?subject=${encodeURIComponent(
                  `[Naga Mix Submission] ${submitted.djName} - ${submitted.mixTitle} (${submitted.ticketId})`
                )}&body=${encodeURIComponent(
                  [
                    `Submission ID: ${submitted.ticketId}`,
                    `DJ / Selector: ${submitted.djName}`,
                    `Set Title: ${submitted.mixTitle}`,
                    `Platform: ${submitted.platform}`,
                    `Mix URL: ${submitted.mixUrl}`,
                    `Duration: ${submitted.duration}`,
                    `Mood / Genre: ${submitted.genre}`,
                    `Tags: ${submitted.tags.join(', ')}`,
                    submitted.bpm ? `BPM: ${submitted.bpm}` : '',
                    submitted.senderEmail ? `DJ Contact Email: ${submitted.senderEmail}` : '',
                    submitted.notes ? `Notes: ${submitted.notes}` : '',
                    '',
                    'Policy Confirmation: Confirmed DJ/uploader copyright responsibility & official embed permission.',
                  ]
                    .filter(Boolean)
                    .join('\n')
                )}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F4C430] text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#FF5A36] font-mono text-xs font-bold uppercase tracking-[0.06em] min-h-[40px]"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                EMAIL TO {SUBMISSION_CONTACT_EMAIL}
              </a>

              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2.5 bg-white text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#FAF5E8] font-mono text-xs font-bold uppercase tracking-[0.06em] cursor-pointer min-h-[40px]"
              >
                SUBMIT ANOTHER
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <p className="text-xs text-[#4B525C] leading-relaxed">
              Paste a public Mixcloud or SoundCloud URL to auto-fill the DJ name, title and artwork. All submissions require curator approval (
              <a
                href={`mailto:${SUBMISSION_CONTACT_EMAIL}?subject=Naga%20Radio%20Hub%20Mix%20Submission`}
                className="font-bold text-[#2E6BFF] underline"
              >
                {SUBMISSION_CONTACT_EMAIL}
              </a>
              ).
            </p>

            {!userEmail && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#FAF5E8] border-2 border-[#121316]">
                <p className="text-xs text-[#121316] font-mono">
                  Sign in with Google to submit directly into the Firestore approval queue.
                </p>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void onSignInWithGoogle()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#22C58B] text-[#121316] border-2 border-[#121316] shadow-[2px_2px_0px_#121316] hover:bg-[#F4C430] font-mono text-xs font-bold uppercase cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  {authBusy ? 'SIGNING IN...' : 'SIGN IN WITH GOOGLE'}
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 border-2 border-[#121316] bg-[#FF5A36] text-xs font-mono font-bold text-[#121316]"
              >
                {error}
              </div>
            )}

            {/* URL Input + Auto-Fill Trigger */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#121316]">
                MIXCLOUD OR SOUNDCLOUD URL * (AUTO-FILLS)
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  required
                  value={mixUrl}
                  onChange={(e) => setMixUrl(e.target.value)}
                  placeholder="https://www.mixcloud.com/dj/show-name/"
                  className="sm:flex-1 min-w-0 px-3 py-2.5 bg-white border-2 border-[#121316] text-sm font-mono text-[#121316] placeholder:text-[#7A838F] focus:bg-[#FAF5E8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void runAutoFill(mixUrl)}
                  disabled={autoFillLoading || !validateSourceUrl(mixUrl)}
                  className="inline-flex items-center justify-center min-h-[44px] gap-1.5 px-3.5 py-2 bg-[#F4C430] disabled:opacity-50 text-[#121316] border-2 border-[#121316] shadow-[2px_2px_0px_#121316] hover:bg-[#22C58B] font-mono text-xs font-bold uppercase tracking-[0.05em] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {autoFillLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      FETCHING
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      AUTO-FILL
                    </>
                  )}
                </button>
              </div>
              {autoFillNotice && (
                <p className="text-[11px] font-mono font-bold text-[#2E6BFF]">{autoFillNotice}</p>
              )}
            </div>

            {/* Live Fetched Preview Strip */}
            {(coverArt || tags.length > 0) && (
              <div className="flex items-center gap-3.5 p-3 bg-[#FAF5E8] border-2 border-[#121316]">
                <div className="w-14 h-14 shrink-0 border-2 border-[#121316] bg-[#121316] overflow-hidden">
                  <CoverArtwork
                    src={coverArt}
                    cloudcastKey={cloudcastKey}
                    alt={mixTitle || 'Mix preview'}
                    title={mixTitle || 'Preview'}
                    djName={djName || 'DJ'}
                    episode="PREVIEW"
                    fallbackHue="from-[#2E6BFF] via-[#F4C430] to-[#121316]"
                    compact
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 text-xs space-y-0.5">
                  <p className="font-mono font-bold uppercase text-[#121316] truncate">
                    {mixTitle || 'Untitled Set'} · {duration}
                  </p>
                  <p className="text-[#4B525C] truncate">DJ: {djName || 'Pending'}</p>
                  {tags.length > 0 && (
                    <p className="font-mono text-[11px] text-[#2E6BFF] truncate">
                      Tags: {tags.join(' / ')}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="block text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#121316]">
                  DJ / SELECTOR NAME *
                </span>
                <input
                  type="text"
                  required
                  value={djName}
                  onChange={(e) => setDjName(e.target.value)}
                  placeholder="Auto-filled from Mixcloud"
                  className="w-full px-3 py-2.5 bg-white border-2 border-[#121316] text-sm text-[#121316] placeholder:text-[#7A838F] focus:bg-[#FAF5E8] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#121316]">
                  SET TITLE *
                </span>
                <input
                  type="text"
                  required
                  value={mixTitle}
                  onChange={(e) => setMixTitle(e.target.value)}
                  placeholder="Auto-filled from Mixcloud"
                  className="w-full px-3 py-2.5 bg-white border-2 border-[#121316] text-sm text-[#121316] placeholder:text-[#7A838F] focus:bg-[#FAF5E8] focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="block text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#121316]">
                  PRIMARY MOOD / GENRE
                </span>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value as Exclude<MoodGenre, 'ALL'>)}
                  className="w-full px-3 py-2.5 bg-white border-2 border-[#121316] text-sm font-mono font-bold text-[#121316] focus:bg-[#FAF5E8] focus:outline-none"
                >
                  {genreOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#121316]">
                  AVG BPM / CONTACT EMAIL
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={bpm}
                    onChange={(e) => setBpm(e.target.value)}
                    placeholder="122 BPM"
                    className="w-full px-3 py-2.5 bg-white border-2 border-[#121316] text-sm font-mono text-[#121316] placeholder:text-[#7A838F] focus:bg-[#FAF5E8] focus:outline-none"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="dj@studio.org"
                    className="w-full px-3 py-2.5 bg-white border-2 border-[#121316] text-sm text-[#121316] placeholder:text-[#7A838F] focus:bg-[#FAF5E8] focus:outline-none"
                  />
                </div>
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="block text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#121316]">
                SESSION NOTES &amp; TRACKLIST HIGHLIGHTS
              </span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Gear used, recording context, or key tracks in the set..."
                className="w-full px-3 py-2.5 bg-white border-2 border-[#121316] text-sm text-[#121316] placeholder:text-[#7A838F] focus:bg-[#FAF5E8] focus:outline-none resize-none"
              />
            </label>

            {/* Policy & DJ Responsibility Agreement */}
            <label className="flex items-start gap-3 p-3 bg-[#FAF5E8] border-2 border-[#121316] cursor-pointer">
              <input
                type="checkbox"
                checked={agreedPolicy}
                onChange={(e) => setAgreedPolicy(e.target.checked)}
                className="mt-1 w-4 h-4 accent-[#2E6BFF] shrink-0 cursor-pointer"
              />
              <span className="text-xs text-[#121316] leading-relaxed">
                I confirm that Naga Radio Hub owns no copyrights, that I am solely responsible as the DJ/uploader for the tracks and content in this mix, and I agree to the{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    onClose();
                    onOpenPolicy();
                  }}
                  className="font-bold text-[#2E6BFF] underline cursor-pointer"
                >
                  Copyright &amp; DJ Policy
                </button>
                .
              </span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-2 border-t-2 border-[#121316]/15">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-mono font-bold uppercase tracking-[0.06em] text-[#4B525C] hover:text-[#121316] cursor-pointer min-h-[40px]"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-[#F4C430] disabled:opacity-60 text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#FF5A36] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-display text-xs font-extrabold uppercase tracking-[0.05em] transition-all cursor-pointer min-h-[40px]"
              >
                {submitting ? 'SUBMITTING...' : 'SUBMIT FOR APPROVAL'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function createMixFromSubmission(
  submission: PendingSubmission,
  nextIssueNumber: number
): MixItem {
  const episodeCode = `NR-${String(nextIssueNumber).padStart(3, '0')}`;
  return {
    id: `nr-${nextIssueNumber}-${submission.ticketId.toLowerCase()}`,
    episode: episodeCode,
    title: submission.mixTitle,
    djName: submission.djName,
    curatorName: 'Approved Community Submission',
    location: 'Community Rotation',
    platform: submission.platform === 'SoundCloud' ? 'soundcloud' : 'mixcloud',
    cloudcastKey: submission.cloudcastKey,
    embedUrl: submission.mixUrl,
    creatorProfileUrl: submission.creatorProfileUrl,
    coverArt: submission.coverArt,
    coverFallbackHue: 'from-[#2E6BFF] via-[#F4C430] to-[#121316]',
    genre: submission.genre,
    tags: submission.tags,
    shelf: 'ROTATION',
    bpm: submission.bpm,
    duration: submission.duration,
    durationSeconds: submission.durationSeconds,
    recordedDate: submission.submittedAt,
    curatorNote: submission.notes,
    tracklist: [
      {
        timestamp: '00:00',
        seconds: 0,
        artist: submission.djName,
        title: submission.mixTitle,
        label: `${submission.platform} Embed`,
      },
    ],
  };
}

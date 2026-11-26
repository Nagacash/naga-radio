import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CURATED_MIXES,
  matchesSceneCrate,
  MixItem,
  MoodGenre,
  SceneCrate,
  ShelfSection,
} from './data/mixes';
import { matchesSearch } from '../shared/search';
import { Navbar } from './components/Navbar';
import { FeaturedHero } from './components/FeaturedHero';
import { MixGrid } from './components/MixGrid';
import { MixDetailModal } from './components/MixDetailModal';
import {
  createMixFromSubmission,
  PendingSubmission,
  type SubmissionNotificationResult,
  SubmitModal,
} from './components/SubmitModal';
import { PersistentPlayer } from './components/PersistentPlayer';
import { Footer } from './components/Footer';
import { PolicyPage } from './components/PolicyPage';
import { LandingPage } from './components/LandingPage';
import {
  auth,
  clampString,
  db,
  handleFirestoreError,
  isBootstrappedAdminEmail,
  OperationType,
  sanitizeTags,
  signInWithGoogle,
  signOutAccount,
  testConnection,
} from './firebase';

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [pendingSubmissions, setPendingSubmissions] = useState<PendingSubmission[]>([]);
  const [approvedMixes, setApprovedMixes] = useState<MixItem[]>([]);
  const [approvedLoaded, setApprovedLoaded] = useState(false);
  const hasListenedRef = useRef(false);

  const allMixes = useMemo(
    () => [...approvedMixes, ...CURATED_MIXES],
    [approvedMixes]
  );

  // Newest approved mix leads the landing page (approvedMixes is sorted newest first).
  const featuredMix = useMemo(
    () => approvedMixes[0] ?? allMixes.find((mix) => mix.isFeatured) ?? allMixes[0],
    [approvedMixes, allMixes]
  );

  const [activeView, setActiveView] = useState<'landing' | 'hub' | 'policy'>('landing');
  const [activeShelf, setActiveShelf] = useState<ShelfSection>('ALL SETS');
  const [selectedGenre, setSelectedGenre] = useState<MoodGenre>('ALL');
  const [selectedScene, setSelectedScene] = useState<SceneCrate>('ALL SCENES');
  const [searchQuery, setSearchQuery] = useState('');

  const [currentMix, setCurrentMix] = useState<MixItem>(featuredMix);
  const [playTriggerNonce, setPlayTriggerNonce] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  if (isPlaying) hasListenedRef.current = true;
  const [radioFlow, setRadioFlow] = useState(true);

  // Approved mixes load after first render: follow the featured mix until the listener presses play.
  useEffect(() => {
    if (playTriggerNonce === 0 && !hasListenedRef.current) setCurrentMix(featuredMix);
  }, [featuredMix, playTriggerNonce]);
  const [queue, setQueue] = useState<MixItem[]>([]);

  const [detailMix, setDetailMix] = useState<MixItem | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitModalTab, setSubmitModalTab] = useState<'submit' | 'approval'>('submit');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [seekRequest, setSeekRequest] = useState<{
    mixId: string;
    seconds: number;
    nonce: number;
  } | null>(null);

  // Startup Firestore connectivity validation
  useEffect(() => {
    void testConnection();
  }, []);

  // Track Firebase Auth state & verify admin role
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user || !user.emailVerified) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      if (isBootstrappedAdminEmail(user.email)) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        setIsAdmin(adminSnap.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Public listener for approved community mixes
  useEffect(() => {
    const approvedPath = 'approvedMixes';
    const unsubscribe = onSnapshot(
      collection(db, approvedPath),
      (snapshot) => {
        const items = snapshot.docs
          .map((snap) => {
            const d = snap.data() as Record<string, unknown>;
            const createdAtMs =
              typeof (d.createdAt as { toMillis?: () => number } | undefined)?.toMillis ===
              'function'
                ? (d.createdAt as { toMillis: () => number }).toMillis()
                : 0;
            const mix: MixItem = {
              id: String(d.id ?? snap.id),
              episode: String(d.episode ?? 'NR-094'),
              title: String(d.title ?? 'Untitled Mix'),
              djName: String(d.djName ?? 'Guest Selector'),
              curatorName: String(d.curatorName ?? 'Approved Community Submission'),
              location: String(d.location ?? 'Community Rotation'),
              platform: d.platform === 'soundcloud' ? 'soundcloud' : 'mixcloud',
              cloudcastKey: String(d.cloudcastKey ?? ''),
              embedUrl: String(d.embedUrl ?? ''),
              creatorProfileUrl: String(d.creatorProfileUrl ?? ''),
              coverArt: String(d.coverArt ?? ''),
              coverFallbackHue: String(
                d.coverFallbackHue ?? 'from-[#2E6BFF] via-[#F4C430] to-[#121316]'
              ),
              genre: (d.genre as MixItem['genre']) ?? 'ELECTRONIC',
              tags: Array.isArray(d.tags) ? d.tags.map(String) : ['Community'],
              shelf: (d.shelf as MixItem['shelf']) ?? 'ROTATION',
              bpm: String(d.bpm ?? '118 BPM'),
              duration: String(d.duration ?? '60:00'),
              durationSeconds: Number(d.durationSeconds ?? 3600),
              recordedDate: String(d.recordedDate ?? ''),
              curatorNote: String(d.curatorNote ?? ''),
              tracklist: [
                {
                  timestamp: '00:00',
                  seconds: 0,
                  artist: String(d.djName ?? 'Guest Selector'),
                  title: String(d.title ?? 'Untitled Mix'),
                  label: d.platform === 'soundcloud' ? 'SoundCloud Embed' : 'Mixcloud Embed',
                },
              ],
            };
            return { mix, createdAtMs };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs)
          .map((entry) => entry.mix);

        setApprovedMixes(items);
        setApprovedLoaded(true);
      },
      (error) => {
        setApprovedLoaded(true);
        handleFirestoreError(error, OperationType.LIST, approvedPath);
      }
    );

    return () => unsubscribe();
  }, []);

  const knownPendingIdsRef = useRef<Set<string> | null>(null);

  // Auth-gated listener for pending DJ submissions
  useEffect(() => {
    if (!authReady || !authUser) {
      knownPendingIdsRef.current = null;
      setPendingSubmissions([]);
      return;
    }

    const submissionsPath = 'submissions';
    const submissionsQuery = isAdmin
      ? query(collection(db, submissionsPath), where('status', '==', 'pending'))
      : query(collection(db, submissionsPath), where('submittedByUid', '==', authUser.uid));

    const unsubscribe = onSnapshot(
      submissionsQuery,
      (snapshot) => {
        const items: PendingSubmission[] = snapshot.docs
          .map((snap) => {
            const d = snap.data() as Record<string, unknown>;
            return {
              ticketId: String(d.ticketId ?? snap.id),
              submittedByUid: String(d.submittedByUid ?? ''),
              submittedByEmail: String(d.submittedByEmail ?? ''),
              djName: String(d.djName ?? ''),
              mixTitle: String(d.mixTitle ?? ''),
              mixUrl: String(d.mixUrl ?? ''),
              cloudcastKey: String(d.cloudcastKey ?? ''),
              creatorProfileUrl: String(d.creatorProfileUrl ?? ''),
              coverArt: String(d.coverArt ?? ''),
              genre: (d.genre as PendingSubmission['genre']) ?? 'ELECTRONIC',
              bpm: String(d.bpm ?? '118 BPM'),
              duration: String(d.duration ?? '60:00'),
              durationSeconds: Number(d.durationSeconds ?? 3600),
              tags: Array.isArray(d.tags) ? d.tags.map(String) : ['Naga Radio'],
              notes: String(d.notes ?? ''),
              senderEmail: String(d.senderEmail ?? ''),
              platform: (d.platform === 'SoundCloud' ? 'SoundCloud' : 'Mixcloud') as
                | 'Mixcloud'
                | 'SoundCloud',
              submittedAt: String(d.submittedAt ?? ''),
              status: (d.status as PendingSubmission['status']) ?? 'pending',
            };
          })
          .filter((item) => item.status === 'pending');

        const currentIds = new Set(items.map((item) => item.ticketId));
        if (isAdmin && knownPendingIdsRef.current !== null) {
          const newlyAdded = items.filter(
            (item) => !knownPendingIdsRef.current?.has(item.ticketId)
          );
          if (newlyAdded.length > 0) {
            const latest = newlyAdded[0];
            const alertMsg = `NEW SUBMISSION · ${latest.djName.toUpperCase()} — ${latest.mixTitle.toUpperCase()}`;
            setToastMessage(alertMsg);
            window.setTimeout(() => {
              setToastMessage((prev) => (prev === alertMsg ? null : prev));
            }, 4000);
            if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
              try {
                new Notification('Naga Radio Hub · New Mix Submission', {
                  body: `${latest.djName} — ${latest.mixTitle} (${latest.ticketId})`,
                });
              } catch {
                // Ignore browser notification restrictions inside iframes
              }
            }
          }
        }
        knownPendingIdsRef.current = currentIds;
        setPendingSubmissions(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, submissionsPath);
      }
    );

    return () => unsubscribe();
  }, [authReady, authUser, isAdmin]);

  const filteredMixes = useMemo(() => {
    return allMixes.filter((mix) => {
      const shelfMatch = activeShelf === 'ALL SETS' || mix.shelf === activeShelf;
      const genreMatch = selectedGenre === 'ALL' || mix.genre === selectedGenre;
      const sceneMatch = matchesSceneCrate(mix, selectedScene);
      if (!shelfMatch || !genreMatch || !sceneMatch) return false;
      const haystack = [
        mix.episode,
        mix.title,
        mix.djName,
        mix.location,
        mix.genre,
        mix.curatorNote,
        ...mix.tags,
        ...mix.tracklist.flatMap((t) => [t.artist, t.title, t.label ?? '']),
      ]
        .join(' ');

      return matchesSearch(haystack, searchQuery);
    });
  }, [allMixes, activeShelf, selectedGenre, selectedScene, searchQuery]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  const handlePlayMix = useCallback(
    (mix: MixItem, seekSeconds?: number) => {
      if (currentMix.id === mix.id) {
        if (typeof seekSeconds === 'number') {
          setSeekRequest({ mixId: mix.id, seconds: seekSeconds, nonce: Date.now() });
          setPlayTriggerNonce((n) => n + 1);
          setIsPlaying(true);
        } else {
          setIsPlaying((prev) => !prev);
          setPlayTriggerNonce((n) => n + 1);
        }
        return;
      }

      setCurrentMix(mix);
      setPlayTriggerNonce((n) => n + 1);
      setIsPlaying(true);
      if (typeof seekSeconds === 'number') {
        setSeekRequest({ mixId: mix.id, seconds: seekSeconds, nonce: Date.now() });
      }
    },
    [currentMix.id]
  );

  const handleQueueNext = useCallback(
    (mix: MixItem) => {
      setQueue((prev) => {
        const withoutDuplicate = prev.filter((item) => item.id !== mix.id);
        return [mix, ...withoutDuplicate];
      });
      showToast(`QUEUED NEXT · ${mix.episode} ${mix.title.toUpperCase()}`);
    },
    [showToast]
  );

  const handleNextSet = useCallback(() => {
    if (queue.length > 0) {
      const [nextQueued, ...rest] = queue;
      setQueue(rest);
      setCurrentMix(nextQueued);
      setPlayTriggerNonce((n) => n + 1);
      setIsPlaying(true);
      return;
    }

    const pool = filteredMixes.length > 0 ? filteredMixes : allMixes;
    const currentIndex = pool.findIndex((m) => m.id === currentMix.id);
    const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % pool.length;
    setCurrentMix(pool[nextIndex]);
    setPlayTriggerNonce((n) => n + 1);
    setIsPlaying(true);
  }, [queue, filteredMixes, allMixes, currentMix.id]);

  const handlePreviousSet = useCallback(() => {
    const pool = filteredMixes.length > 0 ? filteredMixes : allMixes;
    const currentIndex = pool.findIndex((m) => m.id === currentMix.id);
    const prevIndex =
      currentIndex <= 0 ? pool.length - 1 : (currentIndex - 1 + pool.length) % pool.length;
    setCurrentMix(pool[prevIndex]);
    setPlayTriggerNonce((n) => n + 1);
    setIsPlaying(true);
  }, [filteredMixes, allMixes, currentMix.id]);

  const handlePlayFromQueue = useCallback((mix: MixItem) => {
    setQueue((prev) => prev.filter((item) => item.id !== mix.id));
    setCurrentMix(mix);
    setPlayTriggerNonce((n) => n + 1);
    setIsPlaying(true);
  }, []);

  const handleRemoveFromQueue = useCallback((mixId: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== mixId));
  }, []);

  const handleResetFilters = useCallback(() => {
    setActiveShelf('ALL SETS');
    setSelectedGenre('ALL');
    setSelectedScene('ALL SCENES');
    setSearchQuery('');
  }, []);

  // One filter at a time: stacked filters could silently empty the list.
  const clearFilters = useCallback(() => {
    setActiveShelf('ALL SETS');
    setSelectedGenre('ALL');
    setSelectedScene('ALL SCENES');
    setSearchQuery('');
  }, []);

  const handleSelectGenre = useCallback(
    (genre: MoodGenre) => {
      clearFilters();
      setSelectedGenre(genre);
    },
    [clearFilters]
  );

  const handleSelectScene = useCallback(
    (scene: SceneCrate) => {
      clearFilters();
      setSelectedScene(scene);
    },
    [clearFilters]
  );

  const handleSearchChange = useCallback(
    (query: string) => {
      if (query.trim()) clearFilters();
      setSearchQuery(query);
    },
    [clearFilters]
  );

  const handleSelectShelf = useCallback(
    (shelf: ShelfSection) => {
      setActiveView('hub');
      clearFilters();
      setActiveShelf(shelf);
    },
    [clearFilters]
  );

  const handleEnterHub = useCallback(
    (genre: MoodGenre = 'ALL', search = '', scene: SceneCrate = 'ALL SCENES') => {
      setActiveView('hub');
      setActiveShelf('ALL SETS');
      setSelectedGenre(genre);
      setSelectedScene(scene);
      setSearchQuery(search);
      window.setTimeout(() => {
        if (search.trim() || scene !== 'ALL SCENES' || genre !== 'ALL') {
          const gridEl = document.getElementById('mixes-grid');
          if (gridEl) {
            gridEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
          }
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 30);
    },
    []
  );

  const handleSurpriseSpin = useCallback(() => {
    const basePool = filteredMixes.length > 0 ? filteredMixes : allMixes;
    const candidates =
      basePool.length > 1 ? basePool.filter((m) => m.id !== currentMix.id) : basePool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? allMixes[0];
    if (!picked) return;
    setCurrentMix(picked);
    setPlayTriggerNonce((n) => n + 1);
    setIsPlaying(true);
    showToast(`SURPRISE SPIN · ${picked.episode} ${picked.title.toUpperCase()}`);
  }, [filteredMixes, allMixes, currentMix.id, showToast]);

  const handleSignInWithGoogle = useCallback(async () => {
    try {
      setAuthBusy(true);
      const user = await signInWithGoogle();
      if (isBootstrappedAdminEmail(user.email)) {
        showToast(`CURATOR ADMIN SIGNED IN · ${user.email?.toUpperCase()}`);
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
          void Notification.requestPermission().catch(() => undefined);
        }
      } else {
        showToast(`SIGNED IN · ${user.email?.toUpperCase() ?? 'GOOGLE ACCOUNT'}`);
      }
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        showToast('GOOGLE SIGN-IN COULD NOT COMPLETE · PLEASE TRY AGAIN');
      }
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    await signOutAccount();
    setPendingSubmissions([]);
    showToast('SIGNED OUT OF NAGA RADIO HUB');
  }, [showToast]);

  const handleOpenSubmit = useCallback((tab: 'submit' | 'approval' = 'submit') => {
    setSubmitModalTab(tab);
    setSubmitOpen(true);
  }, []);

  const handleSubmitForApproval = useCallback(
    async (submission: PendingSubmission): Promise<SubmissionNotificationResult> => {
      if (!authUser) {
        throw new Error('Please sign in with Google before submitting.');
      }

      const docPath = `submissions/${submission.ticketId}`;
      try {
        await setDoc(doc(db, 'submissions', submission.ticketId), {
          ticketId: clampString(submission.ticketId, 64),
          submittedByUid: authUser.uid,
          submittedByEmail: clampString(authUser.email, 254),
          djName: clampString(submission.djName, 120),
          mixTitle: clampString(submission.mixTitle, 200),
          mixUrl: clampString(submission.mixUrl, 500),
          cloudcastKey: clampString(submission.cloudcastKey, 300),
          creatorProfileUrl: clampString(submission.creatorProfileUrl, 500),
          coverArt: clampString(submission.coverArt, 600),
          genre: submission.genre,
          bpm: clampString(submission.bpm || '118 BPM', 40),
          duration: clampString(submission.duration || '60:00', 20),
          durationSeconds: Number(submission.durationSeconds) || 3600,
          tags: sanitizeTags(submission.tags, [submission.genre, submission.platform]),
          notes: clampString(submission.notes, 500),
          senderEmail: clampString(submission.senderEmail || authUser.email, 254),
          platform: submission.platform,
          submittedAt: clampString(submission.submittedAt, 20),
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, docPath);
      }

      let emailOutcome: SubmissionNotificationResult = {
        emailSent: false,
        reason: 'EMAIL_NOT_CONFIGURED',
      };
      try {
        const idToken = await authUser.getIdToken();
        const res = await fetch('/api/notify-submission', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            ticketId: submission.ticketId,
            djName: submission.djName,
            mixTitle: submission.mixTitle,
            mixUrl: submission.mixUrl,
            platform: submission.platform,
            genre: submission.genre,
            duration: submission.duration,
            notes: submission.notes,
            senderEmail: submission.senderEmail || authUser.email || '',
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            sent?: boolean;
            reason?: string;
            message?: string;
          };
          emailOutcome = {
            emailSent: Boolean(data.sent),
            reason: data.reason,
            message: data.message,
          };
        }
      } catch {
        emailOutcome = { emailSent: false, reason: 'EMAIL_NETWORK_ERROR' };
      }

      showToast(
        emailOutcome.emailSent
          ? `SUBMITTED & EMAILED · ${submission.ticketId}`
          : `SUBMITTED · ${submission.ticketId} IN APPROVAL QUEUE`
      );
      return emailOutcome;
    },
    [authUser, showToast]
  );

  const handleApproveSubmission = useCallback(
    async (ticketId: string) => {
      if (!authUser || !isAdmin) {
        showToast('ADMIN LOGIN REQUIRED TO APPROVE MIXES');
        return;
      }

      const target = pendingSubmissions.find((item) => item.ticketId === ticketId);
      if (!target) return;

      const newMix = createMixFromSubmission(target, 94 + approvedMixes.length);
      const approvedDocPath = `approvedMixes/${newMix.id}`;
      const submissionDocPath = `submissions/${ticketId}`;

      try {
        await setDoc(doc(db, 'approvedMixes', newMix.id), {
          id: clampString(newMix.id, 128),
          episode: clampString(newMix.episode, 20),
          title: clampString(newMix.title, 200),
          djName: clampString(newMix.djName, 120),
          curatorName: clampString(newMix.curatorName, 120),
          location: clampString(newMix.location, 120),
          platform: newMix.platform,
          cloudcastKey: clampString(newMix.cloudcastKey, 300),
          embedUrl: clampString(newMix.embedUrl, 500),
          creatorProfileUrl: clampString(newMix.creatorProfileUrl, 500),
          coverArt: clampString(newMix.coverArt, 600),
          coverFallbackHue: clampString(newMix.coverFallbackHue, 120),
          genre: newMix.genre,
          tags: sanitizeTags(newMix.tags, [newMix.genre]),
          shelf: newMix.shelf,
          bpm: clampString(newMix.bpm, 40),
          duration: clampString(newMix.duration, 20),
          durationSeconds: Number(newMix.durationSeconds) || 3600,
          recordedDate: clampString(newMix.recordedDate, 20),
          curatorNote: clampString(newMix.curatorNote, 500),
          approvedByUid: authUser.uid,
          approvedByEmail: clampString(authUser.email, 254),
          sourceTicketId: clampString(ticketId, 64),
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, approvedDocPath);
      }

      try {
        await updateDoc(doc(db, 'submissions', ticketId), {
          status: 'approved',
          reviewedByEmail: clampString(authUser.email, 254),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, submissionDocPath);
      }

      showToast(`APPROVED TO ROTATION · ${newMix.episode} ${newMix.title.toUpperCase()}`);
    },
    [authUser, isAdmin, pendingSubmissions, approvedMixes.length, showToast]
  );

  const handleDeclineSubmission = useCallback(
    async (ticketId: string) => {
      if (!authUser || !isAdmin) {
        showToast('ADMIN LOGIN REQUIRED TO DECLINE MIXES');
        return;
      }

      const submissionDocPath = `submissions/${ticketId}`;
      try {
        await updateDoc(doc(db, 'submissions', ticketId), {
          status: 'declined',
          reviewedByEmail: clampString(authUser.email, 254),
          updatedAt: serverTimestamp(),
        });
        showToast(`DECLINED · ${ticketId} REMOVED FROM QUEUE`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, submissionDocPath);
      }
    },
    [authUser, isAdmin, showToast]
  );

  const handleRemoveApprovedMix = useCallback(
    async (mixId: string) => {
      if (!authUser || !isAdmin) {
        showToast('ADMIN LOGIN REQUIRED');
        return;
      }

      const approvedDocPath = `approvedMixes/${mixId}`;
      try {
        await deleteDoc(doc(db, 'approvedMixes', mixId));
        showToast('COMMUNITY MIX REMOVED FROM ROTATION');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, approvedDocPath);
      }
    },
    [authUser, isAdmin, showToast]
  );

  return (
    <div id="top" className="min-h-screen flex flex-col text-[#121316]">
      <Navbar
        activeView={activeView}
        activeShelf={activeShelf}
        onSelectLanding={() => setActiveView('landing')}
        onSelectShelf={handleSelectShelf}
        onSelectPolicy={() => setActiveView('policy')}
        onOpenSubmit={() => handleOpenSubmit('submit')}
        onOpenApprovalQueue={() => handleOpenSubmit('approval')}
        onAdminLogin={() => {
          void handleSignInWithGoogle().then(() => {
            handleOpenSubmit('approval');
          });
        }}
        onSignOut={() => void handleSignOut()}
        userEmail={authUser?.email ?? null}
        isAdmin={isAdmin}
        pendingCount={pendingSubmissions.length}
        isPlaying={isPlaying}
        activeMixEpisode={currentMix.episode}
      />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8">
        {activeView === 'landing' ? (
          <LandingPage
            allMixes={allMixes}
            featuredMix={featuredMix}
            activeMixId={currentMix.id}
            isPlaying={isPlaying}
            onEnterHub={handleEnterHub}
            onSurpriseSpin={handleSurpriseSpin}
            onPlayMix={(mix) => handlePlayMix(mix)}
            onOpenDetail={setDetailMix}
            onOpenSubmit={() => setSubmitOpen(true)}
            onOpenPolicy={() => {
              setActiveView('policy');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : activeView === 'policy' ? (
          <PolicyPage
            onBack={() => setActiveView('hub')}
            onOpenSubmit={() => setSubmitOpen(true)}
          />
        ) : (
          <>
            <FeaturedHero
              mix={featuredMix}
              isActive={currentMix.id === featuredMix.id}
              isPlaying={isPlaying}
              onPlayMix={(mix) => handlePlayMix(mix)}
              onOpenDetail={setDetailMix}
              onQueueNext={handleQueueNext}
            />

            <MixGrid
              mixes={filteredMixes}
              selectedGenre={selectedGenre}
              onSelectGenre={handleSelectGenre}
              selectedScene={selectedScene}
              onSelectScene={handleSelectScene}
              activeShelf={activeShelf}
              searchQuery={searchQuery}
              onSearchChange={handleSearchChange}
              onSurpriseSpin={handleSurpriseSpin}
              onResetFilters={handleResetFilters}
              activeMixId={currentMix.id}
              isPlaying={isPlaying}
              onPlayMix={(mix) => handlePlayMix(mix)}
              onOpenDetail={setDetailMix}
            />
          </>
        )}
      </main>

      <Footer
        onSelectShelf={(shelf) => {
          handleSelectShelf(shelf);
          window.setTimeout(() => {
            const gridEl = document.getElementById('mixes-grid');
            if (gridEl) gridEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 30);
        }}
        onOpenPolicy={() => {
          setActiveView('policy');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSubmit={() => setSubmitOpen(true)}
      />

      {/* Transient Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-40 lg:bottom-28 right-4 sm:right-6 z-50 px-4 py-2.5 bg-[#F4C430] border-2 border-[#121316] shadow-[4px_4px_0px_#121316] text-[#121316] font-mono text-xs font-bold uppercase tracking-[0.06em]"
        >
          {toastMessage}
        </div>
      )}

      {/* Episode Detail Drawer / Modal */}
      <MixDetailModal
        mix={detailMix}
        isActive={detailMix?.id === currentMix.id}
        isPlaying={isPlaying}
        onClose={() => setDetailMix(null)}
        onPlayMix={handlePlayMix}
        onQueueNext={handleQueueNext}
      />

      {/* DJ Mix Submission & Curator Approval Modal */}
      <SubmitModal
        isOpen={submitOpen}
        initialTab={submitModalTab}
        onClose={() => setSubmitOpen(false)}
        onOpenPolicy={() => {
          setActiveView('policy');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        pendingSubmissions={pendingSubmissions}
        approvedMixes={approvedMixes}
        approvedMixesCount={approvedMixes.length}
        userEmail={authUser?.email ?? null}
        isAdmin={isAdmin}
        authBusy={authBusy}
        onSignInWithGoogle={handleSignInWithGoogle}
        onSignOut={handleSignOut}
        onSubmitForApproval={handleSubmitForApproval}
        onApproveSubmission={handleApproveSubmission}
        onDeclineSubmission={handleDeclineSubmission}
        onRemoveApprovedMix={handleRemoveApprovedMix}
      />

      {/* Persistent Bottom Multi-Source Player */}
      <PersistentPlayer
        currentMix={currentMix}
        playTriggerNonce={playTriggerNonce}
        isPlaying={isPlaying}
        onSetPlaying={setIsPlaying}
        onNext={handleNextSet}
        onPrevious={handlePreviousSet}
        radioFlow={radioFlow}
        onToggleRadioFlow={() => setRadioFlow((prev) => !prev)}
        queue={queue}
        onPlayFromQueue={handlePlayFromQueue}
        onRemoveFromQueue={handleRemoveFromQueue}
        onClearQueue={() => setQueue([])}
        onOpenDetail={setDetailMix}
        seekRequest={seekRequest}
        autoStart={approvedLoaded}
      />
    </div>
  );
}

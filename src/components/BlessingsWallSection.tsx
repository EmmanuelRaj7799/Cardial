import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Check, Loader2, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { INVITATION_CONFIG } from '../config/invitationConfig';
import {
  auth,
  db,
  generateDocId,
  handleFirestoreError,
  isVerifiedAdminUser,
  OperationType,
  signInHostAdmin,
  signOutHostAdmin,
} from '../lib/firebase';
import { FloatingPetalsOverlay, OrnamentalDivider } from './SacredOrnaments';

interface BlessingItem {
  id: string;
  guestName: string;
  message: string;
  approved: boolean;
  createdAt?: { seconds?: number } | null;
}

interface RsvpRecord {
  id: string;
  guestFullName: string;
  attendeesCount: number;
  attendanceStatus: 'attending' | 'unable';
  message: string;
}

export function BlessingsWallSection() {
  const [guestName, setGuestName] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showPetals, setShowPetals] = useState(false);
  const [formError, setFormError] = useState('');

  const [approvedBlessings, setApprovedBlessings] = useState<BlessingItem[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Optional Host Moderation Mode (strictly gated by verified Google Sign-In)
  const [user, setUser] = useState<User | null>(null);
  const [modOpen, setModOpen] = useState(false);
  const [allBlessings, setAllBlessings] = useState<BlessingItem[]>([]);
  const [rsvps, setRsvps] = useState<RsvpRecord[]>([]);
  const [modLoading, setModLoading] = useState(false);
  const [modError, setModError] = useState('');

  const isAdmin = isVerifiedAdminUser(user);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
  }, []);

  const loadApprovedBlessings = async () => {
    setLoadingPublic(true);
    setLoadError('');
    try {
      const q = query(
        collection(db, 'blessings'),
        where('approved', '==', true),
        orderBy('createdAt', 'desc'),
        limit(30)
      );
      const snap = await getDocs(q);
      const items: BlessingItem[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BlessingItem, 'id'>),
      }));
      setApprovedBlessings(items);
    } catch (err) {
      // Surface graceful fallback if index is building or permission issue
      try {
        handleFirestoreError(err, OperationType.LIST, 'blessings');
      } catch {
        // Fallback unordered query filtered by approved == true
        try {
          const fallbackQ = query(
            collection(db, 'blessings'),
            where('approved', '==', true),
            limit(30)
          );
          const snap = await getDocs(fallbackQ);
          const items: BlessingItem[] = snap.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<BlessingItem, 'id'>),
            }))
            .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
          setApprovedBlessings(items);
        } catch {
          setLoadError('Blessings wall is temporarily unavailable.');
        }
      }
    } finally {
      setLoadingPublic(false);
    }
  };

  useEffect(() => {
    void loadApprovedBlessings();
  }, []);

  const loadAdminRecords = async () => {
    if (!isAdmin) return;
    setModLoading(true);
    setModError('');
    try {
      const [bSnap, rSnap] = await Promise.all([
        getDocs(query(collection(db, 'blessings'), limit(50))),
        getDocs(query(collection(db, 'rsvps'), limit(100))),
      ]);
      const bItems: BlessingItem[] = bSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<BlessingItem, 'id'>) }))
        .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      const rItems: RsvpRecord[] = rSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<RsvpRecord, 'id'>),
      }));
      setAllBlessings(bItems);
      setRsvps(rItems);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'blessings');
      } catch {
        setModError('Unable to load moderation records. Verify your host Google account.');
      }
    } finally {
      setModLoading(false);
    }
  };

  useEffect(() => {
    if (modOpen && isAdmin) {
      void loadAdminRecords();
    }
  }, [modOpen, isAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanName = guestName.trim();
    const cleanMessage = message.trim();

    if (
      cleanName.length < INVITATION_CONFIG.validation.guestNameMin ||
      cleanName.length > INVITATION_CONFIG.validation.guestNameMax
    ) {
      setFormError('Please enter your name (1–80 characters).');
      return;
    }
    if (
      cleanMessage.length < INVITATION_CONFIG.validation.blessingMessageMin ||
      cleanMessage.length > INVITATION_CONFIG.validation.blessingMessageMax
    ) {
      setFormError('Please share a blessing or prayer message (2–600 characters).');
      return;
    }

    setSubmitting(true);
    const id = generateDocId('blessing');
    try {
      await setDoc(doc(db, 'blessings', id), {
        guestName: cleanName,
        message: cleanMessage,
        approved: false,
        createdAt: serverTimestamp(),
      });
      setGuestName('');
      setMessage('');
      setSubmitted(true);
      setShowPetals(true);
      window.setTimeout(() => setShowPetals(false), 5000);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `blessings/${id}`);
      } catch {
        setFormError('Could not send your blessing right now. Please try again shortly.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleApprove = async (item: BlessingItem) => {
    try {
      await updateDoc(doc(db, 'blessings', item.id), {
        approved: !item.approved,
      });
      await Promise.all([loadAdminRecords(), loadApprovedBlessings()]);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `blessings/${item.id}`);
      } catch {
        setModError('Failed to update approval status.');
      }
    }
  };

  const handleDeleteBlessing = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'blessings', id));
      await Promise.all([loadAdminRecords(), loadApprovedBlessings()]);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `blessings/${id}`);
      } catch {
        setModError('Failed to delete blessing.');
      }
    }
  };

  const handleDeleteRsvp = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'rsvps', id));
      await loadAdminRecords();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `rsvps/${id}`);
      } catch {
        setModError('Failed to delete RSVP entry.');
      }
    }
  };

  const attendingTotal = rsvps
    .filter((r) => r.attendanceStatus === 'attending')
    .reduce((acc, r) => acc + (r.attendeesCount || 0), 0);

  return (
    <section id="blessings" className="relative z-10 py-24 sm:py-32 px-5">
      {showPetals && <FloatingPetalsOverlay count={20} burst />}

      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <p className="text-xs font-medium tracking-[0.26em] text-[#8A6826] uppercase">
            Guestbook &amp; Prayers
          </p>
          <h2 className="font-heading mt-3 text-3xl sm:text-5xl font-semibold text-[#14243D]">
            Share Your Blessings &amp; Prayers
          </h2>
          <OrnamentalDivider className="my-6" />
          <p className="font-body-serif mx-auto max-w-xl text-base leading-relaxed text-[#14243D]/80">
            Leave a heartfelt blessing or prayer for {INVITATION_CONFIG.hosts.combined} as we
            celebrate God&apos;s goodness and grace together.
          </p>
        </div>

        {/* Submission Form */}
        <div className="mx-auto mt-10 max-w-2xl rounded-2xl paper-surface gold-border-frame p-6 sm:p-10">
          {submitted ? (
            <div className="py-6 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full gold-button">
                <Check className="h-7 w-7 text-[#14243D]" />
              </div>
              <p className="font-heading text-2xl font-semibold text-[#14243D]">
                Thank you for your beautiful blessings and prayers. May God bless you abundantly!
              </p>
              <p className="mt-3 text-xs text-[#6E5C35]">
                Your message has been received and will appear on the prayer wall once reviewed by
                the hosts.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="gold-outline-button mt-6 rounded-full px-6 py-2.5 text-xs font-medium tracking-wider uppercase cursor-pointer"
              >
                Leave Another Blessing
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="blessing-name"
                  className="mb-1.5 block text-xs font-medium tracking-wider text-[#14243D] uppercase"
                >
                  Guest Name
                </label>
                <input
                  id="blessing-name"
                  type="text"
                  required
                  maxLength={INVITATION_CONFIG.validation.guestNameMax}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Enter your name or family name"
                  className="w-full rounded-xl border border-[#B89B5E]/45 bg-white/95 px-4 py-3 text-sm text-[#14243D] outline-none transition focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="blessing-message"
                  className="mb-1.5 block text-xs font-medium tracking-wider text-[#14243D] uppercase"
                >
                  Blessing or Prayer Message
                </label>
                <textarea
                  id="blessing-message"
                  required
                  rows={4}
                  maxLength={INVITATION_CONFIG.validation.blessingMessageMax}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your heartfelt prayer or blessing…"
                  className="w-full resize-none rounded-xl border border-[#B89B5E]/45 bg-white/95 px-4 py-3 text-sm text-[#14243D] outline-none transition focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/25"
                />
                <p className="mt-1 text-right text-[11px] text-[#6E5C35]">
                  {message.length}/{INVITATION_CONFIG.validation.blessingMessageMax}
                </p>
              </div>

              {formError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
                  {formError}
                </p>
              )}

              <div className="text-center pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="gold-button inline-flex items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold tracking-[0.1em] uppercase disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Sending…' : 'Send Blessings'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Approved Public Blessings Display */}
        <div className="mt-14">
          {loadingPublic ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#6E5C35]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading approved blessings…
            </div>
          ) : loadError ? (
            <p className="text-center text-sm text-[#6E5C35]">{loadError}</p>
          ) : approvedBlessings.length === 0 ? (
            <p className="text-center font-body-serif italic text-base text-[#14243D]/70">
              Approved blessings and prayers shared by loved ones will appear here with grace.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {approvedBlessings.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl paper-surface gold-border-frame p-6"
                >
                  <p className="font-body-serif italic text-base leading-relaxed text-[#14243D]/90">
                    &ldquo;{item.message}&rdquo;
                  </p>
                  <p className="mt-4 font-script text-2xl gold-text-embossed">
                    — {item.guestName}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Discreet Host Moderation Access */}
        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={() => setModOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs text-[#6E5C35] underline underline-offset-4 transition hover:text-[#14243D] cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {modOpen ? 'Hide Host Moderation' : 'Host Moderation'}
          </button>
        </div>

        {modOpen && (
          <div className="mt-6 rounded-2xl border border-[#D4AF37]/45 bg-[#FFFDF5]/98 p-6 sm:p-8 shadow-lg">
            {!user ? (
              <div className="text-center">
                <p className="font-heading text-xl font-semibold text-[#14243D]">
                  Host Sign-In Required
                </p>
                <p className="mt-1 text-xs text-[#6E5C35]">
                  Sign in with the verified host Google account to approve blessings and view private
                  RSVPs.
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await signInHostAdmin();
                    } catch {
                      setModError('Google Sign-In was cancelled or failed.');
                    }
                  }}
                  className="gold-button mt-4 rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  Sign In with Google
                </button>
              </div>
            ) : !isAdmin ? (
              <div className="text-center">
                <p className="text-sm text-[#14243D]">
                  Signed in as <strong>{user.email}</strong>. This account does not have host
                  moderation privileges.
                </p>
                <button
                  type="button"
                  onClick={() => void signOutHostAdmin()}
                  className="gold-outline-button mt-3 inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-medium cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/30 pb-4">
                  <div>
                    <h3 className="font-heading text-2xl font-semibold text-[#14243D]">
                      Host Moderation Console
                    </h3>
                    <p className="text-xs text-[#6E5C35]">
                      {allBlessings.length} blessings · {rsvps.length} RSVPs · {attendingTotal}{' '}
                      confirmed attendees
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void signOutHostAdmin()}
                    className="gold-outline-button inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>

                {modError && (
                  <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">
                    {modError}
                  </p>
                )}

                {modLoading ? (
                  <div className="py-8 text-center text-xs text-[#6E5C35]">
                    Loading records…
                  </div>
                ) : (
                  <div className="mt-6 grid gap-8 lg:grid-cols-2">
                    <div>
                      <h4 className="mb-3 text-xs font-semibold tracking-wider text-[#8A6826] uppercase">
                        Blessings Moderation
                      </h4>
                      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                        {allBlessings.length === 0 ? (
                          <p className="text-xs text-[#6E5C35]">No blessings submitted yet.</p>
                        ) : (
                          allBlessings.map((b) => (
                            <div
                              key={b.id}
                              className="rounded-xl border border-[#D4AF37]/30 bg-white p-3.5"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="text-sm font-semibold text-[#14243D]">
                                    {b.guestName}
                                  </p>
                                  <p className="mt-1 text-xs text-[#14243D]/80">{b.message}</p>
                                </div>
                                <span className="text-[11px] font-medium text-[#6E5C35] whitespace-nowrap">
                                  {b.approved ? 'Approved' : 'Pending'}
                                </span>
                              </div>
                              <div className="mt-3 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleToggleApprove(b)}
                                  className="gold-outline-button rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer"
                                >
                                  {b.approved ? 'Hide' : 'Approve'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteBlessing(b.id)}
                                  className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-[11px] text-red-700 hover:bg-red-50 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Delete
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div>
                      <h4 className="mb-3 text-xs font-semibold tracking-wider text-[#8A6826] uppercase">
                        Private RSVP Responses
                      </h4>
                      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                        {rsvps.length === 0 ? (
                          <p className="text-xs text-[#6E5C35]">No RSVP responses yet.</p>
                        ) : (
                          rsvps.map((r) => (
                            <div
                              key={r.id}
                              className="rounded-xl border border-[#D4AF37]/30 bg-white p-3.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-semibold text-[#14243D]">
                                    {r.guestFullName}
                                  </p>
                                  <p className="text-xs text-[#6E5C35]">
                                    {r.attendanceStatus === 'attending'
                                      ? `Joyfully Attending · ${r.attendeesCount} ${
                                          r.attendeesCount === 1 ? 'guest' : 'guests'
                                        }`
                                      : 'Unable to Attend'}
                                  </p>
                                  {r.message && (
                                    <p className="mt-1 text-xs italic text-[#14243D]/75">
                                      &ldquo;{r.message}&rdquo;
                                    </p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteRsvp(r.id)}
                                  className="text-red-700 hover:text-red-900 p-1 cursor-pointer"
                                  aria-label={`Delete RSVP for ${r.guestFullName}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

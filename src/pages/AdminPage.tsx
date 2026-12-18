import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
  Inbox,
  Loader2,
  LogOut,
  MessageCircle,
  Phone,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { ProjectPlaceholder } from '../components/ProjectCard';
import { ADMIN_EMAILS, COMPANY } from '../data/company';
import { PROJECTS } from '../data/projects';
import {
  ENQUIRY_LIMITS,
  ENQUIRY_STATUSES,
  isSafeProjectImageUrl,
  type EnquiryStatus,
} from '../lib/enquirySchema';
import {
  fetchEnquiries,
  updateEnquiryStatus,
  type EnquiryRecord,
} from '../lib/enquiries';
import {
  clearProjectOverride,
  fetchProjectOverrides,
  saveProjectOverride,
  type ProjectPhotoOverride,
} from '../lib/projectOverrides';
import { auth, googleProvider } from '../lib/firebase';

const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  quoted: 'Quoted',
  closed: 'Closed',
};

type AdminTab = 'enquiries' | 'photos';

function formatDate(record: EnquiryRecord): string {
  if (!record.createdAt) return 'Just now';
  try {
    return record.createdAt.toDate().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return 'Recorded';
  }
}

function getReplyWhatsApp(record: EnquiryRecord): string {
  const digits = record.phone.replace(/\D/g, '');
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  const msg = `Hello ${record.fullName}, thank you for contacting SVIR Fabrication regarding ${record.serviceRequired}. How can we assist you?`;
  return `https://wa.me/${formatted}?text=${encodeURIComponent(msg)}`;
}

export function AdminPage() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('enquiries');

  // Enquiries state
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [loadingEnquiries, setLoadingEnquiries] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<EnquiryStatus>('new');
  const [draftNotes, setDraftNotes] = useState('');
  const [savingEnquiry, setSavingEnquiry] = useState(false);
  const [enquiryFeedback, setEnquiryFeedback] = useState<string | null>(null);

  // Project photo overrides state
  const [overrides, setOverrides] = useState<Record<string, ProjectPhotoOverride>>({});
  const [urlDrafts, setUrlDrafts] = useState<Record<string, string>>({});
  const [placeholderDrafts, setPlaceholderDrafts] = useState<Record<string, boolean>>({});
  const [photoBusyId, setPhotoBusyId] = useState<string | null>(null);
  const [photoMessages, setPhotoMessages] = useState<Record<string, string>>({});

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const isListedAdmin = useMemo(() => {
    if (!user?.email || !user.emailVerified) return false;
    return (ADMIN_EMAILS as readonly string[]).includes(user.email.toLowerCase());
  }, [user]);

  const loadAll = useCallback(async () => {
    if (!authReady || !user) return;
    setLoadingEnquiries(true);
    setLoadError(null);
    try {
      const [records, overrideMap] = await Promise.all([
        fetchEnquiries(50),
        fetchProjectOverrides(),
      ]);
      setEnquiries(records);
      setOverrides(overrideMap);

      const nextUrls: Record<string, string> = {};
      const nextPh: Record<string, boolean> = {};
      for (const project of PROJECTS) {
        nextUrls[project.id] = overrideMap[project.id]?.imageUrl ?? '';
        nextPh[project.id] = Boolean(overrideMap[project.id]?.usePlaceholder);
      }
      setUrlDrafts(nextUrls);
      setPlaceholderDrafts(nextPh);
    } catch {
      setLoadError('Unable to load admin data. Make sure you signed in with an authorised Google account.');
    } finally {
      setLoadingEnquiries(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    if (authReady && user && isListedAdmin) {
      void loadAll();
    } else if (authReady && !user) {
      setEnquiries([]);
      setSelectedId(null);
    }
  }, [authReady, user, isListedAdmin, loadAll]);

  const selectedRecord = useMemo(
    () => enquiries.find((item) => item.referenceId === selectedId) ?? null,
    [enquiries, selectedId],
  );

  const openRecord = (record: EnquiryRecord) => {
    setSelectedId(record.referenceId);
    setDraftStatus(record.status);
    setDraftNotes(record.adminNotes);
    setEnquiryFeedback(null);
  };

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError('Could not complete Google sign-in. Please allow pop-ups and try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setEnquiries([]);
    setSelectedId(null);
  };

  const handleSaveEnquiry = async () => {
    if (!selectedRecord || savingEnquiry) return;
    setSavingEnquiry(true);
    setEnquiryFeedback(null);
    try {
      await updateEnquiryStatus(selectedRecord.referenceId, draftStatus, draftNotes);
      setEnquiries((prev) =>
        prev.map((item) =>
          item.referenceId === selectedRecord.referenceId
            ? { ...item, status: draftStatus, adminNotes: draftNotes.trim() }
            : item,
        ),
      );
      setEnquiryFeedback('Saved.');
    } catch {
      setEnquiryFeedback('Failed to save update.');
    } finally {
      setSavingEnquiry(false);
    }
  };

  const handleSavePhoto = async (projectId: string) => {
    const rawUrl = (urlDrafts[projectId] ?? '').trim();
    const usePh = Boolean(placeholderDrafts[projectId]);

    if (!usePh && rawUrl && !isSafeProjectImageUrl(rawUrl)) {
      setPhotoMessages((prev) => ({
        ...prev,
        [projectId]: 'Enter a valid https:// image URL or /projects/filename.jpg path.',
      }));
      return;
    }

    setPhotoBusyId(projectId);
    setPhotoMessages((prev) => ({ ...prev, [projectId]: '' }));
    try {
      if (!usePh && !rawUrl) {
        await clearProjectOverride(projectId);
        setOverrides((prev) => {
          const next = { ...prev };
          delete next[projectId];
          return next;
        });
      } else {
        await saveProjectOverride(projectId, usePh ? '' : rawUrl, usePh);
        setOverrides((prev) => ({
          ...prev,
          [projectId]: { projectId, imageUrl: usePh ? '' : rawUrl, usePlaceholder: usePh },
        }));
      }
      setPhotoMessages((prev) => ({ ...prev, [projectId]: 'Updated.' }));
    } catch {
      setPhotoMessages((prev) => ({ ...prev, [projectId]: 'Could not save change.' }));
    } finally {
      setPhotoBusyId(null);
    }
  };

  const handleResetPhoto = async (projectId: string) => {
    setPhotoBusyId(projectId);
    setPhotoMessages((prev) => ({ ...prev, [projectId]: '' }));
    try {
      await clearProjectOverride(projectId);
      setOverrides((prev) => {
        const next = { ...prev };
        delete next[projectId];
        return next;
      });
      setUrlDrafts((prev) => ({ ...prev, [projectId]: '' }));
      setPlaceholderDrafts((prev) => ({ ...prev, [projectId]: false }));
      setPhotoMessages((prev) => ({ ...prev, [projectId]: 'Reset to default photo.' }));
    } catch {
      setPhotoMessages((prev) => ({ ...prev, [projectId]: 'Could not reset photo.' }));
    } finally {
      setPhotoBusyId(null);
    }
  };

  return (
    <section className="bg-[#F3F4F6] min-h-[75vh]">
      <div className="bg-[#111315] text-white border-b border-[#2C3138]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#FB923C] mb-1">{COMPANY.name}</p>
            <h1 className="text-2xl sm:text-3xl font-bold">Admin Dashboard</h1>
          </div>
          {user && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-mono text-[#D1D5DB]">{user.email}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-white/25 text-white rounded-sm hover:border-white cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {!authReady ? (
          <div className="flex items-center gap-2.5 text-sm text-[#4B5563]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading...</span>
          </div>
        ) : !user ? (
          <div className="max-w-md mx-auto bg-white border border-[#E5E7EB] p-8 text-center space-y-5">
            <ShieldCheck className="w-8 h-8 text-[#C2410C] mx-auto" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-[#111315] mb-2">Admin Sign In</h2>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                Sign in with an authorised Google account to view customer enquiries and
                update project photos.
              </p>
            </div>
            {authError && (
              <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#B91C1C] px-3 py-2">
                {authError}
              </p>
            )}
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="w-full px-5 py-3 text-sm font-semibold bg-[#111315] text-white rounded-sm hover:bg-[#1F2329] disabled:opacity-60 cursor-pointer"
            >
              {signingIn ? 'Signing In...' : 'Sign in with Google'}
            </button>
          </div>
        ) : !isListedAdmin ? (
          <div className="max-w-lg mx-auto bg-white border border-[#B91C1C] p-7 space-y-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-bold text-[#111315]">Access Restricted</h2>
                <p className="text-sm text-[#4B5563] mt-1">
                  {user.email} is not authorised to access this dashboard.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2 text-sm font-medium bg-[#111315] text-white rounded-sm cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D1D5DB] pb-4">
              <div className="flex items-center gap-2" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'enquiries'}
                  onClick={() => setActiveTab('enquiries')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-sm cursor-pointer transition-colors ${
                    activeTab === 'enquiries'
                      ? 'bg-[#111315] text-white'
                      : 'bg-white border border-[#D1D5DB] text-[#4B5563] hover:text-[#111315]'
                  }`}
                >
                  <Inbox className="w-4 h-4" aria-hidden="true" />
                  <span>Enquiries ({enquiries.length})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'photos'}
                  onClick={() => setActiveTab('photos')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-sm cursor-pointer transition-colors ${
                    activeTab === 'photos'
                      ? 'bg-[#111315] text-white'
                      : 'bg-white border border-[#D1D5DB] text-[#4B5563] hover:text-[#111315]'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" aria-hidden="true" />
                  <span>Project Photos</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => void loadAll()}
                disabled={loadingEnquiries}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-[#D1D5DB] text-[#111315] rounded-sm hover:border-[#111315] cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loadingEnquiries ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            </div>

            {loadError && (
              <div className="flex items-start gap-2.5 border border-[#B91C1C] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loadError}</span>
              </div>
            )}

            {activeTab === 'enquiries' ? (
              enquiries.length === 0 && !loadingEnquiries ? (
                <div className="bg-white border border-[#E5E7EB] p-12 text-center text-sm text-[#6B7280]">
                  No enquiries received yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-5 bg-white border border-[#E5E7EB] divide-y divide-[#E5E7EB]">
                    {enquiries.map((record) => (
                      <button
                        key={record.referenceId}
                        type="button"
                        onClick={() => openRecord(record)}
                        className={`w-full text-left p-5 cursor-pointer transition-colors ${
                          record.referenceId === selectedId
                            ? 'bg-[#F3F4F6]'
                            : 'bg-white hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280] mb-1">
                          <span className="font-mono tabular-nums">{record.referenceId}</span>
                          <span className="font-semibold text-[#111315]">
                            {STATUS_LABELS[record.status]}
                          </span>
                        </div>
                        <p className="text-base font-bold text-[#111315]">{record.fullName}</p>
                        <p className="text-xs text-[#4B5563] mt-0.5">
                          {record.serviceRequired} · {record.projectLocation}
                        </p>
                        <p className="text-xs text-[#6B7280] mt-2 font-mono tabular-nums">
                          {formatDate(record)}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="lg:col-span-7">
                    {selectedRecord ? (
                      <div className="bg-white border border-[#E5E7EB] p-6 sm:p-7 space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                          <div>
                            <p className="text-xs font-mono text-[#C2410C] tabular-nums mb-1">
                              {selectedRecord.referenceId} · {formatDate(selectedRecord)}
                            </p>
                            <h2 className="text-xl font-bold text-[#111315]">
                              {selectedRecord.fullName}
                            </h2>
                          </div>
                          <div className="flex gap-2">
                            <a
                              href={`tel:${selectedRecord.phone}`}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#111315] text-white rounded-sm"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>Call</span>
                            </a>
                            <a
                              href={getReplyWhatsApp(selectedRecord)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#15803D] text-white rounded-sm"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          </div>
                        </div>

                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                          <div>
                            <dt className="text-xs text-[#6B7280]">Mobile Number</dt>
                            <dd className="font-mono tabular-nums font-medium text-[#111315]">
                              {selectedRecord.phone}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-[#6B7280]">Location</dt>
                            <dd className="font-medium text-[#111315]">
                              {selectedRecord.projectLocation}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-[#6B7280]">Service Required</dt>
                            <dd className="font-medium text-[#111315]">
                              {selectedRecord.serviceRequired}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-[#6B7280]">Enquiry Channel</dt>
                            <dd className="text-[#111315]">
                              {selectedRecord.emailDelivered
                                ? `Emailed earlier (${selectedRecord.emailProvider})`
                                : 'Instagram / WhatsApp'}
                            </dd>
                          </div>
                        </dl>

                        <div>
                          <h3 className="text-xs font-semibold text-[#6B7280] mb-1.5">
                            Project Details
                          </h3>
                          <p className="text-sm text-[#111315] leading-relaxed whitespace-pre-wrap bg-[#F9FAFB] border border-[#E5E7EB] p-4">
                            {selectedRecord.projectDescription}
                          </p>
                        </div>

                        <div className="border-t border-[#E5E7EB] pt-5 space-y-4">
                          <div>
                            <label
                              htmlFor="admin-status"
                              className="block text-xs font-semibold text-[#111315] mb-1"
                            >
                              Status
                            </label>
                            <select
                              id="admin-status"
                              value={draftStatus}
                              onChange={(e) =>
                                setDraftStatus(e.target.value as EnquiryStatus)
                              }
                              className="w-full sm:w-52 px-3 py-2 text-sm border border-[#D1D5DB] rounded-sm bg-white"
                            >
                              {ENQUIRY_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {STATUS_LABELS[st]}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label
                              htmlFor="admin-notes"
                              className="block text-xs font-semibold text-[#111315] mb-1"
                            >
                              Notes
                            </label>
                            <textarea
                              id="admin-notes"
                              rows={3}
                              maxLength={ENQUIRY_LIMITS.adminNotesMax}
                              value={draftNotes}
                              onChange={(e) => setDraftNotes(e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-sm bg-white"
                              placeholder="Internal follow-up notes..."
                            />
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={handleSaveEnquiry}
                              disabled={savingEnquiry}
                              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold bg-[#F97316] text-[#111315] rounded-sm hover:bg-[#EA580C] disabled:opacity-60 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{savingEnquiry ? 'Saving...' : 'Save'}</span>
                            </button>
                            {enquiryFeedback && (
                              <span className="text-xs text-[#4B5563]">{enquiryFeedback}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white border border-[#E5E7EB] p-12 text-center text-sm text-[#6B7280]">
                        Select an enquiry from the list to view details.
                      </div>
                    )}
                  </div>
                </div>
              )
            ) : (
              <div className="space-y-6">
                <p className="text-sm text-[#4B5563] bg-white border border-[#E5E7EB] px-5 py-4 leading-relaxed">
                  Replace any project’s image by uploading a photo to{' '}
                  <code className="font-mono text-xs bg-[#F3F4F6] px-1.5 py-0.5">
                    public/projects/
                  </code>{' '}
                  (for example <code className="font-mono text-xs">/projects/project-09.jpg</code>)
                  or pasting a direct <code className="font-mono text-xs">https://</code> image
                  link below. Changes apply immediately for all visitors.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {PROJECTS.map((project) => {
                    const usePh = Boolean(placeholderDrafts[project.id]);
                    const draftUrl = (urlDrafts[project.id] ?? '').trim();
                    const previewSrc = usePh ? null : draftUrl || project.defaultImage;
                    const busy = photoBusyId === project.id;
                    const hasOverride = Boolean(overrides[project.id]);

                    return (
                      <div
                        key={project.id}
                        className="bg-white border border-[#E5E7EB] flex flex-col"
                      >
                        <div className="aspect-[4/3] bg-[#111315] overflow-hidden">
                          {previewSrc && isSafeProjectImageUrl(previewSrc) ? (
                            <img
                              src={previewSrc}
                              alt={project.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ProjectPlaceholder project={project} />
                          )}
                        </div>
                        <div className="p-4 space-y-3 flex-1 flex flex-col">
                          <div>
                            <p className="text-xs font-mono text-[#C2410C] tabular-nums">
                              Project {project.number}
                            </p>
                            <h3 className="text-base font-bold text-[#111315]">
                              {project.title}
                            </h3>
                            <p className="text-xs text-[#6B7280]">{project.location}</p>
                          </div>

                          <label className="flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={usePh}
                              onChange={(e) =>
                                setPlaceholderDrafts((prev) => ({
                                  ...prev,
                                  [project.id]: e.target.checked,
                                }))
                              }
                            />
                            <span>Use SVIR logo placeholder</span>
                          </label>

                          {!usePh && (
                            <input
                              type="text"
                              value={urlDrafts[project.id] ?? ''}
                              onChange={(e) =>
                                setUrlDrafts((prev) => ({
                                  ...prev,
                                  [project.id]: e.target.value,
                                }))
                              }
                              placeholder={project.defaultImage}
                              aria-label={`Image URL for ${project.title}`}
                              className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-sm"
                            />
                          )}

                          <div className="mt-auto pt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleSavePhoto(project.id)}
                              disabled={busy}
                              className="px-3.5 py-2 text-xs font-semibold bg-[#F97316] text-[#111315] rounded-sm hover:bg-[#EA580C] disabled:opacity-60 cursor-pointer"
                            >
                              {busy ? 'Saving...' : 'Save Photo'}
                            </button>
                            {hasOverride && (
                              <button
                                type="button"
                                onClick={() => void handleResetPhoto(project.id)}
                                disabled={busy}
                                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium border border-[#D1D5DB] text-[#374151] rounded-sm hover:border-[#111315] cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                                <span>Reset</span>
                              </button>
                            )}
                          </div>
                          {photoMessages[project.id] && (
                            <p className="text-xs text-[#4B5563]">
                              {photoMessages[project.id]}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

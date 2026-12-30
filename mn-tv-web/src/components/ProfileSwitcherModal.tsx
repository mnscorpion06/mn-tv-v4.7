import React, { useEffect, useMemo, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowLeft,
  Baby,
  Ban,
  Check,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { AvatarTone, HouseholdProfile } from '../types/tv';
import {
  AVATAR_CATEGORIES,
  AvatarCategory,
  DEFAULT_AVATAR_ID,
  getAvatarById,
  PROFILE_AVATARS,
} from '../data/avatars';
import { tvAudio } from '../utils/tvAudio';
import { getProfileGradient, hasProfileAccent, ProfileAvatar } from './ProfileAvatar';

export { getProfileGradient };

interface ProfileSwitcherModalProps {
  isOpen: boolean;
  initialEditProfileId?: string | null;
  profiles: HouseholdProfile[];
  activeProfileId: string;
  user: FirebaseUser | null;
  authReady: boolean;
  isSyncing: boolean;
  lastSyncedAt: string;
  onClose: () => void;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (
    name: string,
    avatarId: string,
    avatarTone: AvatarTone,
    isKids: boolean
  ) => void;
  onUpdateProfile: (
    profileId: string,
    updates: { name: string; avatarId: string; avatarTone: AvatarTone; isKids: boolean }
  ) => void;
  onDeleteProfile: (profileId: string) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onForceSync: () => void;
}

const TONES: Array<{ id: AvatarTone; label: string }> = [
  { id: 'none', label: 'No color accent' },
  { id: 'cobalt', label: 'Cobalt' },
  { id: 'violet', label: 'Violet' },
  { id: 'emerald', label: 'Emerald' },
  { id: 'amber', label: 'Amber' },
  { id: 'rose', label: 'Rose' },
];

type ModalView = 'list' | 'create' | 'edit';
type CategoryFilter = 'All' | AvatarCategory;

export const ProfileSwitcherModal: React.FC<ProfileSwitcherModalProps> = ({
  isOpen,
  initialEditProfileId = null,
  profiles,
  activeProfileId,
  user,
  authReady,
  isSyncing,
  lastSyncedAt,
  onClose,
  onSelectProfile,
  onCreateProfile,
  onUpdateProfile,
  onDeleteProfile,
  onSignInGoogle,
  onSignOut,
  onForceSync,
}) => {
  const [view, setView] = useState<ModalView>('list');
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftAvatarId, setDraftAvatarId] = useState<string>(DEFAULT_AVATAR_ID);
  const [draftTone, setDraftTone] = useState<AvatarTone>('cobalt');
  const [draftIsKids, setDraftIsKids] = useState(false);
  const [avatarCategory, setAvatarCategory] = useState<CategoryFilter>('All');

  useEffect(() => {
    if (!isOpen) {
      setView('list');
      setEditingProfileId(null);
      setAvatarCategory('All');
      return;
    }

    if (initialEditProfileId) {
      const target = profiles.find((p) => p.id === initialEditProfileId);
      if (target) {
        setView('edit');
        setEditingProfileId(target.id);
        setDraftName(target.name);
        setDraftAvatarId(target.avatarId || DEFAULT_AVATAR_ID);
        setDraftTone(target.avatarTone);
        setDraftIsKids(target.isKids);
        setAvatarCategory('All');
        return;
      }
    }
    setView('list');
  }, [isOpen, initialEditProfileId, profiles]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (view !== 'list' && !initialEditProfileId) {
          setView('list');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, view, initialEditProfileId, onClose]);

  const groupedAvatars = useMemo(() => {
    const categoriesToShow =
      avatarCategory === 'All'
        ? AVATAR_CATEGORIES.map((c) => c.id)
        : [avatarCategory];

    return categoriesToShow.map((category) => ({
      category,
      items: PROFILE_AVATARS.filter((a) => a.category === category),
    }));
  }, [avatarCategory]);

  if (!isOpen) return null;

  const openCreateMode = () => {
    tvAudio.playSelect();
    setView('create');
    setEditingProfileId(null);
    setDraftName('');
    setDraftAvatarId('casual-alex');
    setDraftTone('amber');
    setDraftIsKids(false);
    setAvatarCategory('All');
  };

  const openEditMode = (profile: HouseholdProfile) => {
    tvAudio.playSelect();
    setView('edit');
    setEditingProfileId(profile.id);
    setDraftName(profile.name);
    setDraftAvatarId(profile.avatarId || DEFAULT_AVATAR_ID);
    setDraftTone(profile.avatarTone);
    setDraftIsKids(profile.isKids);
    setAvatarCategory('All');
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) return;
    tvAudio.playSelect();
    if (view === 'edit' && editingProfileId) {
      onUpdateProfile(editingProfileId, {
        name: trimmed,
        avatarId: draftAvatarId,
        avatarTone: draftTone,
        isKids: draftIsKids,
      });
    } else {
      onCreateProfile(trimmed, draftAvatarId, draftTone, draftIsKids);
    }
    if (initialEditProfileId) {
      onClose();
    } else {
      setView('list');
    }
  };

  const selectedAvatarMeta = getAvatarById(draftAvatarId);

  return (
    <div
      data-tv-modal="true"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Household Profiles and Avatar Customization"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${
          view === 'list' ? 'max-w-2xl' : 'max-w-4xl'
        } max-h-[90vh] overflow-y-auto rounded-[20px] bg-dark-surface-container border border-dark-outline-variant p-6 md:p-8 flex flex-col gap-6 shadow-2xl animate-modal-enter`}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {view !== 'list' && (
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playFocusTick();
                  setView('list');
                }}
                aria-label="Back to profiles"
                className="tv-focusable w-9 h-9 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring flex items-center justify-center shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <h2 className="font-headline text-[22px] md:text-[24px] font-semibold text-focus-ring truncate">
                {view === 'list'
                  ? 'Who’s Watching?'
                  : view === 'edit'
                    ? 'Customize Profile & Avatar'
                    : 'New Household Profile'}
              </h2>
              <p className="text-[14px] text-dark-on-surface-variant mt-0.5">
                {view === 'list'
                  ? 'Each profile keeps its own avatar, Watch Later list, and Continue Watching history.'
                  : 'Choose a character avatar, name, and ring accent for this viewer.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            aria-label="Close profiles"
            className="tv-focusable w-9 h-9 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* VIEW 1: Profile Switcher Grid */}
        {view === 'list' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {profiles.map((profile) => {
                const isActive = profile.id === activeProfileId;
                const watchedCount = Object.values(profile.progressMap).filter((p) => p > 0).length;
                return (
                  <div
                    key={profile.id}
                    className={`relative rounded-[16px] border-2 p-4 flex flex-col justify-between gap-4 transition-all ${
                      isActive
                        ? 'bg-dark-surface-container-high border-focus-ring shadow-[0_0_24px_rgba(255,255,255,0.14)]'
                        : 'bg-dark-surface-container-low border-dark-outline-variant/70'
                    }`}
                  >
                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        tvAudio.playSelect();
                        onSelectProfile(profile.id);
                        onClose();
                      }}
                      className="tv-focusable-subtle text-left flex flex-col gap-3 rounded-lg focus-visible:outline-none"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <ProfileAvatar
                          name={profile.name}
                          avatarId={profile.avatarId}
                          avatarTone={profile.avatarTone}
                          isKids={profile.isKids}
                          sizeClass="w-13 h-13"
                          className="border-2 border-dark-outline-variant/60"
                        />
                        {isActive && (
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-focus-ring">
                            <Check className="w-3.5 h-3.5 text-accent" />
                            <span>Active</span>
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="text-[15px] font-semibold text-focus-ring truncate">
                          {profile.name}
                        </div>
                        <div className="text-[12px] text-dark-on-surface-variant tabular-nums mt-0.5">
                          {profile.isKids ? 'Kids · ' : ''}
                          {profile.watchLaterIds.length} saved · {watchedCount} active
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-dark-outline-variant/50">
                      <button
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => openEditMode(profile)}
                        className="tv-focusable inline-flex items-center gap-1.5 rounded-full bg-dark-surface-container border border-dark-outline-variant/80 px-3 py-1 text-[12px] font-medium text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring whitespace-nowrap"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Customize</span>
                      </button>

                      {profiles.length > 1 && profile.id !== 'living-room' && (
                        <button
                          type="button"
                          data-tv-focusable="true"
                          onClick={() => {
                            tvAudio.playSelect();
                            onDeleteProfile(profile.id);
                          }}
                          aria-label={`Delete ${profile.name} profile`}
                          className="tv-focusable p-1.5 rounded-full text-dark-outline hover:text-dark-error hover:bg-dark-surface-container transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {profiles.length < 6 && (
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={openCreateMode}
                  className="tv-focusable-subtle rounded-[16px] border-2 border-dashed border-dark-outline-variant bg-dark-surface-container-low/60 p-4 flex flex-col items-center justify-center gap-2.5 text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring min-h-[164px]"
                >
                  <div className="w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center">
                    <Plus className="w-5 h-5" />
                  </div>
                  <span className="text-[14px] font-medium whitespace-nowrap">Add Profile</span>
                </button>
              )}
            </div>

            {/* Cloud Account Sync Section */}
            <div className="border-t border-dark-outline-variant/60 pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center shrink-0">
                  {user ? (
                    <Cloud className="w-5 h-5 text-accent" />
                  ) : (
                    <CloudOff className="w-5 h-5 text-dark-outline" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold text-focus-ring truncate">
                    {user
                      ? `Cloud Synced · ${user.displayName || 'Google Account'}`
                      : 'Local Device Mode'}
                  </div>
                  <div className="text-[13px] text-dark-on-surface-variant tabular-nums truncate">
                    {user
                      ? `Synced across devices · Last sync ${lastSyncedAt}`
                      : 'Sign in with Google to sync profiles, avatars, and libraries across devices'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {user ? (
                  <>
                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        tvAudio.playSelect();
                        onForceSync();
                      }}
                      disabled={isSyncing}
                      className="tv-focusable inline-flex items-center gap-1.5 rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-4 py-2 text-[13px] font-medium text-focus-ring hover:border-focus-ring disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                      <span>{isSyncing ? 'Syncing' : 'Sync Now'}</span>
                    </button>
                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        tvAudio.playSelect();
                        onSignOut();
                      }}
                      className="tv-focusable inline-flex items-center gap-1.5 rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-4 py-2 text-[13px] font-medium text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring whitespace-nowrap shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    data-tv-focusable="true"
                    disabled={!authReady}
                    onClick={() => {
                      tvAudio.playSelect();
                      onSignInGoogle();
                    }}
                    className="tv-focusable inline-flex items-center gap-2 rounded-full bg-pill-active text-on-pill-active px-5 py-2.5 text-[14px] font-semibold hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Sign in with Google</span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {/* VIEW 2: Create / Customize Profile & 56-Avatar Gallery */}
        {view !== 'list' && (
          <form onSubmit={handleSubmitForm} className="flex flex-col gap-5">
            {/* Live Preview & Profile Details Row */}
            <div className="rounded-[16px] bg-dark-surface-container-low border border-dark-outline-variant/70 p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-5">
              <div className="flex items-center gap-4 shrink-0">
                <div
                  className={
                    hasProfileAccent(draftTone)
                      ? `p-1 rounded-full bg-gradient-to-br ${getProfileGradient(draftTone)}`
                      : 'rounded-full'
                  }
                >
                  <ProfileAvatar
                    name={draftName || 'Viewer'}
                    avatarId={draftAvatarId}
                    avatarTone={draftTone}
                    isKids={draftIsKids}
                    sizeClass="w-16 h-16"
                    className={
                      hasProfileAccent(draftTone)
                        ? 'ring-2 ring-dark-surface-container'
                        : 'border-2 border-dark-outline-variant/60'
                    }
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[16px] font-semibold text-focus-ring truncate max-w-[180px]">
                    {draftName.trim() || 'Viewer Profile'}
                  </div>
                  <div className="text-[12px] text-dark-on-surface-variant">
                    {selectedAvatarMeta
                      ? `${selectedAvatarMeta.name} · ${selectedAvatarMeta.shortCategory}`
                      : 'Custom Avatar'}
                  </div>
                </div>
              </div>

              <div className="flex-1 flex flex-col gap-3 min-w-0">
                <input
                  type="text"
                  maxLength={40}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Profile name (e.g. Living Room, Alex, Kids)"
                  className="w-full rounded-xl bg-dark-surface-container border border-dark-outline-variant px-4 py-2.5 text-[14px] text-focus-ring placeholder:text-dark-outline focus:border-focus-ring outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-dark-outline mr-1">Ring accent</span>
                    {TONES.map((tone) => {
                      const isNone = tone.id === 'none';
                      const isSelected = draftTone === tone.id;
                      return (
                        <button
                          key={tone.id}
                          type="button"
                          data-tv-focusable="true"
                          onClick={() => {
                            tvAudio.playFocusTick();
                            setDraftTone(tone.id);
                          }}
                          title={tone.label}
                          aria-label={isNone ? 'No color accent' : `${tone.label} ring accent`}
                          className={`tv-focusable w-6 h-6 rounded-full border-2 transition-transform flex items-center justify-center ${
                            isNone
                              ? 'bg-dark-surface-container text-dark-on-surface-variant'
                              : `bg-gradient-to-br ${getProfileGradient(tone.id)}`
                          } ${
                            isSelected
                              ? 'border-focus-ring scale-110 text-focus-ring'
                              : isNone
                                ? 'border-dark-outline-variant opacity-80 hover:opacity-100'
                                : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                        >
                          {isNone && <Ban className="w-3.5 h-3.5" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => {
                      tvAudio.playFocusTick();
                      setDraftIsKids((v) => !v);
                    }}
                    className={`tv-focusable inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      draftIsKids
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring'
                    }`}
                  >
                    <Baby className="w-4 h-4" />
                    <span>Kids Filter {draftIsKids ? 'On' : 'Off'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Category Filter Bar */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3 className="text-[15px] font-semibold text-focus-ring">
                  Choose Avatar Picture
                </h3>
                <span className="text-[12px] text-dark-outline tabular-nums">
                  {PROFILE_AVATARS.length} illustrations · 7 styles
                </span>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playFocusTick();
                    setAvatarCategory('All');
                  }}
                  className={`tv-focusable rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    avatarCategory === 'All'
                      ? 'bg-pill-active text-on-pill-active'
                      : 'bg-dark-surface-container-low border border-dark-outline-variant/70 text-dark-on-surface-variant hover:text-focus-ring'
                  }`}
                >
                  All
                </button>
                {AVATAR_CATEGORIES.map((cat) => {
                  const active = avatarCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        tvAudio.playFocusTick();
                        setAvatarCategory(cat.id);
                      }}
                      className={`tv-focusable rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-pill-active text-on-pill-active'
                          : 'bg-dark-surface-container-low border border-dark-outline-variant/70 text-dark-on-surface-variant hover:text-focus-ring'
                      }`}
                    >
                      {cat.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 56-Avatar Categorized Picker Grid */}
            <div className="max-h-[340px] overflow-y-auto pr-1 flex flex-col gap-5">
              {groupedAvatars.map((group) => (
                <section key={group.category} className="flex flex-col gap-2.5">
                  <h4 className="text-[13px] font-semibold text-dark-on-surface-variant">
                    {group.category}
                  </h4>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                    {group.items.map((avatar) => {
                      const selected = draftAvatarId === avatar.id;
                      return (
                        <button
                          key={avatar.id}
                          type="button"
                          data-tv-focusable="true"
                          onClick={() => {
                            tvAudio.playFocusTick();
                            setDraftAvatarId(avatar.id);
                          }}
                          className={`tv-focusable relative rounded-[12px] border-2 p-2 flex flex-col items-center gap-1.5 transition-all ${
                            selected
                              ? 'bg-dark-surface-container-high border-focus-ring shadow-[0_0_18px_rgba(255,255,255,0.2)]'
                              : 'bg-dark-surface-container-low border-dark-outline-variant/50 hover:border-dark-outline'
                          }`}
                        >
                          <div className="relative">
                            <ProfileAvatar
                              name={avatar.name}
                              avatarId={avatar.id}
                              avatarTone={draftTone}
                              sizeClass="w-12 h-12"
                            />
                            {selected && (
                              <span className="absolute -right-1 -bottom-1 w-5 h-5 rounded-full bg-pill-active text-on-pill-active flex items-center justify-center shadow">
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                            )}
                          </div>
                          <span
                            className={`text-[12px] font-medium truncate max-w-full ${
                              selected ? 'text-focus-ring' : 'text-dark-on-surface-variant'
                            }`}
                          >
                            {avatar.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            {/* Form Footer */}
            <div className="border-t border-dark-outline-variant/60 pt-4 flex items-center justify-end gap-3">
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playFocusTick();
                  if (initialEditProfileId) {
                    onClose();
                  } else {
                    setView('list');
                  }
                }}
                className="tv-focusable rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-5 py-2 text-[14px] font-medium text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-tv-focusable="true"
                disabled={!draftName.trim()}
                className="tv-focusable rounded-full bg-pill-active text-on-pill-active px-6 py-2 text-[14px] font-semibold disabled:opacity-40 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                {view === 'edit' ? 'Save Profile' : 'Create Profile'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

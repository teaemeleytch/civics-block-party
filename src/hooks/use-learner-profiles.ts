import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addActivity,
  createLearnerProfile,
  loadProfileStore,
  recordAttempt,
  recordFeedback,
  saveProfileStore,
  updateAttemptJar,
  updatePreferences,
  type ActivityType,
  type FeedbackEntry,
  type LearnerProfile,
  type QuizAttempt,
  type UDLPreferences,
} from "@/lib/learner-profiles";

export function useLearnerProfiles() {
  const [profiles, setProfiles] = useState<LearnerProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const storeRef = useRef({ profiles, activeProfileId });
  storeRef.current = { profiles, activeProfileId };

  useEffect(() => {
    const stored = loadProfileStore();
    setProfiles(stored.profiles);
    setActiveProfileId(stored.activeProfileId);
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) setStorageAvailable(saveProfileStore({ profiles, activeProfileId }));
  }, [profiles, activeProfileId, isLoaded]);

  const activeProfile = useMemo(() => profiles.find((profile) => profile.id === activeProfileId) ?? null, [profiles, activeProfileId]);

  const mutateActive = useCallback((updater: (profile: LearnerProfile) => LearnerProfile) => {
    const id = storeRef.current.activeProfileId;
    if (!id) return;
    setProfiles((current) => current.map((profile) => (profile.id === id ? updater(profile) : profile)));
  }, []);

  const createProfile = useCallback((name: string, avatar: string) => {
    const profile = createLearnerProfile(name, avatar);
    setProfiles((current) => [...current, profile]);
    setActiveProfileId(profile.id);
    return profile;
  }, []);

  const signIn = useCallback((id: string) => {
    setActiveProfileId(id);
    setProfiles((current) => current.map((profile) => (profile.id === id ? addActivity(profile, "sign-in", "Signed in to this device.") : profile)));
  }, []);

  const signOut = useCallback(() => setActiveProfileId(null), []);

  const changeAvatar = useCallback((avatar: string) => {
    mutateActive((profile) => addActivity({ ...profile, avatar }, "avatar-updated", "Updated the profile picture."));
  }, [mutateActive]);

  const changePreferences = useCallback((patch: Partial<UDLPreferences>) => {
    mutateActive((profile) => updatePreferences(profile, patch));
  }, [mutateActive]);

  const logActivity = useCallback((type: ActivityType, detail: string) => {
    mutateActive((profile) => addActivity(profile, type, detail));
  }, [mutateActive]);

  const saveAttempt = useCallback((attempt: QuizAttempt) => {
    mutateActive((profile) => recordAttempt(profile, attempt));
  }, [mutateActive]);

  const saveFeedback = useCallback((feedback: FeedbackEntry) => {
    mutateActive((profile) => recordFeedback(profile, feedback));
  }, [mutateActive]);

  const changeAttemptJar = useCallback((attemptId: string, jarToken: string) => {
    mutateActive((profile) => updateAttemptJar(profile, attemptId, jarToken));
  }, [mutateActive]);

  return { profiles, activeProfile, isLoaded, storageAvailable, createProfile, signIn, signOut, changeAvatar, changePreferences, logActivity, saveAttempt, saveFeedback, changeAttemptJar };
}

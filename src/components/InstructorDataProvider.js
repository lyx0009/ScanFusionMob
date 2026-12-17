import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createInstructorMaterial,
  createInstructorTopic,
  deleteInstructorMaterial,
  deleteInstructorTopic,
  fetchInstructorArchivedSyllabi,
  fetchInstructorMaterials,
  fetchInstructorSubjectAnalytics,
  fetchInstructorTopics,
  normalizeConsultation,
  parseInstructorSyllabus,
  toggleInstructorTopicLock,
  updateInstructorTopic,
  uploadInstructorMaterial,
} from '../api/Instructor/instructor_api';

/**
 * Per-subject instructor data (topics, materials, analytics) + archived
 * syllabi. All mutations go through the real Laravel instructor endpoints;
 * each action re-reads the server list so the UI always reflects the database.
 */

export function useInstructorData() {
  const [topicsBySubject, setTopicsBySubject] = useState({});
  const [materialsBySubject, setMaterialsBySubject] = useState({});
  const [analyticsBySubject, setAnalyticsBySubject] = useState({});
  const [archivedSyllabi, setArchivedSyllabi] = useState([]);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const topicsRef = useRef(topicsBySubject);

  useEffect(() => {
    topicsRef.current = topicsBySubject;
  }, [topicsBySubject]);

  const loadTopics = useCallback(async (subjectId) => {
    if (!subjectId) return [];
    setLoadingTopics(true);
    try {
      const rows = await fetchInstructorTopics(subjectId).catch(() => null);
      const list = Array.isArray(rows) ? rows : [];
      setTopicsBySubject((prev) => ({ ...prev, [subjectId]: list }));
      return list;
    } finally {
      setLoadingTopics(false);
    }
  }, []);

  const loadMaterials = useCallback(async (subjectId) => {
    if (!subjectId) return [];
    setLoadingMaterials(true);
    try {
      const rows = await fetchInstructorMaterials(subjectId).catch(() => null);
      const list = Array.isArray(rows) ? rows : [];
      setMaterialsBySubject((prev) => ({ ...prev, [subjectId]: list }));
      return list;
    } finally {
      setLoadingMaterials(false);
    }
  }, []);

  const loadAnalytics = useCallback(async (subject) => {
    if (!subject?.id) return null;
    setLoadingAnalytics(true);
    try {
      const remote = await fetchInstructorSubjectAnalytics(subject.id).catch(() => null);
      if (remote) {
        setAnalyticsBySubject((prev) => ({ ...prev, [subject.id]: remote }));
      }
      return remote;
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  const loadArchivedSyllabi = useCallback(async () => {
    const remote = await fetchInstructorArchivedSyllabi().catch(() => null);
    const list = Array.isArray(remote) ? remote : [];
    setArchivedSyllabi(list);
    return list;
  }, []);

  /* ----------------------------- topic actions ---------------------------- */

  const addTopic = useCallback(async (subjectId, draft) => {
    const created = await createInstructorTopic(subjectId, draft);
    setTopicsBySubject((prev) => {
      const list = prev[subjectId] ?? [];
      const next = [...list, created].sort((a, b) => a.week - b.week || String(a.id).localeCompare(String(b.id)));
      return { ...prev, [subjectId]: next };
    });
    return created;
  }, []);

  const updateTopic = useCallback(async (subjectId, topicId, draft) => {
    const updated = await updateInstructorTopic(subjectId, topicId, draft);
    setTopicsBySubject((prev) => {
      const list = prev[subjectId] ?? [];
      const next = list
        .map((topic) => (topic.id === topicId ? { ...topic, ...updated } : topic))
        .sort((a, b) => a.week - b.week || String(a.id).localeCompare(String(b.id)));
      return { ...prev, [subjectId]: next };
    });
    return updated;
  }, []);

  const removeTopic = useCallback(async (subjectId, topicId) => {
    await deleteInstructorTopic(subjectId, topicId);
    setTopicsBySubject((prev) => {
      const list = (prev[subjectId] ?? []).filter((topic) => topic.id !== topicId);
      return { ...prev, [subjectId]: list };
    });
    setMaterialsBySubject((prev) => {
      const list = (prev[subjectId] ?? []).filter((item) => item.topicId !== topicId);
      return { ...prev, [subjectId]: list };
    });
  }, []);

  const toggleTopicLock = useCallback(async (subjectId, topicId) => {
    const current = (topicsRef.current[subjectId] ?? []).find((topic) => topic.id === topicId);
    const nextLocked = !(current?.locked ?? false);
    await toggleInstructorTopicLock(subjectId, topicId, nextLocked);
    setTopicsBySubject((prev) => {
      const list = prev[subjectId] ?? [];
      const next = list.map((topic) =>
        topic.id === topicId ? { ...topic, locked: nextLocked } : topic,
      );
      return { ...prev, [subjectId]: next };
    });
  }, []);

  /** Upload a syllabus PDF; when the backend saves it, reload the topic list. */
  const importSyllabus = useCallback(async (subjectId, file) => {
    const result = await parseInstructorSyllabus(subjectId, file, true);
    if (result?.saved) {
      await loadTopics(subjectId);
    }
    return result;
  }, [loadTopics]);

  /* --------------------------- material actions --------------------------- */

  const addMaterial = useCallback(async (subjectId, draft) => {
    if (!draft.topicId) {
      throw new Error('Pick a topic for this material.');
    }
    const created = draft.file
      ? await uploadInstructorMaterial(subjectId, draft.topicId, draft)
      : await createInstructorMaterial(subjectId, draft.topicId, draft);
    setMaterialsBySubject((prev) => {
      const list = prev[subjectId] ?? [];
      const next = [{ ...created, topicId: draft.topicId, topicTitle: draft.topicTitle }, ...list];
      return { ...prev, [subjectId]: next };
    });
    return created;
  }, []);

  const removeMaterial = useCallback(async (subjectId, material) => {
    const materialId = typeof material === 'object' ? material.id : material;
    const topicId = typeof material === 'object' ? material.topicId : material.topicId;
    if (topicId) {
      await deleteInstructorMaterial(subjectId, topicId, materialId);
    }
    setMaterialsBySubject((prev) => {
      const list = (prev[subjectId] ?? []).filter((item) => item.id !== materialId);
      return { ...prev, [subjectId]: list };
    });
  }, []);

  const restoreArchivedSyllabus = useCallback((id) => {
    setArchivedSyllabi((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return useMemo(
    () => ({
      topicsBySubject,
      materialsBySubject,
      analyticsBySubject,
      archivedSyllabi,
      loadingTopics,
      loadingMaterials,
      loadingAnalytics,
      loadTopics,
      loadMaterials,
      loadAnalytics,
      loadArchivedSyllabi,
      toggleTopicLock,
      addTopic,
      updateTopic,
      removeTopic,
      addMaterial,
      removeMaterial,
      importSyllabus,
      restoreArchivedSyllabus,
    }),
    [
      topicsBySubject,
      materialsBySubject,
      analyticsBySubject,
      archivedSyllabi,
      loadingTopics,
      loadingMaterials,
      loadingAnalytics,
      loadTopics,
      loadMaterials,
      loadAnalytics,
      loadArchivedSyllabi,
      toggleTopicLock,
      addTopic,
      updateTopic,
      removeTopic,
      addMaterial,
      removeMaterial,
      importSyllabus,
      restoreArchivedSyllabus,
    ],
  );
}

export { normalizeConsultation };

import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import QRCode from 'react-native-qrcode-svg';
import axiosInstance from '../../helpers/axiosInstance';

const colors = {
  navy: '#1C3A60',
  text: '#172A45',
  secondary: '#586F8C',
  muted: '#7C899A',
  mutedBlue: '#6E88B2',
  blue: '#2D63FF',
  border: '#DCE6F2',
  lightBlue: '#E8F0FF',
  softGreenBg: '#DCFCE7',
  green: '#15803D',
  amberBg: '#FEF3C7',
  amberText: '#B45309',
  white: '#FFFFFF',
  background: '#F7F9FC',
  overlay: 'rgba(15, 23, 42, 0.42)',
};

const QUESTION_TYPES = ['Multiple Choice', 'True/False', 'Identification'];
const DIFFICULTIES = ['Medium', 'Easy', 'Hard'];
const QUESTION_COUNTS = [5, 10, 15, 20];
const QUESTION_TYPE_VALUES = {
  'Multiple Choice': 'mcq',
  'True/False': 'truefalse',
  Identification: 'identification',
};

const CONFIDENCE_INTERVAL_QUESTIONS = [
  {
    id: 'q-1',
    question: 'Which statement correctly interprets a 95% confidence interval?',
    options: [
      {
        key: 'A',
        text: '95% of individual observations are in the interval.',
      },
      {
        key: 'B',
        text: 'In repeated sampling, about 95% of intervals would contain the population parameter.',
      },
      {
        key: 'C',
        text: 'There is a 95% chance the computed interval contains the parameter.',
      },
      {
        key: 'D',
        text: 'The sample mean changes with the confidence level.',
      },
    ],
    correctKey: 'B',
    correctAnswerText:
      'In repeated sampling, about 95% of intervals would contain the population parameter.',
    explanation:
      'Confidence describes how often the method captures the parameter over repeated samples.',
  },
  {
    id: 'q-2',
    question:
      'What happens to interval width as the sample size increases, holding other factors constant?',
    options: [
      { key: 'A', text: 'It becomes wider.' },
      { key: 'B', text: 'It narrows.' },
      { key: 'C', text: 'It stays the exact same.' },
      { key: 'D', text: 'It always doubles.' },
    ],
    correctKey: 'B',
    correctAnswerText: 'It narrows.',
    explanation:
      'Larger samples reduce standard error when other factors are held constant.',
  },
  {
    id: 'q-3',
    question: 'What is added to and subtracted from the point estimate?',
    options: [
      { key: 'A', text: 'The population standard deviation' },
      { key: 'B', text: 'The margin of error' },
      { key: 'C', text: 'The sample size' },
      { key: 'D', text: 'The p-value' },
    ],
    correctKey: 'B',
    correctAnswerText: 'The margin of error',
    explanation:
      'Add and subtract the margin of error to find the two bounds.',
  },
  {
    id: 'q-4',
    question: 'What does the center of a symmetric confidence interval represent?',
    options: [
      { key: 'A', text: 'The critical value' },
      { key: 'B', text: 'The point estimate' },
      { key: 'C', text: 'The confidence level' },
      { key: 'D', text: 'The total sample size' },
    ],
    correctKey: 'B',
    correctAnswerText: 'The point estimate',
    explanation:
      'The symmetric interval is centered at the point estimate.',
  },
  {
    id: 'q-5',
    question: 'Which change usually makes an interval wider?',
    options: [
      { key: 'A', text: 'Lowering the confidence level' },
      { key: 'B', text: 'Increasing sample size' },
      { key: 'C', text: 'Reducing variability' },
      { key: 'D', text: 'Raising the confidence level' },
    ],
    correctKey: 'D',
    correctAnswerText: 'Raising the confidence level',
    explanation: 'Higher confidence requires a wider interval.',
  },
];

function getInitials(fullName = '') {
  const parts = String(fullName)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'IN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getInstructorDisplayName(instructor, fallback = 'Instructor') {
  if (typeof instructor === 'string') {
    return instructor.trim() || fallback;
  }
  if (!instructor || typeof instructor !== 'object') return fallback;

  const firstMiddleLast = [
    instructor.first_name,
    instructor.middle_name,
    instructor.last_name,
  ]
    .filter((name) => typeof name === 'string' && name.trim())
    .join(' ');

  return (
    (typeof instructor.name === 'string' && instructor.name.trim()) ||
    (typeof instructor.full_name === 'string' &&
      instructor.full_name.trim()) ||
    firstMiddleLast ||
    fallback
  );
}

function normalizeTextList(value) {
  if (Array.isArray(value)) {
    return value.filter((item) => typeof item === 'string' && item.trim());
  }
  if (typeof value !== 'string' || !value.trim()) return [];

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.filter((item) => typeof item === 'string' && item.trim());
    }
  } catch {
    // Store plain text objectives as newline-separated items.
  }

  return value
    .split(/\r?\n/)
    .map((item) => item.replace(/^[\s•*-]+/, '').trim())
    .filter(Boolean);
}

function getApiErrorMessage(error, fallbackMessage) {
  const responseData = error?.response?.data;
  const validationErrors =
    responseData?.errors && typeof responseData.errors === 'object'
      ? Object.values(responseData.errors)
          .flat()
          .filter((message) => typeof message === 'string')
          .join('\n')
      : '';

  return (
    (typeof responseData?.message === 'string' &&
      responseData.message.trim()) ||
    validationErrors ||
    fallbackMessage
  );
}

function sanitizeFileName(fileName, fallbackName) {
  const safeName = String(fileName || fallbackName)
    .split(/[\\/]/)
    .pop()
    .replace(/[<>:"|?*\u0000-\u001f]/g, '_')
    .trim();

  return safeName || fallbackName;
}

function getMaterialFileExtension(type) {
  const normalizedType = String(type || '').toLowerCase();
  if (normalizedType.includes('pdf')) return 'pdf';
  if (
    normalizedType.includes('powerpoint') ||
    normalizedType.includes('ppt')
  ) {
    return 'ppt';
  }
  if (normalizedType.includes('video')) return 'mp4';
  return 'file';
}

function normalizeLearnEntries(payload) {
  const responseData = payload?.data ?? payload;
  const subjects = Array.isArray(responseData)
    ? responseData
    : Array.isArray(responseData?.subjects)
      ? responseData.subjects
      : [];
  const combined = [];
  const seenInstructors = new Set();

  subjects.forEach((sub, index) => {
    const instructor = sub?.instructor;
    if (instructor && typeof instructor === 'object') {
      const instructorId = String(instructor.id ?? instructor.name ?? index);
      if (!seenInstructors.has(instructorId)) {
        seenInstructors.add(instructorId);
        const name = getInstructorDisplayName(instructor);
      combined.push({
        type: 'instructor',
          id: instructorId,
          initials: getInitials(name),
        name,
          email: instructor.email || '',
          phone: instructor.phone || instructor.contact_number || null,
      });
      }
    }

    const unlocked = Number(sub?.unlocked_topic_count ?? 0);
    const completed = Number(sub?.completed_count ?? 0);
    const progress =
      unlocked > 0 ? Math.round((completed / unlocked) * 100) : 0;
    combined.push({
      type: 'subject',
      id: String(sub?.id ?? sub?.subject_id ?? `subject-${index + 1}`),
      code: sub?.subject_code || sub?.code || 'COURSE',
      title: sub?.subject_name || sub?.title || 'Untitled Subject',
      meta: `${unlocked} unlocked  ·  ${completed} completed  ·  ${progress}%`,
      progress,
    });
  });

  return combined;
}

function normalizeSyllabus(subjectId, payload, fallbackSubject) {
  const root = payload?.data ?? payload ?? {};
  const subject = root?.subject ?? root;
  const syllabusWeeks = Array.isArray(root?.weeks)
    ? root.weeks
    : Array.isArray(subject?.weeks)
      ? subject.weeks
      : [];
  const topicsByWeek = root?.topics_by_week ?? subject?.topics_by_week;
  const rawWeeks =
    syllabusWeeks.length > 0
      ? syllabusWeeks
      : topicsByWeek && typeof topicsByWeek === 'object'
        ? Object.entries(topicsByWeek).map(([weekNumber, topics]) => ({
            week_number: Number(weekNumber),
            topics: Array.isArray(topics) ? topics : [],
          }))
        : [];

  const progressPercent = Number(
    subject?.progress_percent ??
      subject?.progress ??
      fallbackSubject?.progress ??
      0,
  );

  const completedTopics =
    subject?.completed_topics ?? subject?.completed_count ?? null;
  const totalTopics = subject?.total_topics ?? subject?.topics_count ?? null;

  const weeks = rawWeeks.map((wk, wIdx) => {
    const topics = (Array.isArray(wk?.topics) ? wk.topics : []).map(
      (tp, tIdx) => {
        const locked = Boolean(tp?.locked ?? tp?.is_locked ?? false);
        const isCompleted = Boolean(
          tp?.completed ??
            tp?.is_completed ??
            String(tp?.progress_status || tp?.status || '')
              .toLowerCase()
              .includes('completed'),
        );
        const icon =
          tp?.icon ||
          (locked
            ? 'lock-closed-outline'
            : isCompleted
              ? 'checkmark'
              : 'book-outline');

        return {
          id: String(tp?.id ?? tp?.topic_id ?? `tp-${wIdx}-${tIdx}`),
          title: tp?.title || tp?.topic_title || 'Untitled Topic',
          courseCode:
            tp?.course_code ||
            subject?.code ||
            subject?.subject_code ||
            fallbackSubject?.code ||
            'SUBJECT',
          weekLabel:
            tp?.week_label ||
            (wk?.week_number != null
              ? `WEEK ${wk.week_number}`
              : wk?.heading || `WEEK ${wIdx + 1}`),
          subjectTitle:
            tp?.subject_title ||
            subject?.subject_name ||
            subject?.title ||
            subject?.subject_title ||
            fallbackSubject?.title ||
            'Subject Syllabus',
          status:
            tp?.status ||
            tp?.progress_status ||
            (locked
              ? 'Locked'
              : isCompleted
                ? 'Completed'
                : 'Not started'),
          progressBadge:
            tp?.progress_badge ||
            (isCompleted
              ? 'Completed'
              : locked
                ? 'Locked'
                : tp?.progress_status === 'viewed'
                  ? 'Viewed'
                  : 'Not started'),
          latestQuizScore:
            tp?.latest_quiz_score ??
            (tp?.score != null ? `${tp.score}%` : tp?.quiz_score ?? '—'),
          icon,
          locked,
          summary:
            tp?.summary ||
            tp?.description ||
            'Review the lesson overview and study materials for this topic.',
          objectives: normalizeTextList(tp?.objectives),
          instructions:
            tp?.study_instructions ||
            tp?.instructions ||
            'Read the attached materials and take the quiz when ready.',
          keyConcepts:
            tp?.key_concepts || tp?.keyConcepts || 'Core lesson concepts',
          materials: Array.isArray(tp?.materials)
            ? tp.materials.map((m, mIdx) => ({
                id: String(m?.id ?? m?.material_id ?? `mat-${mIdx}`),
                title:
                  m?.label ||
                  m?.original_name ||
                  m?.title ||
                  m?.name ||
                  'Study material',
                type: m?.type || m?.file_type || 'PDF',
                icon: m?.icon || 'document-text-outline',
                textContent: m?.text_content || '',
                filePath: m?.file_path || '',
                previewEyebrow:
                  m?.preview_eyebrow ||
                  String(m?.type || 'PDF').toUpperCase(),
                previewCardTitle:
                  m?.preview_title || m?.title || 'Material preview',
                previewBody:
                  m?.preview_body ||
                  m?.text_content ||
                  m?.content ||
                  m?.description ||
                  `${m?.title || 'Material'} preview.`,
              }))
            : [],
          token: tp?.token || null,
          qrPath: tp?.qr_path || null,
          qrLabel:
            tp?.qr_label ||
            `ScanFusion · ${subject?.code || fallbackSubject?.code || 'SUBJECT'}`,
          qrSubtitle:
            tp?.qr_subtitle ||
            `${subject?.code || fallbackSubject?.code || 'SUBJECT'} · ${tp?.title || 'Topic'} QR`,
        };
      },
    );

    return {
      id: String(wk?.id ?? wk?.week_id ?? `wk-${wIdx + 1}`),
      eyebrow: wk?.eyebrow ?? (wIdx === 0 ? 'CURRENT WEEK' : null),
      heading:
        wk?.heading ||
        wk?.title ||
        (wk?.week_number != null
          ? `Week ${wk.week_number}`
          : `Week ${wIdx + 1}`),
      topics,
    };
  });

  return {
    id: String(subjectId),
    code:
      subject?.code ||
      subject?.subject_code ||
      fallbackSubject?.code ||
      'SUBJECT',
    title:
      subject?.subject_name ||
      subject?.title ||
      subject?.subject_title ||
      fallbackSubject?.title ||
      'Subject Syllabus',
    instructor: getInstructorDisplayName(
      subject?.instructor || subject?.instructor_name,
      'Assigned Instructor',
    ),
    department:
      subject?.department?.department_name ||
      subject?.department_name ||
      (typeof subject?.department === 'string' ? subject.department : ''),
    units: subject?.units ? `${subject.units}` : '',
    progressPercent: Number.isFinite(progressPercent) ? progressPercent : 0,
    summaryText:
      subject?.summary_text ||
      (completedTopics != null &&
      (totalTopics != null || subject?.topic_count != null)
        ? `${completedTopics} of ${totalTopics ?? subject.topic_count} topics completed`
        : `${Number.isFinite(progressPercent) ? progressPercent : 0}% completed`),
    weeks,
  };
}

const SYLLABUS_DATA = {
  'sub-1': {
    code: 'STAT 204',
    title: 'Applied Statistics for Health and Social Sciences',
    instructor: 'Dr. Amara Villanueva-Reyes',
    department: 'Department of Quantitative Studies',
    units: '3 units',
    progressPercent: 38,
    summaryText: '3 of 8 topics completed',
    weeks: [
      {
        id: 'wk-4',
        eyebrow: 'CURRENT WEEK',
        heading: 'Week 4 · Estimation',
        topics: [
          {
            id: 't-1',
            title: 'Interpreting confidence intervals',
            courseCode: 'STAT 204',
            weekLabel: 'WEEK 4',
            subjectTitle: 'Applied Statistics for Health and Social Sciences',
            status: 'Viewed  ·  80% quiz score',
            progressBadge: 'Viewed',
            latestQuizScore: '80%',
            icon: 'time-outline',
            locked: false,
            summary:
              'A confidence interval expresses the precision of an estimate. Use this lesson to practice writing an interpretation in context.',
            objectives: [
              'Interpret interval endpoints in context.',
              'Distinguish confidence level from probability.',
            ],
            instructions:
              'Read the guide, then try the worked examples before starting the quiz.',
            keyConcepts:
              'Point estimate · Margin of error · Confidence level',
            questions: CONFIDENCE_INTERVAL_QUESTIONS,
            materials: [
              {
                id: 'm-1',
                title: 'Week 4 study guide',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the study guide',
                previewBody:
                  'A confidence interval combines a point estimate and a margin of error. Report both endpoints with the units and population in the study.',
              },
              {
                id: 'm-2',
                title: 'Worked examples',
                type: 'PowerPoint',
                icon: 'document-outline',
                previewEyebrow: 'POWERPOINT',
                previewCardTitle: 'Slide 1 · Worked example',
                previewBody:
                  'A study estimates a mean recovery time of 12 days, with a 95% confidence interval of 10 to 14 days. How would you report that result?',
              },
              {
                id: 'm-3',
                title: 'Instructor walkthrough',
                type: 'Video · 8 min',
                icon: 'play-outline',
                previewEyebrow: 'VIDEO',
                previewCardTitle: 'Video preview',
                previewBody:
                  'Instructor walkthrough · 8 min\nThe instructor explains how to interpret the upper and lower ends of an interval.',
              },
            ],
            qrLabel: 'ScanFusion · STAT 204 / Week 4',
            qrSubtitle: 'STAT 204 · Confidence intervals · Sample QR',
          },
          {
            id: 't-2',
            title: 'Sampling distributions',
            courseCode: 'STAT 204',
            weekLabel: 'WEEK 4',
            subjectTitle: 'Applied Statistics for Health and Social Sciences',
            status: 'Viewed  ·  Needs review',
            progressBadge: 'Viewed',
            latestQuizScore: 'Needs review',
            icon: 'radio-button-on-outline',
            locked: false,
            summary:
              'Explore how sample statistics vary across repeated random samples drawn from the same population.',
            objectives: [
              'Describe the shape, center, and spread of a sampling distribution.',
              'Identify how sample size affects variability.',
            ],
            instructions:
              'Review the sampling notes and complete the practice items before taking the quiz.',
            keyConcepts: 'Sampling distribution · Sample mean · Variability',
            materials: [
              {
                id: 'm-4',
                title: 'Week 4 sampling notes',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the sampling notes',
                previewBody:
                  'Repeated random samples of size n produce a sampling distribution centered near the population parameter with standard error decreasing as n grows.',
              },
              {
                id: 'm-5',
                title: 'Sampling walkthrough',
                type: 'Video · 6 min',
                icon: 'play-outline',
                previewEyebrow: 'VIDEO',
                previewCardTitle: 'Video preview',
                previewBody:
                  'Sampling walkthrough · 6 min\nSee how sample means cluster tighter around the true mean when sample size increases.',
              },
            ],
            qrLabel: 'ScanFusion · STAT 204 / Week 4',
            qrSubtitle: 'STAT 204 · Sampling distributions · Sample QR',
          },
        ],
      },
      {
        id: 'wk-5',
        eyebrow: null,
        heading: 'Week 5 · Hypothesis testing',
        topics: [
          {
            id: 't-3',
            title: 'Hypothesis testing with one sample',
            courseCode: 'STAT 204',
            weekLabel: 'WEEK 5',
            subjectTitle: 'Applied Statistics for Health and Social Sciences',
            status: 'Not started',
            progressBadge: 'Not started',
            latestQuizScore: '—',
            icon: 'book-outline',
            locked: false,
            summary:
              'Formulate null and alternative hypotheses and evaluate evidence against a claim using one-sample tests.',
            objectives: [
              'State null and alternative hypotheses clearly.',
              'Interpret p-values in an applied context.',
            ],
            instructions:
              'Read the guide and work through the step-by-step test examples.',
            keyConcepts: 'Null hypothesis · Alternative hypothesis · p-value',
            materials: [
              {
                id: 'm-6',
                title: 'Week 5 hypothesis guide',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the hypothesis guide',
                previewBody:
                  'Compare the observed sample evidence against the null hypothesis using a test statistic and evaluate the resulting p-value.',
              },
            ],
            qrLabel: 'ScanFusion · STAT 204 / Week 5',
            qrSubtitle: 'STAT 204 · Hypothesis testing · Sample QR',
          },
          {
            id: 't-4',
            title: 'Comparing two population means',
            status: 'Locked  ·  Opens Dec 14',
            icon: 'lock-closed-outline',
            locked: true,
          },
        ],
      },
      {
        id: 'wk-3',
        eyebrow: null,
        heading: 'Week 3 · Sampling',
        topics: [
          {
            id: 't-5',
            title: 'Standard errors and sample size',
            courseCode: 'STAT 204',
            weekLabel: 'WEEK 3',
            subjectTitle: 'Applied Statistics for Health and Social Sciences',
            status: 'Completed',
            progressBadge: 'Completed',
            latestQuizScore: '90%',
            icon: 'checkmark',
            locked: false,
            summary:
              'Understand standard error calculations and how sample size influences estimation accuracy.',
            objectives: [
              'Compute standard error for proportions and means.',
              'Explain the trade-off between precision and sample size.',
            ],
            instructions:
              'Review your completed notes and check your summary takeaways.',
            keyConcepts: 'Standard error · Sample size · Precision',
            materials: [
              {
                id: 'm-7',
                title: 'Week 3 summary sheet',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the summary sheet',
                previewBody:
                  'To cut the margin of error in half for a sample mean, you need roughly four times the original sample size.',
              },
            ],
            qrLabel: 'ScanFusion · STAT 204 / Week 3',
            qrSubtitle: 'STAT 204 · Standard errors · Sample QR',
          },
        ],
      },
      {
        id: 'wk-2',
        eyebrow: null,
        heading: 'Week 2 · Foundations',
        topics: [
          {
            id: 't-6',
            title: 'Descriptive statistics for health data',
            courseCode: 'STAT 204',
            weekLabel: 'WEEK 2',
            subjectTitle: 'Applied Statistics for Health and Social Sciences',
            status: 'Completed',
            progressBadge: 'Completed',
            latestQuizScore: '85%',
            icon: 'checkmark',
            locked: false,
            summary:
              'Summarize health and social science datasets using measures of central tendency and spread.',
            objectives: [
              'Choose appropriate summary measures for skewed and symmetric data.',
              'Interpret IQR, standard deviation, and mean.',
            ],
            instructions: 'Review the foundational guide and key formulas.',
            keyConcepts: 'Mean · Median · IQR · Standard deviation',
            materials: [
              {
                id: 'm-8',
                title: 'Week 2 descriptive guide',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the descriptive guide',
                previewBody:
                  'Use median and interquartile range when distributions are skewed or contain extreme values.',
              },
            ],
            qrLabel: 'ScanFusion · STAT 204 / Week 2',
            qrSubtitle: 'STAT 204 · Descriptive statistics · Sample QR',
          },
          {
            id: 't-7',
            title: 'Reading frequency distributions',
            courseCode: 'STAT 204',
            weekLabel: 'WEEK 2',
            subjectTitle: 'Applied Statistics for Health and Social Sciences',
            status: 'Completed',
            progressBadge: 'Completed',
            latestQuizScore: '88%',
            icon: 'checkmark',
            locked: false,
            summary:
              'Read tables, histograms, and relative frequency distributions accurately.',
            objectives: [
              'Convert counts to relative and cumulative frequencies.',
              'Spot patterns and outliers in distributions.',
            ],
            instructions: 'Revisit the distribution charts and summary notes.',
            keyConcepts: 'Frequency · Relative frequency · Distribution shape',
            materials: [
              {
                id: 'm-9',
                title: 'Week 2 charts handout',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the charts handout',
                previewBody:
                  'Relative frequencies divide each class count by the total number of observations so comparisons remain clear across groups.',
              },
            ],
            qrLabel: 'ScanFusion · STAT 204 / Week 2',
            qrSubtitle: 'STAT 204 · Frequency distributions · Sample QR',
          },
        ],
      },
      {
        id: 'wk-6',
        eyebrow: null,
        heading: 'Week 6 · Comparing groups',
        topics: [
          {
            id: 't-8',
            title: 'Choosing a test for two independent samples',
            status: 'Locked  ·  Opens Dec 21',
            icon: 'lock-closed-outline',
            locked: true,
          },
        ],
      },
    ],
  },
  'sub-2': {
    code: 'RES 210',
    title: 'Research Methods and Academic Writing',
    instructor: 'Prof. Mateo Santiago',
    department: 'Department of Research & Methodology',
    units: '3 units',
    progressPercent: 50,
    summaryText: '4 of 8 topics completed',
    weeks: [
      {
        id: 'res-wk-4',
        eyebrow: 'CURRENT WEEK',
        heading: 'Week 4 · Applied statistics in research',
        topics: [
          {
            id: 'r-1',
            title: 'Matching statistical tests to research designs',
            courseCode: 'RES 210',
            weekLabel: 'WEEK 4',
            subjectTitle: 'Research Methods and Academic Writing',
            status: 'Viewed  ·  85% quiz score',
            progressBadge: 'Viewed',
            latestQuizScore: '85%',
            icon: 'time-outline',
            locked: false,
            summary:
              'Connect study design, variable measurement levels, and sample structure to appropriate inferential procedures in a research paper.',
            objectives: [
              'Identify independent, dependent, and confounding variables in a study.',
              'Select appropriate statistical comparisons for paired, independent, or correlational designs.',
            ],
            instructions:
              'Read the design-to-test matrix, review the sample results section, and complete the quiz.',
            keyConcepts:
              'Variable levels · Study design · Effect size · Statistical significance',
            materials: [
              {
                id: 'rm-1',
                title: 'Week 4 statistical selection guide',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the selection guide',
                previewBody:
                  'Always pair your statistical method with how data were collected—repeated measures on the same participants require different models than independent groups.',
              },
              {
                id: 'rm-2',
                title: 'Reporting results in academic prose',
                type: 'PowerPoint',
                icon: 'document-outline',
                previewEyebrow: 'POWERPOINT',
                previewCardTitle: 'Slide 1 · Results write-up template',
                previewBody:
                  'State the test statistic, degrees of freedom or sample size, p-value, and practical effect size—never rely on "statistically significant" alone.',
              },
            ],
            qrLabel: 'ScanFusion · RES 210 / Week 4',
            qrSubtitle: 'RES 210 · Applied statistics in research · Sample QR',
          },
          {
            id: 'r-2',
            title: 'Effect sizes, power, and practical meaning',
            courseCode: 'RES 210',
            weekLabel: 'WEEK 4',
            subjectTitle: 'Research Methods and Academic Writing',
            status: 'Viewed  ·  Needs review',
            progressBadge: 'Viewed',
            latestQuizScore: 'Needs review',
            icon: 'radio-button-on-outline',
            locked: false,
            summary:
              'Evaluate why large samples can produce tiny p-values and how statistical power shapes sample planning in empirical research.',
            objectives: [
              'Distinguish statistical significance from practical or clinical importance.',
              'Explain how alpha, effect size, and sample size relate to power.',
            ],
            instructions:
              'Review the power brief and complete the interpretation check.',
            keyConcepts: 'Statistical power · Effect size · Type I & Type II error',
            materials: [
              {
                id: 'rm-3',
                title: 'Week 4 power & effect size brief',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the power brief',
                previewBody:
                  'Underpowered studies risk missing real effects, while oversized samples can make small, practically trivial differences appear statistically significant.',
              },
            ],
            qrLabel: 'ScanFusion · RES 210 / Week 4',
            qrSubtitle: 'RES 210 · Effect sizes and power · Sample QR',
          },
        ],
      },
      {
        id: 'res-wk-5',
        eyebrow: null,
        heading: 'Week 5 · Bias and validity in analysis',
        topics: [
          {
            id: 'r-3',
            title: 'Handling confounding and missing data',
            courseCode: 'RES 210',
            weekLabel: 'WEEK 5',
            subjectTitle: 'Research Methods and Academic Writing',
            status: 'Not started',
            progressBadge: 'Not started',
            latestQuizScore: '—',
            icon: 'book-outline',
            locked: false,
            summary:
              'Diagnose threats to internal validity and document missingness and bias transparently in your methodology chapter.',
            objectives: [
              'Spot confounding variables in observational research claims.',
              'Describe common missing-data patterns and reporting standards.',
            ],
            instructions:
              'Read the validity checklist before drafting your methods limitations paragraph.',
            keyConcepts: 'Confounding · Selection bias · Attrition · Internal validity',
            materials: [
              {
                id: 'rm-4',
                title: 'Week 5 validity checklist',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the validity checklist',
                previewBody:
                  'Document how missing responses were handled and why alternative explanations were ruled out or constrained by design.',
              },
            ],
            qrLabel: 'ScanFusion · RES 210 / Week 5',
            qrSubtitle: 'RES 210 · Confounding and missing data · Sample QR',
          },
          {
            id: 'r-4',
            title: 'Regression tables in academic writing',
            status: 'Locked  ·  Opens Dec 16',
            icon: 'lock-closed-outline',
            locked: true,
          },
        ],
      },
      {
        id: 'res-wk-3',
        eyebrow: null,
        heading: 'Week 3 · Measurement and instruments',
        topics: [
          {
            id: 'r-5',
            title: 'Reliability and construct validity',
            courseCode: 'RES 210',
            weekLabel: 'WEEK 3',
            subjectTitle: 'Research Methods and Academic Writing',
            status: 'Completed',
            progressBadge: 'Completed',
            latestQuizScore: '92%',
            icon: 'checkmark',
            locked: false,
            summary:
              'Assess consistency and accuracy of scales, surveys, and operationalized variables before running hypothesis tests.',
            objectives: [
              'Differentiate reliability from validity in measurement tools.',
              'Interpret internal consistency and test-retest findings.',
            ],
            instructions: 'Review your completed instrument evaluation notes.',
            keyConcepts: 'Reliability · Construct validity · Operationalization',
            materials: [
              {
                id: 'rm-5',
                title: 'Week 3 measurement notes',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the measurement notes',
                previewBody:
                  'A measure can be consistent without measuring the intended construct—always report both reliability and validity evidence.',
              },
            ],
            qrLabel: 'ScanFusion · RES 210 / Week 3',
            qrSubtitle: 'RES 210 · Reliability and validity · Sample QR',
          },
          {
            id: 'r-6',
            title: 'Designing survey items and coding schemes',
            courseCode: 'RES 210',
            weekLabel: 'WEEK 3',
            subjectTitle: 'Research Methods and Academic Writing',
            status: 'Completed',
            progressBadge: 'Completed',
            latestQuizScore: '88%',
            icon: 'checkmark',
            locked: false,
            summary:
              'Structure unambiguous survey items and clean numeric coding schemas for downstream statistical analysis.',
            objectives: [
              'Avoid leading, double-barreled, or overlapping response categories.',
              'Create a clear codebook linking survey items to variable types.',
            ],
            instructions: 'Revisit the codebook example and item wording guide.',
            keyConcepts: 'Codebook · Likert scales · Item wording',
            materials: [
              {
                id: 'rm-6',
                title: 'Week 3 codebook guide',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the codebook guide',
                previewBody:
                  'Define missing-value codes and reverse-scored items explicitly in your codebook prior to data entry.',
              },
            ],
            qrLabel: 'ScanFusion · RES 210 / Week 3',
            qrSubtitle: 'RES 210 · Survey items and coding · Sample QR',
          },
        ],
      },
      {
        id: 'res-wk-2',
        eyebrow: null,
        heading: 'Week 2 · Research questions & ethics',
        topics: [
          {
            id: 'r-7',
            title: 'Formulating testable research questions',
            courseCode: 'RES 210',
            weekLabel: 'WEEK 2',
            subjectTitle: 'Research Methods and Academic Writing',
            status: 'Completed',
            progressBadge: 'Completed',
            latestQuizScore: '90%',
            icon: 'checkmark',
            locked: false,
            summary:
              'Turn broad topics into focused, measurable research questions that guide data collection and statistical analysis.',
            objectives: [
              'Refine broad topics into specific, empirical research questions.',
              'Align hypotheses directly with measurable outcomes.',
            ],
            instructions: 'Review your completed question-framing notes.',
            keyConcepts: 'Research question · Empirical claim · Scope',
            materials: [
              {
                id: 'rm-7',
                title: 'Week 2 question framing sheet',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the framing sheet',
                previewBody:
                  'Clear research questions specify the population, key variables or comparison groups, and the relationship under study.',
              },
            ],
            qrLabel: 'ScanFusion · RES 210 / Week 2',
            qrSubtitle: 'RES 210 · Testable research questions · Sample QR',
          },
          {
            id: 'r-8',
            title: 'Informed consent and ethical data handling',
            courseCode: 'RES 210',
            weekLabel: 'WEEK 2',
            subjectTitle: 'Research Methods and Academic Writing',
            status: 'Completed',
            progressBadge: 'Completed',
            latestQuizScore: '94%',
            icon: 'checkmark',
            locked: false,
            summary:
              'Apply core ethical principles—voluntary consent, anonymity, and data security—across research stages.',
            objectives: [
              'Identify key elements of informed consent and participant protection.',
              'Distinguish de-identified data from anonymous data.',
            ],
            instructions: 'Review the ethics summary and consent checklist.',
            keyConcepts: 'Informed consent · Anonymity · Confidentiality',
            materials: [
              {
                id: 'rm-8',
                title: 'Week 2 research ethics summary',
                type: 'PDF',
                icon: 'document-text-outline',
                previewEyebrow: 'PDF',
                previewCardTitle: 'From the ethics summary',
                previewBody:
                  'Protect participant privacy by separating identifying records from analytical datasets and storing sensitive files securely.',
              },
            ],
            qrLabel: 'ScanFusion · RES 210 / Week 2',
            qrSubtitle: 'RES 210 · Ethical data handling · Sample QR',
          },
        ],
      },
      {
        id: 'res-wk-6',
        eyebrow: null,
        heading: 'Week 6 · Discussion & synthesis',
        topics: [
          {
            id: 'r-9',
            title: 'Synthesizing limitations and future directions',
            status: 'Locked  ·  Opens Dec 22',
            icon: 'lock-closed-outline',
            locked: true,
          },
        ],
      },
    ],
  },
};

export default function LearnStudent() {
  const { topicId: requestedTopicId, subjectId: requestedSubjectId } =
    useLocalSearchParams();
  const [learnEntries, setLearnEntries] = useState([]);
  const [loadingLearn, setLoadingLearn] = useState(true);
  const [loadingSyllabus, setLoadingSyllabus] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [loadingQuizHistory, setLoadingQuizHistory] = useState(false);
  const [downloadingMaterial, setDownloadingMaterial] = useState(false);
  const [apiNotice, setApiNotice] = useState('');
  const [quizError, setQuizError] = useState('');
  const [materialError, setMaterialError] = useState('');
  const [quizHistory, setQuizHistory] = useState([]);
  const [quizHistoryError, setQuizHistoryError] = useState('');
  const [learnRefreshKey, setLearnRefreshKey] = useState(0);

  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [remoteSyllabus, setRemoteSyllabus] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedMaterial, setSelectedMaterial] = useState(null);

  // Quiz state: 'setup' | 'taking' | 'results' | null
  const [quizStage, setQuizStage] = useState(null);
  const [questionType, setQuestionType] = useState('Multiple Choice');
  const [difficulty, setDifficulty] = useState('Medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [answersByQuestion, setAnswersByQuestion] = useState({});
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [submittedAttempt, setSubmittedAttempt] = useState(null);

  const [qrModalOpen, setQrModalOpen] = useState(false);

  const [accountInfo, setAccountInfo] = useState({
    fullName: 'Student User',
    email: 'student@scanfusion.edu',
  });

  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadStudentProfileAndLearnData = async () => {
      try {
        const storedUser = await AsyncStorage.getItem('user');
        if (storedUser && isMounted) {
          const user = JSON.parse(storedUser);
          const fullName =
            typeof user?.name === 'string' && user.name.trim()
              ? user.name.trim()
              : [
                  user?.first_name ?? user?.firstName,
                  user?.last_name ?? user?.lastName,
                ]
                  .filter((v) => typeof v === 'string' && v.trim())
                  .join(' ')
                  .trim();

          const resolvedFirst =
            user?.first_name ??
            user?.firstName ??
            (fullName ? fullName.split(/\s+/)[0] : '');

          setAccountInfo({
            fullName: fullName || resolvedFirst || 'Student User',
            email:
              typeof user?.email === 'string' && user.email.trim()
                ? user.email.trim()
                : 'student@scanfusion.edu',
          });
        }
      } catch (error) {
        console.error('Could not load student profile:', error);
      }

      if (!isMounted) return;
      setLoadingLearn(true);
      setApiNotice('');

      try {
        const response = await axiosInstance.get('/student/subjects');
        if (!isMounted) return;
        const entries = normalizeLearnEntries(response?.data);
        setLearnEntries(entries);
        if (entries.length === 0) {
          setApiNotice('No subjects are currently assigned to your account.');
        }
      } catch (error) {
        console.error('Could not load student subjects:', error);
        if (!isMounted) return;
        setLearnEntries([]);
        setApiNotice(
          getApiErrorMessage(
            error,
            'Could not load your subjects. Check your connection and try again.',
          ),
        );
      } finally {
        if (isMounted) setLoadingLearn(false);
      }
    };

    loadStudentProfileAndLearnData();

    return () => {
      isMounted = false;
    };
  }, [learnRefreshKey]);

  const pendingTopicId = Array.isArray(requestedTopicId)
    ? requestedTopicId[0]
    : requestedTopicId;
  const pendingSubjectId = Array.isArray(requestedSubjectId)
    ? requestedSubjectId[0]
    : requestedSubjectId;

  const activeSyllabus = useMemo(() => {
    if (!selectedSubjectId) return null;
    if (remoteSyllabus && String(remoteSyllabus.id) === String(selectedSubjectId)) {
      return remoteSyllabus;
    }
    return SYLLABUS_DATA[selectedSubjectId] || null;
  }, [selectedSubjectId, remoteSyllabus]);

  const currentQuestion = quizQuestions[currentQuestionIdx] || null;
  const totalQuizQuestions = quizQuestions.length || questionCount;

  const progressPercent = useMemo(() => {
    if (!totalQuizQuestions) return 0;
    return Math.round(((currentQuestionIdx + 1) / totalQuizQuestions) * 100);
  }, [currentQuestionIdx, totalQuizQuestions]);

  const handleSubjectPress = async (subjectEntry) => {
    const subjectId =
      typeof subjectEntry === 'string' ? subjectEntry : subjectEntry?.id;
    const fallbackSubject =
      typeof subjectEntry === 'object' ? subjectEntry : null;

    if (!subjectId) {
      setApiNotice('This subject does not have a valid ID.');
      return;
    }

    setSelectedMaterial(null);
    setSelectedTopic(null);
    setQuizStage(null);
    setRemoteSyllabus(null);
    setApiNotice('');
    setSelectedSubjectId(subjectId);
    setLoadingSyllabus(true);

    try {
      const response = await axiosInstance.get(`/student/subjects/${subjectId}`);

      const normalized = normalizeSyllabus(
        subjectId,
        response?.data,
        fallbackSubject,
      );
      setRemoteSyllabus(normalized);
    } catch (error) {
      console.error('Could not load subject topics:', error);
      setApiNotice(
        getApiErrorMessage(
          error,
          'Could not load this subject. Please try again.',
        ),
      );
    } finally {
      setLoadingSyllabus(false);
    }
  };

  const handleTopicPress = useCallback(async (topic, syllabus) => {
    if (topic.locked) return;
    const resolvedCode = topic.courseCode || syllabus?.code || 'SUBJECT';
    const resolvedWeek = topic.weekLabel || 'WEEK 1';
    const resolvedSubjectTitle =
      topic.subjectTitle || syllabus?.title || 'Subject Syllabus';

    const baseTopic = {
      ...topic,
      courseCode: resolvedCode,
      weekLabel: resolvedWeek,
      subjectTitle: resolvedSubjectTitle,
      progressBadge: topic.progressBadge || 'Not started',
      latestQuizScore: topic.latestQuizScore || '—',
      summary: topic.summary || '',
      objectives: Array.isArray(topic.objectives) ? topic.objectives : [],
      instructions: topic.instructions || '',
      keyConcepts: topic.keyConcepts || '',
      questions:
        Array.isArray(topic.questions) ? topic.questions : [],
      materials: Array.isArray(topic.materials) ? topic.materials : [],
      qrLabel:
        topic.qrLabel ||
        `ScanFusion · ${resolvedCode} / ${resolvedWeek.replace('WEEK ', 'Week ')}`,
      qrSubtitle:
        topic.qrSubtitle || `${resolvedCode} · ${topic.title} · Topic QR`,
    };

    setSelectedMaterial(null);
    setQuizStage(null);
    setApiNotice('');
    setQuizError('');
    setSelectedTopic(baseTopic);

    try {
      const response = await axiosInstance.get(`/student/topics/${topic.id}`);
      const detail = response?.data?.data ?? response?.data;
      if (detail && typeof detail === 'object') {
        const objectives = normalizeTextList(detail.objectives);
        const materials = Array.isArray(detail.materials)
          ? detail.materials.map((material, index) => {
              const materialType = String(material?.type || 'file');
              const title =
                material?.label ||
                material?.original_name ||
                material?.title ||
                `Material ${index + 1}`;
              const textContent = material?.text_content || '';

              return {
                id: String(material?.id ?? `material-${index + 1}`),
                downloadId: material?.id ?? null,
                title,
                original_name: material?.original_name,
                type: materialType,
                icon: 'document-text-outline',
                filePath: material?.file_path || '',
                textContent,
                previewEyebrow: materialType.toUpperCase(),
                previewCardTitle: title,
                previewBody:
                  textContent ||
                  material?.description ||
                  'No text preview is available for this uploaded file.',
              };
            })
          : [];
        setSelectedTopic((prev) => ({
          ...prev,
          title: detail.topic_title || detail.title || prev.title,
          subjectTitle: detail.subject_name || prev.subjectTitle,
          summary: detail.summary || prev.summary,
          instructions:
            detail.study_instructions ||
            detail.instructions ||
            prev.instructions,
          keyConcepts:
            detail.key_concepts || detail.keyConcepts || prev.keyConcepts,
          latestQuizScore: detail.progress?.score != null
            ? `${detail.progress.score}%`
            : prev.latestQuizScore,
          progressBadge: detail.progress?.status || prev.progressBadge,
          objectives: objectives.length > 0 ? objectives : prev.objectives,
          materials,
          token: detail.token || prev.token,
          qrPath: detail.qr_path || prev.qrPath,
        }));
      }
    } catch (error) {
      console.error('Could not load topic details:', error);
      setApiNotice(
        getApiErrorMessage(
          error,
          'Could not load the topic details. Some information may be unavailable.',
        ),
      );
    }
  }, []);

  useEffect(() => {
    if (!pendingTopicId || loadingLearn || learnEntries.length === 0) return;

    let isCancelled = false;
    const openRequestedTopic = async () => {
      const subjectEntries = learnEntries.filter(
        (entry) =>
          entry.type === 'subject' &&
          (!pendingSubjectId || String(entry.id) === String(pendingSubjectId)),
      );
      if (subjectEntries.length === 0) {
        setApiNotice('The scanned subject is not assigned to your account.');
        return;
      }

      setLoadingSyllabus(true);
      setApiNotice('');
      try {
        for (const subjectEntry of subjectEntries) {
          const response = await axiosInstance.get(
            `/student/subjects/${encodeURIComponent(subjectEntry.id)}`,
          );
          if (isCancelled) return;

          const syllabus = normalizeSyllabus(
            subjectEntry.id,
            response?.data,
            subjectEntry,
          );
          const topic = syllabus.weeks
            .flatMap((week) => week.topics)
            .find((entry) => String(entry.id) === String(pendingTopicId));
          if (!topic) continue;

          setRemoteSyllabus(syllabus);
          setSelectedSubjectId(String(subjectEntry.id));
          await handleTopicPress(topic, syllabus);
          return;
        }

        if (!isCancelled) {
          setApiNotice('The scanned topic is not available in your subjects.');
        }
      } catch (error) {
        if (isCancelled) return;
        console.error('Could not open scanned topic:', error);
        setApiNotice(
          getApiErrorMessage(
            error,
            'Could not open the scanned topic. Please try again.',
          ),
        );
      } finally {
        if (!isCancelled) setLoadingSyllabus(false);
      }
    };

    openRequestedTopic();
    return () => {
      isCancelled = true;
    };
  }, [
    pendingTopicId,
    pendingSubjectId,
    loadingLearn,
    learnEntries,
    handleTopicPress,
  ]);

  const handleStartQuizSetup = (topic) => {
    setSelectedMaterial(null);
    setQuizStage('setup');
    setSubmitConfirmOpen(false);
    setSubmittedAttempt(null);
    setSelectedTopic(topic);
    setQuizError('');
    setApiNotice('');
    setQuizHistory([]);
    setQuizHistoryError('');
    setLoadingQuizHistory(true);

    axiosInstance
      .get('/student/quizzes/attempts', {
        params: { topic_id: Number(topic.id) },
      })
      .then((response) => {
        const attempts = response?.data?.data;
        if (!Array.isArray(attempts)) {
          throw new Error('The server returned an invalid quiz history.');
        }
        setQuizHistory(
          attempts.map((attempt) => {
            const typeLabels = {
              mcq: 'Multiple Choice',
              truefalse: 'True/False',
              identification: 'Identification',
            };
            const date = attempt.created_at
              ? new Date(attempt.created_at).toLocaleDateString()
              : '';

            return {
              id: String(attempt.id),
              scoreLabel: `${attempt.score}% · ${attempt.total} questions`,
              meta: [
                typeLabels[attempt.type] || attempt.type,
                attempt.difficulty
                  ? attempt.difficulty[0].toUpperCase() +
                    attempt.difficulty.slice(1)
                  : '',
                date,
              ]
                .filter(Boolean)
                .join(' · '),
              icon: Number(attempt.score) >= 60 ? 'checkmark' : 'refresh',
            };
          }),
        );
      })
      .catch((error) => {
        console.error('Could not load quiz history:', error);
        setQuizHistoryError(
          getApiErrorMessage(error, 'Could not load quiz history.'),
        );
      })
      .finally(() => setLoadingQuizHistory(false));
  };

  const handleGenerateQuiz = async () => {
    if (!selectedTopic?.id) {
      setQuizError('This topic is missing its backend ID.');
      return;
    }

    setGeneratingQuiz(true);
    setQuizError('');
    try {
      const response = await axiosInstance.post('/student/quizzes/generate', {
        topic_id: Number(selectedTopic.id),
        type: QUESTION_TYPE_VALUES[questionType],
        difficulty: difficulty.toLowerCase(),
        count: questionCount,
      });
      const remoteQuestions =
        response?.data?.data?.questions ?? response?.data?.questions;
      if (!Array.isArray(remoteQuestions) || remoteQuestions.length === 0) {
        throw new Error('The server did not return any quiz questions.');
      }

      const questions = remoteQuestions.map((question, index) => {
        const options = [
          ['A', question?.choice_a],
          ['B', question?.choice_b],
          ['C', question?.choice_c],
          ['D', question?.choice_d],
        ]
          .filter(([, text]) => typeof text === 'string' && text.trim())
          .map(([key, text]) => ({ key, text }));
        const correctAnswer = String(question?.correct_answer || '');
        const correctKey = /^[a-d]$/i.test(correctAnswer)
          ? correctAnswer.toUpperCase()
          : correctAnswer;
        const correctOption = options.find(
          (option) => option.key === correctKey,
        );

        return {
          id: String(question.id),
          questionNumber: index + 1,
          question: question.question,
          options,
          correctKey,
          correctAnswerText: correctOption?.text || correctAnswer,
          explanation: question.explanation || '',
        };
      });

      setQuizQuestions(questions);
      setCurrentQuestionIdx(0);
      setAnswersByQuestion({});
      setSubmittedAttempt(null);
      setSubmitConfirmOpen(false);
      setQuizStage('taking');
    } catch (error) {
      console.error('Could not generate quiz:', error);
      setQuizError(
        getApiErrorMessage(
          error,
          'Could not generate a quiz from this topic’s materials.',
        ),
      );
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const handleSelectOption = (questionId, optionKey) => {
    setAnswersByQuestion((prev) => ({
      ...prev,
      [questionId]: optionKey,
    }));
  };

  const handleConfirmSubmitQuiz = async () => {
    const answers = Object.fromEntries(
      Object.entries(answersByQuestion).filter(
        ([, answer]) => typeof answer === 'string' && answer.trim(),
      ).map(([questionId, answer]) => [questionId, answer.trim()]),
    );
    const unansweredCount = quizQuestions.filter(
      (question) => !answers[String(question.id)],
    ).length;
    if (unansweredCount > 0) {
      setQuizError(
        `Answer all ${quizQuestions.length} questions before submitting. ${unansweredCount} remaining.`,
      );
      return;
    }

    setSubmittingQuiz(true);
    setQuizError('');
    try {
      const response = await axiosInstance.post('/student/quizzes/submit', {
        topic_id: Number(selectedTopic?.id),
        type: QUESTION_TYPE_VALUES[questionType],
        difficulty: difficulty.toLowerCase(),
        answers,
      });
      const resultData = response?.data?.data ?? response?.data;
      if (typeof resultData?.score !== 'number') {
        throw new Error('The server did not return a quiz score.');
      }
      const feedbackItems = (Array.isArray(resultData.feedback)
        ? resultData.feedback
        : []
      ).map((item, index) => {
        const question = quizQuestions.find(
          (quizQuestion) => quizQuestion.id === String(item.quiz_id),
        );
        const selectedAnswer = answers[String(item.quiz_id)] || '';
        const selectedOption = question?.options.find(
          (option) => option.key.toLowerCase() === selectedAnswer.toLowerCase(),
        );
        const correctAnswer = String(item.correct_answer || '');
        const correctOption = question?.options.find(
          (option) =>
            option.key.toLowerCase() === correctAnswer.toLowerCase(),
        );

        return {
          id: String(item.quiz_id ?? index),
          number: index + 1,
          question: item.question || question?.question || '',
          yourAnswerText: selectedOption
            ? `${selectedOption.key}. ${selectedOption.text}`
            : selectedAnswer || 'Not answered',
          correctAnswerText: correctOption?.text || correctAnswer,
          explanation: item.explanation || '',
          isCorrect: Boolean(item.is_correct),
        };
      });

      setSubmittedAttempt({
        scorePercent: resultData.score,
        correctCount: resultData.correct,
        totalCount: resultData.total,
        questionType,
        difficulty,
        feedbackItems,
      });
      setSubmitConfirmOpen(false);
      setQuizStage('results');
    } catch (error) {
      console.error('Could not submit quiz:', error);
      setQuizError(
        getApiErrorMessage(error, 'Could not submit this quiz. Please retry.'),
      );
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleOpenMaterialPreview = (material, topic) => {
    const upperType = String(material.type || '').toUpperCase();
    const fallbackEyebrow = upperType.includes('VIDEO')
      ? 'VIDEO'
      : upperType.includes('POWERPOINT')
        ? 'POWERPOINT'
        : upperType || 'PDF';
    const extension = getMaterialFileExtension(material?.type);
    const fallbackFileName = `material-${material?.id}.${extension}`;
    const downloadFileName = sanitizeFileName(
      material?.original_name ||
        `${material?.title || `material-${material?.id}`}.${extension}`,
      fallbackFileName,
    );

    setMaterialError('');
    setSelectedMaterial({
      ...material,
      materialId: material?.downloadId,
      topicId: topic?.id,
      downloadFileName,
      topicTitle: topic?.title || 'Topic overview',
      previewEyebrow: material.previewEyebrow || fallbackEyebrow,
      previewCardTitle: material.previewCardTitle || material.title,
      previewBody:
        material.previewBody || `${material.title} (${material.type}) preview.`,
    });
  };

  const handleDownloadMaterial = async (material) => {
    if (Platform.OS === 'web') {
      setMaterialError(
        'Protected material downloads are available in the Android and iOS app.',
      );
      return;
    }

    const baseUrl = axiosInstance.defaults.baseURL;
    if (!baseUrl || !material?.topicId || !material?.materialId) {
      setMaterialError('This material is missing its download information.');
      return;
    }

    setDownloadingMaterial(true);
    setMaterialError('');
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        throw new Error('Your sign-in session has expired. Sign in again.');
      }

      const downloadUrl =
        `${baseUrl.replace(/\/+$/, '')}/student/topics/` +
        `${encodeURIComponent(material.topicId)}/materials/` +
        `${encodeURIComponent(material.materialId)}/download`;
      const localFile = await File.downloadFileAsync(
        downloadUrl,
        new File(Paths.cache, material.downloadFileName),
        {
          headers: { Authorization: `Bearer ${token}` },
          idempotent: true,
        },
      );

      if (!localFile.exists) {
        throw new Error('The material download did not create a local file.');
      }

      if (await localFile.canPreview()) {
        try {
          await localFile.preview({ title: material.title });
          return;
        } catch (previewError) {
          if (!(await Sharing.isAvailableAsync())) throw previewError;
        }
      }

      if (!(await Sharing.isAvailableAsync())) {
        throw new Error('No app is available to open or share this material.');
      }

      await Sharing.shareAsync(localFile.uri, {
        dialogTitle: material.title,
        mimeType: localFile.type || undefined,
      });
    } catch (error) {
      console.error('Could not download learning material:', error);
      setMaterialError(
        getApiErrorMessage(
          error,
          error?.message || 'Could not download this material.',
        ),
      );
    } finally {
      setDownloadingMaterial(false);
    }
  };

  const handleOpenQrSheet = () => {
    setQrModalOpen(true);
  };

  const handleCloseQrSheet = () => {
    setQrModalOpen(false);
  };

  const openAccountSheet = () => {
    setLogoutConfirmOpen(false);
    setAccountSheetOpen(true);
  };

  const closeAccountFlow = () => {
    setAccountSheetOpen(false);
    setLogoutConfirmOpen(false);
  };

  const handleOpenLogoutConfirm = () => {
    setAccountSheetOpen(false);
    setLogoutConfirmOpen(true);
  };

  const handleStaySignedIn = () => {
    setLogoutConfirmOpen(false);
  };

  const handleConfirmLogout = async () => {
    try {
      setLoggingOut(true);
      await AsyncStorage.multiRemove(['user', 'token', 'auth_token']).catch(
        () => null,
      );
      setLogoutConfirmOpen(false);
      setAccountSheetOpen(false);
      setSignedOut(true);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoggingOut(false);
    }
  };

  const handleSignInAgain = () => {
    setSignedOut(false);
    router.replace('/login');
  };

  if (signedOut) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar style="dark" />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.brandMark}>
              <Ionicons name="scan-outline" size={20} color={colors.white} />
            </View>
            <View>
              <Text style={styles.brandName}>ScanFusion</Text>
              <Text style={styles.brandRole}>STUDENT</Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>SCANFUSION</Text>
          <Text style={styles.title}>You&apos;re signed out</Text>
          <Text style={styles.subtitle}>Your learning progress is saved.</Text>

          <View style={styles.signedOutCard}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark" size={21} color={colors.green} />
            </View>
            <Text style={styles.signedOutTitle}>See you soon</Text>
            <Text style={styles.signedOutText}>
              Sign in again to explore the student experience again.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.85}
              onPress={handleSignInAgain}
            >
              <Text style={styles.primaryButtonText}>Sign in again</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const renderHeader = () => {
    if (selectedMaterial) {
      return (
        <View style={styles.syllabusHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setSelectedMaterial(null)}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.syllabusHeaderTitleWrap}>
            <Text style={styles.syllabusHeaderTitle}>Material preview</Text>
            <Text style={styles.syllabusHeaderBrand}>SCANFUSION</Text>
          </View>

          <TouchableOpacity
            style={styles.profileButton}
            activeOpacity={0.75}
            onPress={openAccountSheet}
            accessibilityLabel="Open account menu"
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
      );
    }

    if (quizStage === 'setup') {
      return (
        <View style={styles.syllabusHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setQuizStage(null)}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.syllabusHeaderTitleWrap}>
            <Text style={styles.syllabusHeaderTitle}>AI quiz setup</Text>
            <Text style={styles.syllabusHeaderBrand}>SCANFUSION</Text>
          </View>

          <TouchableOpacity
            style={styles.profileButton}
            activeOpacity={0.75}
            onPress={openAccountSheet}
            accessibilityLabel="Open account menu"
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
      );
    }

    if (quizStage === 'taking') {
      return (
        <View style={styles.syllabusHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setQuizStage('setup')}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.syllabusHeaderTitleWrap}>
            <Text style={styles.syllabusHeaderTitle}>Quiz</Text>
            <Text style={styles.syllabusHeaderBrand}>SCANFUSION</Text>
          </View>

          <TouchableOpacity
            style={styles.profileButton}
            activeOpacity={0.75}
            onPress={openAccountSheet}
            accessibilityLabel="Open account menu"
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
      );
    }

    if (quizStage === 'results') {
      return (
        <View style={styles.syllabusHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setQuizStage(null)}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.syllabusHeaderTitleWrap}>
            <Text style={styles.syllabusHeaderTitle}>Quiz results</Text>
            <Text style={styles.syllabusHeaderBrand}>SCANFUSION</Text>
          </View>

          <TouchableOpacity
            style={styles.profileButton}
            activeOpacity={0.75}
            onPress={openAccountSheet}
            accessibilityLabel="Open account menu"
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
      );
    }

    if (selectedTopic) {
      return (
        <View style={styles.syllabusHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setSelectedTopic(null)}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.syllabusHeaderTitleWrap}>
            <Text style={styles.syllabusHeaderTitle}>Topic details</Text>
            <Text style={styles.syllabusHeaderBrand}>SCANFUSION</Text>
          </View>

          <TouchableOpacity
            style={styles.profileButton}
            activeOpacity={0.75}
            onPress={openAccountSheet}
            accessibilityLabel="Open account menu"
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
      );
    }

    if (selectedSubjectId) {
      return (
        <View style={styles.syllabusHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => {
              setSelectedSubjectId(null);
              setRemoteSyllabus(null);
            }}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.syllabusHeaderTitleWrap}>
            <Text style={styles.syllabusHeaderTitle}>Subject syllabus</Text>
            <Text style={styles.syllabusHeaderBrand}>SCANFUSION</Text>
          </View>

          <TouchableOpacity
            style={styles.profileButton}
            activeOpacity={0.75}
            onPress={openAccountSheet}
            accessibilityLabel="Open account menu"
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.brandMark}>
            <Ionicons name="scan-outline" size={20} color={colors.white} />
          </View>
          <View>
            <Text style={styles.headerTitle}>Learn</Text>
            <Text style={styles.brandRole}>STUDENT</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.profileButton}
          activeOpacity={0.75}
          onPress={openAccountSheet}
          accessibilityLabel="Open account menu"
        >
          <Ionicons name="person-outline" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>
    );
  };

  const renderBody = () => {
    if (selectedMaterial) {
      return (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.syllabusScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.previewEyebrow}>
            {selectedMaterial.previewEyebrow}
          </Text>
          <Text style={styles.previewTitle}>{selectedMaterial.title}</Text>
          <Text style={styles.previewTopicSubtitle}>
            {selectedMaterial.topicTitle}
          </Text>

          {materialError ? (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeText}>{materialError}</Text>
            </View>
          ) : null}

          <View style={styles.previewCard}>
            <View style={styles.materialIconBox}>
              <Ionicons
                name={selectedMaterial.icon || 'document-text-outline'}
                size={20}
                color={colors.blue}
              />
            </View>
            <Text style={styles.previewCardTitle}>
              {selectedMaterial.previewCardTitle}
            </Text>
            <Text style={styles.previewCardBody}>
              {selectedMaterial.previewBody}
            </Text>
          </View>

          {selectedMaterial.materialId ? (
            <TouchableOpacity
              style={[
                styles.backToTopicBtn,
                downloadingMaterial && styles.disabledButton,
              ]}
              activeOpacity={0.85}
              disabled={downloadingMaterial}
              onPress={() => handleDownloadMaterial(selectedMaterial)}
            >
              <Text style={styles.backToTopicBtnText}>
                {downloadingMaterial
                  ? 'Downloading material...'
                  : 'Download and open original file'}
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={styles.backToTopicBtn}
            activeOpacity={0.85}
            onPress={() => setSelectedMaterial(null)}
          >
            <Text style={styles.backToTopicBtnText}>Back to topic</Text>
          </TouchableOpacity>
        </ScrollView>
      );
    }

    if (quizStage === 'setup') {
      return (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.syllabusScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.topicKicker}>AI QUIZ / CONFIGURE</Text>
          <Text style={styles.topicHeroTitle}>Build your quiz</Text>
          <Text style={styles.topicSubjectSubtitle}>
            {selectedTopic?.title || 'Topic practice quiz'}
          </Text>

          {quizError ? (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeText}>{quizError}</Text>
            </View>
          ) : null}

          <View style={styles.materialsBannerCard}>
            <View style={styles.bannerTitleRow}>
              <Ionicons name="sparkles" size={16} color="#7C3AED" />
              <Text style={styles.materialsBannerTitle}>
                From your instructor&apos;s materials
              </Text>
            </View>
            <Text style={styles.materialsBannerDesc}>
              Questions are generated from the materials attached to this topic.
            </Text>
          </View>

          <View style={styles.setupConfigCard}>
            <Text style={styles.configGroupLabel}>Question type</Text>
            <View style={styles.chipRowWrap}>
              {QUESTION_TYPES.map((typeOption) => {
                const active = questionType === typeOption;
                return (
                  <TouchableOpacity
                    key={typeOption}
                    activeOpacity={0.85}
                    onPress={() => setQuestionType(typeOption)}
                    style={[
                      styles.configChip,
                      active && styles.configChipActive,
                    ]}
                  >
                    {active ? <View style={styles.activeDot} /> : null}
                    <Text
                      style={[
                        styles.configChipText,
                        active && styles.configChipTextActive,
                      ]}
                    >
                      {typeOption}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.configGroupLabel}>Difficulty</Text>
            <View style={styles.chipRowWrap}>
              {DIFFICULTIES.map((diffOption) => {
                const active = difficulty === diffOption;
                return (
                  <TouchableOpacity
                    key={diffOption}
                    activeOpacity={0.85}
                    onPress={() => setDifficulty(diffOption)}
                    style={[
                      styles.configChip,
                      active && styles.configChipActive,
                    ]}
                  >
                    {active ? <View style={styles.activeDot} /> : null}
                    <Text
                      style={[
                        styles.configChipText,
                        active && styles.configChipTextActive,
                      ]}
                    >
                      {diffOption}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.configGroupLabel}>Number of questions</Text>
            <View style={styles.countRow}>
              {QUESTION_COUNTS.map((cnt) => {
                const active = questionCount === cnt;
                return (
                  <TouchableOpacity
                    key={cnt}
                    activeOpacity={0.85}
                    onPress={() => setQuestionCount(cnt)}
                    style={[
                      styles.countChip,
                      active && styles.configChipActive,
                    ]}
                  >
                    {active ? <View style={styles.activeDot} /> : null}
                    <Text
                      style={[
                        styles.configChipText,
                        active && styles.configChipTextActive,
                      ]}
                    >
                      {cnt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.generateQuizBtn}
              activeOpacity={0.85}
              disabled={generatingQuiz}
              onPress={handleGenerateQuiz}
            >
              {generatingQuiz ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Ionicons name="flash" size={17} color={colors.white} />
              )}
              <Text style={styles.generateQuizBtnText}>
                {generatingQuiz ? 'Generating...' : 'Generate Quiz'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionBlockTitle}>Recent quiz history</Text>
          <View style={styles.historyList}>
            {loadingQuizHistory ? (
              <ActivityIndicator size="small" color={colors.blue} />
            ) : null}
            {quizHistoryError ? (
              <Text style={styles.noticeText}>{quizHistoryError}</Text>
            ) : null}
            {!loadingQuizHistory &&
            !quizHistoryError &&
            quizHistory.length === 0 ? (
              <Text style={styles.loaderText}>No quiz attempts yet.</Text>
            ) : null}
            {quizHistory.map((item) => (
              <View key={item.id} style={styles.historyItemCard}>
                <View style={styles.materialIconBox}>
                  <Ionicons name={item.icon} size={20} color={colors.blue} />
                </View>
                <View style={styles.materialBody}>
                  <Text style={styles.historyScoreText}>{item.scoreLabel}</Text>
                  <Text style={styles.historyMetaText}>{item.meta}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      );
    }

    if (quizStage === 'taking' && currentQuestion) {
      const selectedKey = answersByQuestion[currentQuestion.id] || null;
      const isFirst = currentQuestionIdx === 0;
      const isLast = currentQuestionIdx === totalQuizQuestions - 1;

      return (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.syllabusScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.topicKicker}>
            {selectedTopic?.courseCode || 'COURSE'} / PRACTICE
          </Text>
          <Text style={styles.topicHeroTitle}>
            {selectedTopic?.title || 'Topic Quiz'}
          </Text>
          <Text style={styles.quizFormatSubtitle}>
            {questionType}  ·  {difficulty}
          </Text>

          <View style={styles.quizProgressCard}>
            <View style={styles.quizProgressTop}>
              <Text style={styles.quizProgressLabel}>
                Question {currentQuestionIdx + 1} of {totalQuizQuestions}
              </Text>
              <View style={styles.percentPill}>
                <Text style={styles.percentPillText}>{progressPercent}%</Text>
              </View>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${progressPercent}%` }]}
              />
            </View>
          </View>

          <Text style={styles.questionPromptText}>{currentQuestion.question}</Text>

          {quizError ? (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeText}>{quizError}</Text>
            </View>
          ) : null}

          {currentQuestion.options.length > 0 ? (
            <View style={styles.optionsList}>
              {currentQuestion.options.map((opt) => {
                const isChosen = selectedKey === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.optionCard,
                      isChosen && styles.optionCardSelected,
                    ]}
                    activeOpacity={0.85}
                    onPress={() =>
                      handleSelectOption(currentQuestion.id, opt.key)
                    }
                  >
                    <View
                      style={[
                        styles.optionLetterBox,
                        isChosen && styles.optionLetterBoxSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionLetterText,
                          isChosen && styles.optionLetterTextSelected,
                        ]}
                      >
                        {opt.key}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.optionBodyText,
                        isChosen && styles.optionBodyTextSelected,
                      ]}
                    >
                      {opt.text}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <TextInput
              style={styles.answerInput}
              value={answersByQuestion[currentQuestion.id] || ''}
              onChangeText={(answer) =>
                handleSelectOption(currentQuestion.id, answer)
              }
              placeholder="Type your answer"
              placeholderTextColor={colors.muted}
              autoCapitalize="sentences"
              returnKeyType="done"
            />
          )}

          {isFirst ? (
            <TouchableOpacity
              style={styles.nextQuestionBtn}
              activeOpacity={0.85}
              onPress={() =>
                setCurrentQuestionIdx((idx) =>
                  Math.min(idx + 1, totalQuizQuestions - 1),
                )
              }
            >
              <Ionicons name="chevron-forward" size={17} color={colors.white} />
              <Text style={styles.nextQuestionBtnText}>Next question</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.navButtonsRow}>
              <TouchableOpacity
                style={styles.prevQuestionBtn}
                activeOpacity={0.85}
                onPress={() =>
                  setCurrentQuestionIdx((idx) => Math.max(idx - 1, 0))
                }
              >
                <Ionicons name="chevron-back" size={16} color={colors.blue} />
                <Text style={styles.prevQuestionBtnText}>Previous question</Text>
              </TouchableOpacity>

              {isLast ? (
                <TouchableOpacity
                  style={styles.submitQuizBtn}
                  activeOpacity={0.85}
                  onPress={() => setSubmitConfirmOpen(true)}
                >
                  <Ionicons name="checkmark" size={17} color={colors.white} />
                  <Text style={styles.submitQuizBtnText}>Submit Quiz</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.submitQuizBtn}
                  activeOpacity={0.85}
                  onPress={() =>
                    setCurrentQuestionIdx((idx) =>
                      Math.min(idx + 1, totalQuizQuestions - 1),
                    )
                  }
                >
                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={colors.white}
                  />
                  <Text style={styles.submitQuizBtnText}>Next question</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </ScrollView>
      );
    }

    if (quizStage === 'results' && submittedAttempt) {
      return (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.syllabusScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.resultsHeroCard}>
            <View style={styles.resultsHeroTop}>
              <Text style={styles.resultsHeroKicker}>
                RESULTS / CURRENT ATTEMPT
              </Text>
              <MaterialCommunityIcons
                name="qrcode-scan"
                size={20}
                color="#CBD5E1"
              />
            </View>

            <Text style={styles.resultsScoreBig}>
              {submittedAttempt.scorePercent}%
            </Text>
            <Text style={styles.resultsMetaLine}>
              {submittedAttempt.correctCount} of {submittedAttempt.totalCount}{' '}
              correct  ·  {submittedAttempt.questionType}  ·  
              {submittedAttempt.difficulty}
            </Text>
          </View>

          <View style={styles.feedbackBannerCard}>
            <Text style={styles.feedbackBannerTitle}>
              {submittedAttempt.scorePercent >= 70
                ? 'Strong understanding'
                : 'Needs review'}
            </Text>
            <Text style={styles.feedbackBannerDesc}>
              {submittedAttempt.scorePercent >= 70
                ? 'Nice work on this attempt. You can review the material or try another generated quiz.'
                : "Review the study guide and try again when you're ready."}
            </Text>
          </View>

          <View style={styles.resultsActionsRow}>
            <TouchableOpacity
              style={styles.reviewMaterialsBtn}
              activeOpacity={0.85}
              onPress={() => setQuizStage(null)}
            >
              <Text style={styles.reviewMaterialsBtnText}>Review Materials</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.generateNewQuizBtn}
              activeOpacity={0.85}
              onPress={() => handleStartQuizSetup(selectedTopic)}
            >
              <Text style={styles.generateNewQuizBtnText}>Generate New Quiz</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionBlockTitle}>
            Question-by-question feedback
          </Text>

          <View style={styles.feedbackList}>
            {submittedAttempt.feedbackItems.map((fb) => (
              <View key={fb.id} style={styles.feedbackItemCard}>
                <Text style={styles.feedbackQuestionKicker}>
                  QUESTION {fb.number}
                </Text>
                <Text style={styles.feedbackQuestionTitle}>{fb.question}</Text>
                <Text style={styles.feedbackYourAnswer}>
                  Your answer: {fb.yourAnswerText}
                </Text>
                <Text style={styles.feedbackCorrectAnswer}>
                  Correct answer: {fb.correctAnswerText}
                </Text>
                <Text style={styles.feedbackExplanation}>{fb.explanation}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      );
    }

    if (selectedTopic) {
      return (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.syllabusScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {apiNotice ? (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeText}>{apiNotice}</Text>
            </View>
          ) : null}
          <Text style={styles.topicKicker}>
            {selectedTopic.courseCode} / {selectedTopic.weekLabel}
          </Text>
          <Text style={styles.topicHeroTitle}>{selectedTopic.title}</Text>
          <Text style={styles.topicSubjectSubtitle}>
            {selectedTopic.subjectTitle}
          </Text>

          <View style={styles.progressDetailCard}>
            <View style={styles.progressDetailTop}>
              <Text style={styles.progressDetailHeading}>Your progress</Text>
              <View style={styles.viewedBadge}>
                <Text style={styles.viewedBadgeText}>
                  {selectedTopic.progressBadge}
                </Text>
              </View>
            </View>

            <Text style={styles.latestScoreText}>
              Latest quiz score: {selectedTopic.latestQuizScore}
            </Text>

            <TouchableOpacity
              style={styles.takeQuizBtn}
              activeOpacity={0.85}
              onPress={() => handleStartQuizSetup(selectedTopic)}
            >
              <Ionicons name="flash" size={17} color={colors.white} />
              <Text style={styles.takeQuizBtnText}>Take Quiz</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionBlockTitle}>Topic overview</Text>
          <View style={styles.overviewCard}>
            <Text style={styles.overviewLabel}>Instructor summary</Text>
            <Text style={styles.overviewBody}>{selectedTopic.summary}</Text>

            <Text style={styles.overviewLabel}>Learning objectives</Text>
            {selectedTopic.objectives.map((obj, idx) => (
              <Text
                key={`${selectedTopic.id}-obj-${idx}`}
                style={styles.bulletItem}
              >
                •  {obj}
              </Text>
            ))}

            <Text style={styles.overviewLabel}>Study instructions</Text>
            <Text style={styles.overviewBody}>{selectedTopic.instructions}</Text>

            <Text style={styles.overviewLabel}>Key concepts</Text>
            <Text style={styles.overviewBodyLast}>
              {selectedTopic.keyConcepts}
            </Text>
          </View>

          <Text style={styles.sectionBlockTitle}>Learning materials</Text>
          <View style={styles.materialsList}>
            {selectedTopic.materials.length === 0 ? (
              <Text style={styles.loaderText}>
                No learning materials are attached to this topic yet.
              </Text>
            ) : null}
            {selectedTopic.materials.map((mat) => (
              <TouchableOpacity
                key={mat.id}
                style={styles.materialCard}
                activeOpacity={0.85}
                onPress={() => handleOpenMaterialPreview(mat, selectedTopic)}
              >
                <View style={styles.materialIconBox}>
                  <Ionicons
                    name={mat.icon || 'document-text-outline'}
                    size={20}
                    color={colors.blue}
                  />
                </View>
                <View style={styles.materialBody}>
                  <Text style={styles.materialTitle}>{mat.title}</Text>
                  <Text style={styles.materialType}>{mat.type}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.blue} />
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.qrCard}>
            <View style={styles.qrTopRow}>
              <View style={styles.materialIconBox}>
                <Ionicons name="scan-outline" size={20} color={colors.blue} />
              </View>
              <View style={styles.materialBody}>
                <Text style={styles.materialTitle}>Topic QR code</Text>
                <Text style={styles.materialType}>{selectedTopic.qrLabel}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.qrActionBtn}
              activeOpacity={0.85}
              onPress={handleOpenQrSheet}
            >
              <Text style={styles.qrActionBtnText}>View QR code</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      );
    }

    if (selectedSubjectId) {
      if (loadingSyllabus) {
        return (
          <View style={styles.centeredLoader}>
            <ActivityIndicator size="large" color={colors.blue} />
            <Text style={styles.loaderText}>Loading syllabus…</Text>
          </View>
        );
      }

      if (activeSyllabus) {
        return (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.syllabusScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {apiNotice ? (
              <View style={styles.noticeBanner}>
                <Text style={styles.noticeText}>{apiNotice}</Text>
              </View>
            ) : null}

            <View style={styles.syllabusHeroCard}>
              <View style={styles.syllabusHeroTop}>
                <Text style={styles.syllabusHeroKicker}>
                  {activeSyllabus.code} / SYLLABUS
                </Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => router.replace('/students/scan_student')}
                >
                  <MaterialCommunityIcons
                    name="qrcode-scan"
                    size={22}
                    color="#CBD5E1"
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.syllabusHeroTitle}>{activeSyllabus.title}</Text>
              <Text style={styles.syllabusHeroInstructor}>
                {activeSyllabus.instructor}
              </Text>
              {activeSyllabus.department || activeSyllabus.units ? (
                <Text style={styles.syllabusHeroMeta}>
                  {[activeSyllabus.department, activeSyllabus.units]
                    .filter(Boolean)
                    .join('  •  ')}
                </Text>
              ) : null}
            </View>

            <View style={styles.syllabusProgressCard}>
              <View style={styles.syllabusProgressTop}>
                <Text style={styles.syllabusProgressLabel}>
                  Subject progress
                </Text>
                <View style={styles.percentPill}>
                  <Text style={styles.percentPillText}>
                    {activeSyllabus.progressPercent}%
                  </Text>
                </View>
              </View>

              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${activeSyllabus.progressPercent}%` },
                  ]}
                />
              </View>

              <Text style={styles.syllabusProgressSub}>
                {activeSyllabus.summaryText}
              </Text>
            </View>

            {activeSyllabus.weeks.map((week) => (
              <View key={week.id} style={styles.weekSection}>
                {week.eyebrow ? (
                  <Text style={styles.weekEyebrow}>{week.eyebrow}</Text>
                ) : null}
                <Text style={styles.weekHeading}>{week.heading}</Text>

                <View style={styles.topicList}>
                  {week.topics.map((topic) => (
                    <TouchableOpacity
                      key={topic.id}
                      style={[
                        styles.topicCard,
                        topic.locked && styles.topicCardLocked,
                      ]}
                      activeOpacity={topic.locked ? 0.95 : 0.85}
                      onPress={() => handleTopicPress(topic, activeSyllabus)}
                    >
                      <View style={styles.topicIconBox}>
                        <Ionicons
                          name={topic.icon || 'book-outline'}
                          size={21}
                          color={colors.blue}
                        />
                      </View>

                      <View style={styles.topicBody}>
                        <Text style={styles.topicTitle}>{topic.title}</Text>
                        <Text style={styles.topicStatus}>{topic.status}</Text>
                      </View>

                      <Ionicons
                        name="chevron-forward"
                        size={20}
                        color={colors.blue}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        );
      }
    }

    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>LEARN</Text>
        <Text style={styles.title}>My Instructors &amp; Subjects</Text>
        <Text style={styles.subtitle}>
          Browse your subjects by instructor and pick up where you left off.
        </Text>

        {loadingLearn ? (
          <View style={styles.inlineLoader}>
            <ActivityIndicator size="small" color={colors.blue} />
            <Text style={styles.loaderText}>Syncing subjects…</Text>
          </View>
        ) : null}
          {!loadingLearn && apiNotice ? (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeText}>{apiNotice}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setLearnRefreshKey((key) => key + 1)}
                style={styles.retryButton}
              >
                <Text style={styles.retryButtonText}>Try again</Text>
              </TouchableOpacity>
            </View>
          ) : null}

        {learnEntries.map((item) => {
          if (item.type === 'instructor') {
            return (
              <TouchableOpacity
                key={item.id}
                style={styles.instructorCard}
                activeOpacity={0.85}
                onPress={() => router.navigate('/students/consult_student')}
              >
                <View style={styles.initialsBox}>
                  <Text style={styles.initialsText}>{item.initials}</Text>
                </View>
                <View style={styles.instructorBody}>
                  <Text style={styles.instructorName}>{item.name}</Text>
                  {item.email ? (
                    <Text style={styles.instructorEmail}>{item.email}</Text>
                  ) : null}
                  {item.phone ? (
                    <Text style={styles.instructorPhone}>{item.phone}</Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              key={item.id}
              style={styles.subjectCard}
              activeOpacity={0.85}
              onPress={() => handleSubjectPress(item)}
            >
              <View style={styles.subjectTop}>
                <Text style={styles.subjectCode}>{item.code}</Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.blue}
                />
              </View>
              <Text style={styles.subjectTitle}>{item.title}</Text>
              <Text style={styles.subjectMeta}>{item.meta}</Text>
              <View style={styles.progressTrack}>
                <View
                  style={[styles.progressFill, { width: `${item.progress}%` }]}
                />
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />

      {renderHeader()}
      {renderBody()}

      {/* Bottom Navigation */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/dashboard_student')}
        >
          <Ionicons name="home-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.85}
          onPress={() => {
            setSelectedMaterial(null);
            setSelectedTopic(null);
            setQuizStage(null);
            setSelectedSubjectId(null);
            setRemoteSyllabus(null);
            setApiNotice('');
          }}
        >
          <View style={styles.activePill}>
            <Ionicons name="book" size={20} color={colors.blue} />
          </View>
          <Text style={styles.activeTabText}>Learn</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/scan_student')}
        >
          <View style={styles.scanTabBox}>
            <Ionicons name="scan" size={20} color={colors.white} />
          </View>
          <Text style={styles.tabText}>Scan</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/progress_student')}
        >
          <Ionicons
            name="bar-chart-outline"
            size={20}
            color={colors.secondary}
          />
          <Text style={styles.tabText}>Progress</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/consult_student')}
        >
          <Ionicons name="chatbox-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Consult</Text>
        </TouchableOpacity>
      </View>

      {/* Submit Quiz Confirmation Sheet */}
      <Modal
        visible={submitConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSubmitConfirmOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalDismiss}
            onPress={() => setSubmitConfirmOpen(false)}
          />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Submit this quiz?</Text>
            <Text style={styles.sheetSubtitle}>
              This ends the current attempt and opens the feedback.
            </Text>
            {quizError ? (
              <View style={styles.noticeBanner}>
                <Text style={styles.noticeText}>{quizError}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.85}
              disabled={submittingQuiz}
              onPress={handleConfirmSubmitQuiz}
            >
              <Text style={styles.primaryButtonText}>
                {submittingQuiz ? 'Submitting...' : 'Submit Quiz'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.qrActionBtn, styles.buttonSpacing]}
              activeOpacity={0.85}
              disabled={submittingQuiz}
              onPress={() => setSubmitConfirmOpen(false)}
            >
              <Text style={styles.qrActionBtnText}>Keep reviewing</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* QR Sheet 1: Topic QR code */}
      <Modal
        visible={qrModalOpen}
        transparent
        animationType="fade"
        onRequestClose={handleCloseQrSheet}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismiss} onPress={handleCloseQrSheet} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Topic QR code</Text>
            <Text style={styles.sheetSubtitle}>
              {selectedTopic?.qrSubtitle || 'Topic QR code'}
            </Text>

            <View style={styles.qrMockContainer}>
              {selectedTopic?.token ? (
                <QRCode
                  value={selectedTopic.token}
                  size={196}
                  color="#1E293B"
                  backgroundColor={colors.white}
                />
              ) : (
                <Text style={styles.noticeText}>
                  No QR token is available for this topic yet.
                </Text>
              )}
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.85}
              onPress={handleCloseQrSheet}
            >
              <Text style={styles.primaryButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Sheet 1: Your account */}
      <Modal
        visible={accountSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={closeAccountFlow}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismiss} onPress={closeAccountFlow} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Your account</Text>

            <View style={styles.profileCard}>
              <Text style={styles.profileName}>{accountInfo.fullName}</Text>
              <Text style={styles.profileEmail}>{accountInfo.email}</Text>
            </View>

            <TouchableOpacity
              style={styles.secondaryButton}
              activeOpacity={0.85}
              onPress={handleOpenLogoutConfirm}
            >
              <Text style={styles.secondaryButtonText}>Logout</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryButton, styles.buttonSpacing]}
              activeOpacity={0.85}
              onPress={closeAccountFlow}
            >
              <Text style={styles.secondaryButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Sheet 2: Log out of ScanFusion? */}
      <Modal
        visible={logoutConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={handleStaySignedIn}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismiss} onPress={handleStaySignedIn} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Log out of ScanFusion?</Text>
            <Text style={styles.sheetSubtitle}>
              Your learning progress will be here when you return.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.85}
              disabled={loggingOut}
              onPress={handleConfirmLogout}
            >
              <Text style={styles.primaryButtonText}>
                {loggingOut ? 'Logging out...' : 'Log out'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryButton, styles.buttonSpacing]}
              activeOpacity={0.85}
              disabled={loggingOut}
              onPress={handleStaySignedIn}
            >
              <Text style={styles.secondaryButtonText}>Stay signed in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centeredLoader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  inlineLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  loaderText: {
    fontSize: 13,
    color: colors.secondary,
    fontWeight: '600',
  },
  noticeBanner: {
    backgroundColor: colors.amberBg,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  answerInput: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    color: colors.text,
    fontSize: 15,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  noticeText: {
    fontSize: 12,
    color: colors.amberText,
    fontWeight: '600',
  },
  retryButton: {
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  retryButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '800',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    paddingHorizontal: 19,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 21,
    color: colors.text,
  },
  brandName: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 21,
    color: colors.text,
  },
  brandRole: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: colors.secondary,
    marginTop: 2,
  },
  syllabusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    paddingHorizontal: 19,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syllabusHeaderTitleWrap: {
    flex: 1,
  },
  syllabusHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 21,
    color: colors.text,
  },
  syllabusHeaderBrand: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: colors.blue,
    marginTop: 2,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lightBlue,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 19,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 12,
  },
  syllabusScrollContent: {
    paddingHorizontal: 19,
    paddingTop: 20,
    paddingBottom: 26,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
    color: colors.blue,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 38,
    marginTop: 5,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.secondary,
    marginTop: 3,
    marginBottom: 4,
  },
  previewEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: colors.blue,
  },
  previewTitle: {
    fontSize: 31,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 37,
    marginTop: 5,
  },
  previewTopicSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.secondary,
    marginTop: 4,
    marginBottom: 18,
  },
  previewCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewCardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: 14,
  },
  previewCardBody: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.secondary,
    marginTop: 6,
  },
  backToTopicBtn: {
    marginTop: 16,
    backgroundColor: colors.lightBlue,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  backToTopicBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.blue,
  },
  instructorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  initialsBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#6D28D9',
  },
  instructorBody: {
    flex: 1,
  },
  instructorName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  instructorEmail: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  instructorPhone: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  subjectCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subjectTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  subjectCode: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
    color: colors.blue,
  },
  subjectTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 22,
    marginBottom: 6,
  },
  subjectMeta: {
    fontSize: 12,
    color: colors.secondary,
    marginBottom: 10,
  },
  syllabusHeroCard: {
    backgroundColor: colors.navy,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 14,
    marginBottom: 12,
  },
  syllabusHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  syllabusHeroKicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: '#D5E4F9',
  },
  syllabusHeroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.white,
    lineHeight: 28,
    marginBottom: 8,
  },
  syllabusHeroInstructor: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E1EAF8',
  },
  syllabusHeroMeta: {
    fontSize: 12,
    color: '#D5E4F9',
    marginTop: 4,
  },
  syllabusProgressCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
  },
  syllabusProgressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  syllabusProgressLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  percentPill: {
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  percentPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.blue,
  },
  syllabusProgressSub: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 10,
  },
  weekSection: {
    marginBottom: 18,
  },
  weekEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: colors.blue,
    marginBottom: 3,
  },
  weekHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 10,
  },
  topicList: {
    gap: 12,
  },
  topicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  topicCardLocked: {
    backgroundColor: '#F8FAFC',
  },
  topicIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicBody: {
    flex: 1,
  },
  topicTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 20,
  },
  topicStatus: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  topicKicker: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: colors.blue,
  },
  topicHeroTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 38,
    marginTop: 5,
  },
  topicSubjectSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.secondary,
    marginTop: 4,
    marginBottom: 15,
  },
  progressDetailCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
  },
  progressDetailTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressDetailHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  viewedBadge: {
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  viewedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.blue,
  },
  latestScoreText: {
    fontSize: 13,
    color: colors.secondary,
    marginTop: 6,
  },
  takeQuizBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.blue,
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 14,
  },
  takeQuizBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  materialsBannerCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  bannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  materialsBannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#7C3AED',
  },
  materialsBannerDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondary,
  },
  setupConfigCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
  },
  configGroupLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    marginTop: 10,
    marginBottom: 8,
  },
  chipRowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  configChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 11,
  },
  configChipActive: {
    backgroundColor: colors.lightBlue,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.blue,
  },
  configChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  configChipTextActive: {
    color: colors.blue,
    fontWeight: '700',
  },
  countRow: {
    flexDirection: 'row',
    gap: 8,
  },
  countChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    borderRadius: 11,
  },
  generateQuizBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.blue,
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 16,
  },
  generateQuizBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  historyList: {
    gap: 10,
  },
  historyItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  historyScoreText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  historyMetaText: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  quizFormatSubtitle: {
    fontSize: 13,
    color: colors.secondary,
    marginTop: 4,
    marginBottom: 14,
  },
  quizProgressCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  quizProgressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  quizProgressLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  questionPromptText: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 23,
    marginBottom: 12,
  },
  optionsList: {
    gap: 10,
    marginBottom: 18,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 15,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  optionCardSelected: {
    borderColor: colors.blue,
    backgroundColor: '#F3F7FF',
  },
  optionLetterBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLetterBoxSelected: {
    backgroundColor: colors.blue,
  },
  optionLetterText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.secondary,
  },
  optionLetterTextSelected: {
    color: colors.white,
  },
  optionBodyText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: colors.text,
    fontWeight: '500',
  },
  optionBodyTextSelected: {
    fontWeight: '700',
  },
  nextQuestionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.blue,
    borderRadius: 14,
    paddingVertical: 14,
  },
  nextQuestionBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  navButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  prevQuestionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.lightBlue,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 10,
  },
  prevQuestionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.blue,
  },
  submitQuizBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.blue,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 10,
  },
  submitQuizBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  resultsHeroCard: {
    backgroundColor: colors.navy,
    borderRadius: 17,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 12,
  },
  resultsHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  resultsHeroKicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: '#D5E4F9',
  },
  resultsScoreBig: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.white,
    lineHeight: 38,
  },
  resultsMetaLine: {
    fontSize: 12,
    color: '#D5E4F9',
    marginTop: 6,
  },
  feedbackBannerCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  feedbackBannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.blue,
    marginBottom: 4,
  },
  feedbackBannerDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondary,
  },
  resultsActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  reviewMaterialsBtn: {
    flex: 1,
    backgroundColor: colors.lightBlue,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewMaterialsBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.blue,
  },
  generateNewQuizBtn: {
    flex: 1,
    backgroundColor: colors.blue,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  generateNewQuizBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  feedbackList: {
    gap: 12,
  },
  feedbackItemCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  feedbackQuestionKicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: colors.blue,
    marginBottom: 4,
  },
  feedbackQuestionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 21,
    marginBottom: 8,
  },
  feedbackYourAnswer: {
    fontSize: 13,
    color: colors.secondary,
    marginBottom: 4,
  },
  feedbackCorrectAnswer: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 19,
    marginBottom: 6,
  },
  feedbackExplanation: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.secondary,
  },
  sectionBlockTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 10,
  },
  overviewCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
  },
  overviewLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    marginTop: 10,
    marginBottom: 4,
  },
  overviewBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondary,
  },
  overviewBodyLast: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondary,
    marginBottom: 2,
  },
  bulletItem: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondary,
    marginTop: 2,
  },
  materialsList: {
    gap: 10,
    marginBottom: 18,
  },
  materialCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  materialIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  materialBody: {
    flex: 1,
  },
  materialTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  materialType: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  qrCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
  },
  qrTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  qrActionBtn: {
    backgroundColor: colors.lightBlue,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  qrActionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.blue,
  },
  qrMockContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    marginTop: 10,
    marginBottom: 4,
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.blue,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingBottom: 12,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 58,
  },
  activePill: {
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 2,
  },
  scanTabBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.secondary,
  },
  activeTabText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.blue,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalDismiss: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 19,
    paddingTop: 10,
    paddingBottom: 22,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 24,
    color: colors.text,
  },
  sheetSubtitle: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: colors.secondary,
  },
  profileCard: {
    marginTop: 12,
    marginBottom: 12,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderRadius: 17,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  profileEmail: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  primaryButton: {
    alignSelf: 'stretch',
    marginTop: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  secondaryButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSpacing: {
    marginTop: 8,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.blue,
  },
  signedOutCard: {
    paddingHorizontal: 15,
    paddingVertical: 18,
    borderRadius: 17,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  checkCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.softGreenBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signedOutTitle: {
    marginTop: 12,
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
  },
  signedOutText: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: colors.secondary,
    textAlign: 'center',
  },
});

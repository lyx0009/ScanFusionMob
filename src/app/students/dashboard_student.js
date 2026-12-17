import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import axiosInstance from '../../helpers/axiosInstance';

const colors = {
  navy: '#1C3A60',
  navyCard: '#14315C',
  navyButton: '#274675',
  text: '#172A45',
  secondary: '#64748B',
  muted: '#7C899A',
  mutedBlue: '#6E88B2',
  blue: '#2563EB',
  border: '#E5EAF3',
  lightBlue: '#EBF2FF',
  purpleBg: '#F2EAFE',
  purple: '#7C3AED',
  softGreenBg: '#DCFCE7',
  green: '#15803D',
  amberBg: '#FDF1D8',
  amberText: '#B47A1E',
  amberIcon: '#C47A15',
  white: '#FFFFFF',
  background: '#F5F8FE',
  overlay: 'rgba(15, 23, 42, 0.42)',
};

const QUICK_NAV_ITEMS = [
  {
    key: 'Learn',
    label: 'Learn',
    icon: 'book-outline',
    route: '/students/learn_student',
  },
  {
    key: 'Scan',
    label: 'Scan',
    icon: 'scan-outline',
    route: '/students/scan_student',
    isCenterScan: true,
  },
  {
    key: 'Progress',
    label: 'Progress',
    icon: 'bar-chart-outline',
    route: '/students/progress_student',
  },
  {
    key: 'Consult',
    label: 'Consult',
    icon: 'chatbox-outline',
    route: '/students/consult_student',
  },
];

const GLANCE_STATS = [
  {
    id: 'enrolled',
    label: 'Enrolled Subjects',
    icon: 'book-outline',
    color: colors.blue,
    bg: colors.lightBlue,
    route: '/students/learn_student',
  },
  {
    id: 'viewed',
    label: 'Topics Viewed',
    icon: 'time-outline',
    color: colors.purple,
    bg: colors.purpleBg,
    route: '/students/progress_student',
  },
  {
    id: 'completed',
    label: 'Topics Completed',
    icon: 'checkmark',
    color: colors.green,
    bg: colors.softGreenBg,
    route: '/students/progress_student',
  },
  {
    id: 'score',
    label: 'Average Quiz Score',
    icon: 'disc-outline',
    color: colors.amberIcon,
    bg: colors.amberBg,
    route: '/students/progress_student',
  },
];

const QUESTION_TYPES = ['Multiple Choice', 'True/False', 'Identification'];
const DIFFICULTIES = ['Medium', 'Easy', 'Hard'];
const QUESTION_COUNTS = [5, 10, 15, 20];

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

function buildQuestionsForTopic(topic) {
  const title = topic?.title || 'Interpreting confidence intervals';
  const concepts =
    topic?.keyConcepts || 'Point estimate · Margin of error · Confidence level';

  return [
    {
      id: 'gen-1',
      question: `Which statement best helps interpret results in "${title}"?`,
      options: [
        {
          key: 'A',
          text: `Connecting ${concepts} directly to the study context.`,
        },
        {
          key: 'B',
          text: 'Ignoring sample context and measurement units completely.',
        },
        {
          key: 'C',
          text: 'Assuming every sample has zero variability.',
        },
        {
          key: 'D',
          text: 'Replacing statistical reasoning with guesswork.',
        },
      ],
      correctKey: 'A',
      correctAnswerText: `Connecting ${concepts} directly to the study context.`,
      explanation: `Focus on ${concepts} when interpreting results for ${title}.`,
    },
    {
      id: 'gen-2',
      question: `What should you check first when reviewing "${title}"?`,
      options: [
        { key: 'A', text: 'Only the final slide or page number' },
        {
          key: 'B',
          text: 'How the core concepts and terms relate to the problem setup',
        },
        { key: 'C', text: 'Whether font size is bold' },
        { key: 'D', text: 'Nothing before the quiz' },
      ],
      correctKey: 'B',
      correctAnswerText:
        'How the core concepts and terms relate to the problem setup',
      explanation:
        'Connecting definitions to the problem context makes each step clearer.',
    },
    {
      id: 'gen-3',
      question: `Why are worked examples helpful before taking a quiz on "${title}"?`,
      options: [
        {
          key: 'A',
          text: 'They show how to translate ideas into clear answers',
        },
        { key: 'B', text: 'They remove the need to read the prompt' },
        { key: 'C', text: 'They guarantee identical wording on every test' },
        { key: 'D', text: 'They eliminate all calculations' },
      ],
      correctKey: 'A',
      correctAnswerText:
        'They show how to translate ideas into clear answers',
      explanation:
        'Worked examples model how to structure accurate explanations.',
    },
    {
      id: 'gen-4',
      question: `Which key concept area is central to "${title}"?`,
      options: [
        { key: 'A', text: concepts },
        { key: 'B', text: 'Unrelated spreadsheet formatting' },
        { key: 'C', text: 'Hardware BIOS configuration' },
        { key: 'D', text: 'Graphic color palettes only' },
      ],
      correctKey: 'A',
      correctAnswerText: concepts,
      explanation: `${concepts} anchors the main takeaways for this lesson.`,
    },
    {
      id: 'gen-5',
      question: `How should you approach practice items for "${title}"?`,
      options: [
        {
          key: 'A',
          text: 'Read each prompt carefully and verify what the question asks',
        },
        { key: 'B', text: 'Select the first option without reading' },
        { key: 'C', text: 'Skip explanations after answering' },
        { key: 'D', text: 'Guess randomly without checking terms' },
      ],
      correctKey: 'A',
      correctAnswerText:
        'Read each prompt carefully and verify what the question asks',
      explanation:
        'Reading carefully helps avoid misinterpreting intervals or conditions.',
    },
  ];
}

const DEFAULT_ACTIVE_TOPIC = {
  title: 'Interpreting confidence intervals',
  courseCode: 'STAT 204',
  keyConcepts: 'Point estimate · Margin of error · Confidence level',
  questions: CONFIDENCE_INTERVAL_QUESTIONS,
};

function normalizeDashboardPayload(payload) {
  const data = payload?.data;
  if (!data || typeof data !== 'object' || !data.stats) {
    throw new Error('The student dashboard response is missing its data.');
  }

  const readNumber = (value, label, allowNull = false) => {
    if (allowNull && (value === null || value === undefined || value === '')) {
      return null;
    }
    const number = Number(value);
    if (!Number.isFinite(number)) {
      throw new Error(`The student dashboard response has an invalid ${label}.`);
    }
    return number;
  };

  if (!Array.isArray(data.recent_activity)) {
    throw new Error('The student dashboard response has invalid recent activity.');
  }

  return {
    stats: {
      enrolledSubjects: readNumber(data.stats.enrolled_subjects, 'subject count'),
      totalViewed: readNumber(data.stats.total_viewed, 'viewed topic count'),
      totalCompleted: readNumber(data.stats.total_completed, 'completed topic count'),
      averageScore: readNumber(data.stats.avg_score, 'average score', true),
    },
    lastTopic: data.last_topic ?? null,
    nextTopic: data.next_topic ?? null,
    reviewSuggestion: data.review_suggestion ?? null,
    recentActivity: data.recent_activity,
  };
}

async function requestStudentDashboard() {
  const response = await axiosInstance.get('/student/dashboard');
  return normalizeDashboardPayload(response.data);
}

function getDashboardErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    'Could not load your dashboard. Check your connection and try again.'
  );
}

function getTopicTitle(topic) {
  return topic?.topic_title || topic?.title || 'Untitled topic';
}

function getTopicMeta(topic, label) {
  const pieces = [label, topic?.subject_title];
  if (topic?.week_number != null) pieces.push(`Week ${topic.week_number}`);
  return pieces.filter(Boolean).join(' · ');
}

function formatActivityDate(value) {
  if (!value) return '';
  const date = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function StudentDashboard() {
  const router = useRouter();
  const [firstName, setFirstName] = useState('');
  const [accountInfo, setAccountInfo] = useState({
    fullName: 'Student User',
    email: '',
  });
  const [dashboard, setDashboard] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');

  // Detail view for completed/summary topics like "Reading a research abstract"
  const [detailTopic, setDetailTopic] = useState(null);

  // Quiz state: 'setup' | 'taking' | 'results' | null
  const [quizStage, setQuizStage] = useState(null);
  const [activeQuizTopic, setActiveQuizTopic] = useState(DEFAULT_ACTIVE_TOPIC);
  const [questionType, setQuestionType] = useState('Multiple Choice');
  const [difficulty, setDifficulty] = useState('Medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [answersByQuestion, setAnswersByQuestion] = useState({});
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [submittedAttempt, setSubmittedAttempt] = useState(null);

  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadStudentProfile = async () => {
      try {
        const storedUser = await AsyncStorage.getItem('user');
        if (!storedUser) return;

        const user = JSON.parse(storedUser);
        const fullName =
          typeof user?.name === 'string' && user.name.trim()
            ? user.name.trim()
            : [
                user?.first_name ?? user?.firstName,
                user?.middle_name ?? user?.middleName,
                user?.last_name ?? user?.lastName,
              ]
                .filter((v) => typeof v === 'string' && v.trim())
                .join(' ')
                .trim();

        const resolvedFirst =
          user?.first_name ??
          user?.firstName ??
          (fullName ? fullName.split(/\s+/)[0] : '');

        if (!isMounted) return;

        if (typeof resolvedFirst === 'string' && resolvedFirst.trim()) {
          setFirstName(resolvedFirst.trim());
        }

        setAccountInfo({
          fullName: fullName || resolvedFirst || 'Student User',
          email:
            typeof user?.email === 'string' && user.email.trim()
              ? user.email.trim()
              : 'student@scanfusion.edu',
        });
      } catch (error) {
        console.error('Could not load the student name:', error);
      }
    };

    loadStudentProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const loadDashboard = useCallback(async () => {
    try {
      setDashboard(await requestStudentDashboard());
      setDashboardError('');
    } catch (error) {
      console.error('Could not load student dashboard:', error);
      setDashboardError(getDashboardErrorMessage(error));
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    requestStudentDashboard()
      .then((data) => {
        if (isMounted) setDashboard(data);
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error('Could not load student dashboard:', error);
        setDashboardError(getDashboardErrorMessage(error));
      })
      .finally(() => {
        if (isMounted) setDashboardLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const recommendedItems = useMemo(() => {
    if (!dashboard) return [];
    const items = [];
    if (dashboard.reviewSuggestion) {
      items.push({
        ...dashboard.reviewSuggestion,
        id: `review-${dashboard.reviewSuggestion.id ?? dashboard.reviewSuggestion.topic_id ?? 'suggestion'}`,
        title: getTopicTitle(dashboard.reviewSuggestion),
        meta: getTopicMeta(dashboard.reviewSuggestion, 'Needs review'),
        badge:
          dashboard.reviewSuggestion.score != null
            ? `${dashboard.reviewSuggestion.score}% quiz score`
            : null,
        icon: 'refresh-outline',
        color: colors.purple,
        bg: colors.purpleBg,
      });
    }
    if (dashboard.nextTopic) {
      items.push({
        ...dashboard.nextTopic,
        id: `next-${dashboard.nextTopic.id ?? dashboard.nextTopic.topic_id ?? 'topic'}`,
        title: getTopicTitle(dashboard.nextTopic),
        meta: getTopicMeta(dashboard.nextTopic, 'Up next'),
        badge: null,
        icon: 'play-outline',
        color: colors.blue,
        bg: colors.lightBlue,
      });
    }
    return items;
  }, [dashboard]);

  const recentActivityItems = useMemo(
    () =>
      (dashboard?.recentActivity ?? []).map((activity, index) => {
        const isCompleted = activity?.status === 'completed';
        const score =
          activity?.score == null || activity.score === ''
            ? null
            : Number(activity.score);
        const meta = [
          activity?.subject_title,
          activity?.status || 'Viewed',
          Number.isFinite(score) ? `${score}%` : null,
          formatActivityDate(activity?.updated_at),
        ]
          .filter(Boolean)
          .join(' · ');

        return {
          ...activity,
          id: activity?.id ?? activity?.topic_id ?? `activity-${index}`,
          title: getTopicTitle(activity),
          meta,
          icon: isCompleted ? 'checkmark' : 'time-outline',
          color: colors.blue,
          bg: colors.lightBlue,
        };
      }),
    [dashboard],
  );

  const recentQuizHistory = useMemo(
    () =>
      recentActivityItems
        .filter((activity) => activity.score != null && Number.isFinite(Number(activity.score)))
        .map((activity) => ({
          ...activity,
          scoreLabel: `${Number(activity.score)}% quiz score`,
          meta: [
            activity.subject_title,
            activity.status || 'Completed',
            formatActivityDate(activity.updated_at),
          ]
            .filter(Boolean)
            .join(' · '),
          icon: activity.status === 'completed' ? 'checkmark' : 'radio-button-on-outline',
        })),
    [recentActivityItems],
  );

  const currentQuestion = quizQuestions[currentQuestionIdx] || null;
  const totalQuizQuestions = quizQuestions.length || questionCount;

  const progressPercent = useMemo(() => {
    if (!totalQuizQuestions) return 0;
    return Math.round(((currentQuestionIdx + 1) / totalQuizQuestions) * 100);
  }, [currentQuestionIdx, totalQuizQuestions]);

  const navigateTo = (route) => {
    setDetailTopic(null);
    setQuizStage(null);
    setSubmitConfirmOpen(false);
    router.replace(route);
  };

  const handleTopicPress = (item) => {
    if (item?.openDetailView) {
      setQuizStage(null);
      setSubmitConfirmOpen(false);
      setDetailTopic(item);
      return;
    }
    setDetailTopic(null);
    openQuizSetupForTopic(item);
  };

  const openQuizSetupForTopic = (topic = DEFAULT_ACTIVE_TOPIC) => {
    setDetailTopic(null);
    setActiveQuizTopic(topic || DEFAULT_ACTIVE_TOPIC);
    setSubmitConfirmOpen(false);
    setSubmittedAttempt(null);
    setQuizStage('setup');
  };

  const handleGenerateQuiz = () => {
    const baseQuestions =
      Array.isArray(activeQuizTopic?.questions) &&
      activeQuizTopic.questions.length > 0
        ? activeQuizTopic.questions
        : buildQuestionsForTopic(activeQuizTopic);

    const expanded = [];
    for (let i = 0; i < questionCount; i += 1) {
      const src = baseQuestions[i % baseQuestions.length];
      expanded.push({
        ...src,
        id: `${src.id}-${i + 1}`,
        questionNumber: i + 1,
      });
    }

    setQuizQuestions(expanded);
    setCurrentQuestionIdx(0);
    setAnswersByQuestion({});
    setSubmittedAttempt(null);
    setSubmitConfirmOpen(false);
    setQuizStage('taking');
  };

  const handleSelectOption = (questionId, optionKey) => {
    setAnswersByQuestion((prev) => ({
      ...prev,
      [questionId]: optionKey,
    }));
  };

  const handleConfirmSubmitQuiz = () => {
    let correctCount = 0;
    const feedbackItems = quizQuestions.map((q, index) => {
      const selectedKey = answersByQuestion[q.id] || null;
      const selectedOption = q.options.find((opt) => opt.key === selectedKey);
      const isCorrect = selectedKey === q.correctKey;
      if (isCorrect) correctCount += 1;

      return {
        id: q.id,
        number: index + 1,
        question: q.question,
        yourAnswerText: selectedOption
          ? `${selectedOption.key}. ${selectedOption.text}`
          : 'Not answered',
        correctAnswerText: q.correctAnswerText,
        explanation: q.explanation,
        isCorrect,
      };
    });

    const scorePercent =
      quizQuestions.length > 0
        ? Math.round((correctCount / quizQuestions.length) * 100)
        : 0;

    setSubmittedAttempt({
      scorePercent,
      correctCount,
      totalCount: quizQuestions.length,
      questionType,
      difficulty,
      feedbackItems,
    });
    setSubmitConfirmOpen(false);
    setQuizStage('results');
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
            <View style={styles.brandCopy}>
              <Text style={styles.brandName}>ScanFusion</Text>
              <Text style={styles.brandRole}>STUDENT</Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>SCANFUSION</Text>
          <Text style={styles.title}>You&apos;re signed out</Text>
          <Text style={styles.subtitle}>
            Your learning progress is saved.
          </Text>

          <View style={styles.signedOutCard}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark" size={22} color={colors.green} />
            </View>
            <Text style={styles.signedOutTitle}>See you soon</Text>
            <Text style={styles.signedOutText}>
              Sign in again to explore the student experience again.
            </Text>

            <Pressable
              accessibilityRole="button"
              onPress={handleSignInAgain}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryButtonText}>Sign in again</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const renderHeader = () => {
    if (detailTopic) {
      return (
        <View style={styles.detailHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setDetailTopic(null)}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.detailHeaderTitleWrap}>
            <Text style={styles.detailHeaderTitle}>Topic details</Text>
            <Text style={styles.detailHeaderBrand}>SCANFUSION</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open account menu"
            onPress={openAccountSheet}
            hitSlop={8}
            style={({ pressed }) => [
              styles.profileButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
          </Pressable>
        </View>
      );
    }

    if (quizStage === 'setup') {
      return (
        <View style={styles.detailHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setQuizStage(null)}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.detailHeaderTitleWrap}>
            <Text style={styles.detailHeaderTitle}>AI quiz setup</Text>
            <Text style={styles.detailHeaderBrand}>SCANFUSION</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open account menu"
            onPress={openAccountSheet}
            hitSlop={8}
            style={({ pressed }) => [
              styles.profileButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
          </Pressable>
        </View>
      );
    }

    if (quizStage === 'taking') {
      return (
        <View style={styles.detailHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setQuizStage('setup')}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.detailHeaderTitleWrap}>
            <Text style={styles.detailHeaderTitle}>Quiz</Text>
            <Text style={styles.detailHeaderBrand}>SCANFUSION</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open account menu"
            onPress={openAccountSheet}
            hitSlop={8}
            style={({ pressed }) => [
              styles.profileButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
          </Pressable>
        </View>
      );
    }

    if (quizStage === 'results') {
      return (
        <View style={styles.detailHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setQuizStage(null)}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.detailHeaderTitleWrap}>
            <Text style={styles.detailHeaderTitle}>Quiz results</Text>
            <Text style={styles.detailHeaderBrand}>SCANFUSION</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open account menu"
            onPress={openAccountSheet}
            hitSlop={8}
            style={({ pressed }) => [
              styles.profileButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.brandMark}>
            <Ionicons name="scan-outline" size={20} color={colors.white} />
          </View>
          <View style={styles.brandCopy}>
            <Text style={styles.brandName}>ScanFusion</Text>
            <Text style={styles.brandRole}>STUDENT</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open account menu"
          onPress={openAccountSheet}
          hitSlop={8}
          style={({ pressed }) => [
            styles.profileButton,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="person-outline" size={20} color={colors.text} />
        </Pressable>
      </View>
    );
  };

  const renderBody = () => {
    if (detailTopic) {
      return (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.topicKicker}>
            {detailTopic.courseCode || 'RES 210'} /{' '}
            {detailTopic.weekLabel || 'WEEK 3'}
          </Text>
          <Text style={styles.topicHeroTitle}>{detailTopic.title}</Text>
          <Text style={styles.topicSubjectSubtitle}>
            {detailTopic.subjectTitle ||
              'Research Methods and Academic Writing'}
          </Text>

          <View style={styles.completedDetailCard}>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor:
                    detailTopic.statusPillBg || colors.softGreenBg,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusPillText,
                  { color: detailTopic.statusPillColor || colors.green },
                ]}
              >
                {detailTopic.statusPillText || 'Completed'}
              </Text>
            </View>

            <Text style={styles.completedSummaryLabel}>Instructor summary</Text>
            <Text style={styles.completedSummaryBody}>
              {detailTopic.summary}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.backActionBtn}
            activeOpacity={0.85}
            onPress={() => setDetailTopic(null)}
          >
            <Text style={styles.backActionBtnText}>Back</Text>
          </TouchableOpacity>
        </ScrollView>
      );
    }

    if (quizStage === 'setup') {
      return (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.quizKicker}>AI QUIZ / CONFIGURE</Text>
          <Text style={styles.quizHeroTitle}>Build your quiz</Text>
          <Text style={styles.quizSubjectSubtitle}>
            {activeQuizTopic?.title || 'Interpreting confidence intervals'}
          </Text>

          <View style={styles.materialsBannerCard}>
            <View style={styles.bannerTitleRow}>
              <Ionicons name="sparkles" size={16} color={colors.purple} />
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

            <Text style={styles.setupHelperNote}>
              Try the five-question Multiple Choice demo or preview the other
              formats. Longer lengths show the setup selection only.
            </Text>

            <TouchableOpacity
              style={styles.generateQuizBtn}
              activeOpacity={0.85}
              onPress={handleGenerateQuiz}
            >
              <Ionicons name="flash" size={17} color={colors.white} />
              <Text style={styles.generateQuizBtnText}>Generate Quiz</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionHeading}>Recent quiz history</Text>
          <View style={styles.listStack}>
            {recentQuizHistory.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.historyCard}
                activeOpacity={0.85}
                onPress={handleGenerateQuiz}
              >
                <View style={styles.historyIconBox}>
                  <Ionicons name={item.icon} size={20} color={colors.blue} />
                </View>

                <View style={styles.historyBody}>
                  <Text style={styles.rowTitle}>{item.scoreLabel}</Text>
                  <Text style={styles.rowMeta}>{item.meta}</Text>
                </View>

                <Ionicons name="chevron-forward" size={18} color={colors.blue} />
              </TouchableOpacity>
            ))}
            {!recentQuizHistory.length ? (
              <Text style={styles.emptyListText}>No quiz attempts yet.</Text>
            ) : null}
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
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.quizKicker}>
            {activeQuizTopic?.courseCode || 'STAT 204'} / PRACTICE
          </Text>
          <Text style={styles.quizHeroTitle}>
            {activeQuizTopic?.title || 'Interpreting confidence intervals'}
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
                  onPress={() => handleSelectOption(currentQuestion.id, opt.key)}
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
          contentContainerStyle={styles.content}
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
              onPress={() => setQuizStage('setup')}
            >
              <Text style={styles.generateNewQuizBtnText}>Generate New Quiz</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionHeading}>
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

    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>STUDENT DASHBOARD</Text>
        <Text style={styles.title}>Welcome back, {firstName}</Text>
        <Text style={styles.subtitle}>
          Here&apos;s where you left off in your learning.
        </Text>

        {dashboardError ? (
          <View style={styles.dashboardErrorCard}>
            <Text style={styles.dashboardErrorText}>{dashboardError}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setDashboardLoading(true);
                setDashboardError('');
                loadDashboard();
              }}
              style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
            >
              <Text style={styles.retryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Continue Learning Navy Hero Card */}
        <View style={styles.continueCard}>
          <View style={styles.continueTopRow}>
            <Text style={styles.continueEyebrow}>
              {dashboard?.lastTopic ? 'CONTINUE LEARNING' : 'YOUR LEARNING'}
            </Text>
            <Ionicons name="scan-outline" size={20} color="#CBD5E1" />
          </View>

          <Text style={styles.continueTitle}>
            {dashboardLoading
              ? 'Loading your dashboard…'
              : dashboard?.lastTopic
                ? getTopicTitle(dashboard.lastTopic)
                : 'No recent topic yet'}
          </Text>
          <Text style={styles.continueMeta}>
            {dashboard?.lastTopic
              ? getTopicMeta(dashboard.lastTopic, 'Last viewed')
              : dashboardError
                ? 'Your learning summary could not be loaded.'
                : 'Browse your enrolled subjects to get started.'}
          </Text>

          <Pressable
            accessibilityRole="button"
            disabled={dashboardLoading}
            onPress={() =>
              dashboard?.lastTopic
                ? openQuizSetupForTopic({
                    ...dashboard.lastTopic,
                    title: getTopicTitle(dashboard.lastTopic),
                    courseCode: dashboard.lastTopic.subject_title || '',
                  })
                : navigateTo('/students/learn_student')
            }
            style={({ pressed }) => [
              styles.resumeButton,
              (pressed || dashboardLoading) && styles.pressed,
            ]}
          >
            <Ionicons name="play-outline" size={18} color={colors.white} />
            <Text style={styles.resumeButtonText}>
              {dashboard?.lastTopic ? 'Resume learning' : 'Browse subjects'}
            </Text>
          </Pressable>
        </View>

        {/* Learning at a glance (2x2 Grid) */}
        <Text style={styles.sectionHeading}>Learning at a glance</Text>
        <View style={styles.glanceGrid}>
          {GLANCE_STATS.map((stat) => (
            <Pressable
              key={stat.id}
              accessibilityRole="button"
              onPress={() => navigateTo(stat.route)}
              style={({ pressed }) => [
                styles.glanceCard,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.glanceTopRow}>
                <Text style={styles.glanceValue}>
                  {!dashboard
                    ? '—'
                    : stat.id === 'enrolled'
                      ? dashboard.stats.enrolledSubjects
                      : stat.id === 'viewed'
                        ? dashboard.stats.totalViewed
                        : stat.id === 'completed'
                          ? dashboard.stats.totalCompleted
                          : dashboard.stats.averageScore == null
                            ? '—'
                            : `${dashboard.stats.averageScore}%`}
                </Text>
                <View style={[styles.glanceIconBox, { backgroundColor: stat.bg }]}>
                  <Ionicons name={stat.icon} size={18} color={stat.color} />
                </View>
              </View>
              <Text style={styles.glanceLabel}>{stat.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Recommended for you */}
        <Text style={styles.sectionHeading}>Recommended for you</Text>
        <View style={styles.listStack}>
          {recommendedItems.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => handleTopicPress(item)}
              style={({ pressed }) => [
                styles.rowCard,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.rowIconBox, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>{item.title}</Text>
                <Text style={styles.rowMeta}>{item.meta}</Text>
                {item.badge ? (
                  <View style={styles.scoreBadge}>
                    <Text style={styles.scoreBadgeText}>{item.badge}</Text>
                  </View>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
            </Pressable>
          ))}
          {!recommendedItems.length ? (
            <Text style={styles.emptyListText}>
              {dashboardLoading ? 'Loading recommendations…' : 'No recommendations right now.'}
            </Text>
          ) : null}
        </View>

        {/* Recent Activity */}
        <Text style={styles.sectionHeading}>Recent Activity</Text>
        <View style={styles.listStack}>
          {recentActivityItems.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => handleTopicPress(item)}
              style={({ pressed }) => [
                styles.rowCard,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.rowIconBox, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>{item.title}</Text>
                <Text style={styles.rowMeta}>{item.meta}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
            </Pressable>
          ))}
          {!recentActivityItems.length ? (
            <Text style={styles.emptyListText}>
              {dashboardLoading ? 'Loading activity…' : 'No recent activity yet.'}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />

      {renderHeader()}
      {renderBody()}

      {/* Bottom Bar */}
      <View style={styles.bottomBar}>
        <Pressable
          style={styles.tab}
          accessibilityState={{ selected: !quizStage && !detailTopic }}
          onPress={() => {
            setDetailTopic(null);
            setQuizStage(null);
          }}
        >
          <View style={styles.activeTabPill}>
            <Ionicons name="home" size={20} color={colors.blue} />
          </View>
          <Text style={styles.activeTabText}>Home</Text>
        </Pressable>

        {QUICK_NAV_ITEMS.map((item) => (
          <Pressable
            key={`tab-${item.key}`}
            style={styles.tab}
            accessibilityRole="button"
            onPress={() => navigateTo(item.route)}
          >
            {item.isCenterScan ? (
              <View style={styles.scanTabBox}>
                <Ionicons name="scan" size={20} color={colors.white} />
              </View>
            ) : (
              <Ionicons name={item.icon} size={20} color={colors.secondary} />
            )}
            <Text style={styles.tabText}>{item.label}</Text>
          </Pressable>
        ))}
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

            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.85}
              onPress={handleConfirmSubmitQuiz}
            >
              <Text style={styles.primaryButtonText}>Submit Quiz</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryButton, styles.buttonSpacing]}
              activeOpacity={0.85}
              onPress={() => setSubmitConfirmOpen(false)}
            >
              <Text style={styles.secondaryButtonText}>Keep reviewing</Text>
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

            <Pressable
              accessibilityRole="button"
              onPress={handleOpenLogoutConfirm}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Logout</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={closeAccountFlow}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.buttonSpacing,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Close</Text>
            </Pressable>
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

            <Pressable
              accessibilityRole="button"
              disabled={loggingOut}
              onPress={handleConfirmLogout}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryButtonText}>
                {loggingOut ? 'Logging out...' : 'Log out'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              disabled={loggingOut}
              onPress={handleStaySignedIn}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.buttonSpacing,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Stay signed in</Text>
            </Pressable>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 19,
    paddingVertical: 12,
    backgroundColor: colors.white,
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
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: colors.navy,
    marginRight: 12,
  },
  brandCopy: {
    flex: 1,
  },
  brandName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 21,
  },
  brandRole: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 2,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 19,
    paddingVertical: 12,
    backgroundColor: colors.white,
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
  detailHeaderTitleWrap: {
    flex: 1,
  },
  detailHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 21,
    color: colors.text,
  },
  detailHeaderBrand: {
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
    marginLeft: 12,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 28,
  },
  eyebrow: {
    marginTop: 4,
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  title: {
    marginTop: 8,
    color: colors.text,
    fontSize: 29,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 7,
    marginBottom: 22,
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 21,
  },
  dashboardErrorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 14,
    marginBottom: 16,
  },
  dashboardErrorText: {
    color: '#991B1B',
    fontSize: 13,
    lineHeight: 19,
  },
  retryButton: {
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingVertical: 6,
  },
  retryButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyListText: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    paddingVertical: 8,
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
    marginBottom: 16,
  },
  completedDetailCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  statusPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  completedSummaryLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginTop: 12,
    marginBottom: 4,
  },
  completedSummaryBody: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.secondary,
  },
  backActionBtn: {
    backgroundColor: colors.lightBlue,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backActionBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.blue,
  },
  continueCard: {
    backgroundColor: colors.navyCard,
    borderRadius: 20,
    padding: 18,
  },
  continueTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  continueEyebrow: {
    color: '#BFD5FF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  continueTitle: {
    marginTop: 10,
    color: colors.white,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
  },
  continueMeta: {
    marginTop: 8,
    color: '#D9E5F7',
    fontSize: 12,
    lineHeight: 17,
  },
  resumeButton: {
    marginTop: 16,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.navyButton,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  resumeButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
  sectionHeading: {
    marginTop: 27,
    marginBottom: 12,
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  glanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  glanceCard: {
    width: '48%',
    flexGrow: 1,
    minWidth: '45%',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 13,
  },
  glanceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  glanceValue: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '800',
  },
  glanceIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glanceLabel: {
    marginTop: 6,
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 17,
  },
  listStack: {
    gap: 10,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 76,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 13,
  },
  rowIconBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    marginHorizontal: 12,
  },
  rowTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  rowMeta: {
    marginTop: 3,
    color: colors.secondary,
    fontSize: 12,
  },
  scoreBadge: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: colors.amberBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  scoreBadgeText: {
    color: colors.amberText,
    fontSize: 12,
    fontWeight: '700',
  },
  quizKicker: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: colors.blue,
  },
  quizHeroTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 36,
    marginTop: 6,
  },
  quizSubjectSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.secondary,
    marginTop: 4,
    marginBottom: 16,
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
    color: colors.purple,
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
    marginBottom: 6,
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
  setupHelperNote: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.secondary,
    marginTop: 12,
  },
  generateQuizBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.blue,
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 14,
  },
  generateQuizBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  historyCard: {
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
  historyIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyBody: {
    flex: 1,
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
    marginBottom: 6,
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
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tab: {
    minWidth: 54,
    alignItems: 'center',
    gap: 3,
  },
  activeTabPill: {
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 16,
  },
  scanTabBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTabText: {
    color: colors.blue,
    fontSize: 10,
    fontWeight: '800',
  },
  tabText: {
    color: colors.secondary,
    fontSize: 10,
    fontWeight: '600',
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
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  sheetSubtitle: {
    marginTop: 5,
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
  },
  profileCard: {
    marginTop: 14,
    marginBottom: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  profileEmail: {
    marginTop: 3,
    color: colors.secondary,
    fontSize: 12,
  },
  primaryButton: {
    alignSelf: 'stretch',
    marginTop: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryButton: {
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSpacing: {
    marginTop: 10,
  },
  secondaryButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '700',
  },
  signedOutCard: {
    padding: 20,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  checkCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.softGreenBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signedOutTitle: {
    marginTop: 14,
    color: colors.text,
    fontSize: 19,
    fontWeight: '800',
  },
  signedOutText: {
    marginTop: 6,
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
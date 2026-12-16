import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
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

const colors = {
  navy: '#1C3A60',
  text: '#172A45',
  secondary: '#586F8C',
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

const PROGRESS_SUMMARY = {
  completedCount: 8,
  viewedCount: 12,
  subjectsCount: 3,
  progressPercent: 67,
};

const QUESTION_TYPES = ['Multiple Choice', 'True/False', 'Identification'];
const DIFFICULTIES = ['Medium', 'Easy', 'Hard'];
const QUESTION_COUNTS = [5, 10, 15, 20];

const RECENT_QUIZ_HISTORY = [
  {
    id: 'qh-1',
    scoreLabel: '80%  ·  4 of 5 correct',
    meta: 'Multiple Choice · Medium · Dec 5',
    icon: 'checkmark',
  },
  {
    id: 'qh-2',
    scoreLabel: '40%  ·  2 of 5 correct',
    meta: 'True/False · Easy · Dec 2',
    icon: 'radio-button-on-outline',
  },
  {
    id: 'qh-3',
    scoreLabel: '80%  ·  8 of 10 correct',
    meta: 'Multiple Choice · Medium · Nov 30',
    icon: 'checkmark',
  },
];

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
  const title = topic?.title || 'this topic';
  const concepts = topic?.keyConcepts || 'key concepts from the study guide';
  const firstObjective =
    topic?.objectives?.[0] || 'Apply the main lesson concepts in context.';
  const secondObjective =
    topic?.objectives?.[1] || 'Distinguish key statistical terms accurately.';

  return [
    {
      id: 'gen-1',
      question: `Which statement best reflects "${firstObjective}" for ${title}?`,
      options: [
        {
          key: 'A',
          text: `It applies ${concepts} directly to the study context.`,
        },
        {
          key: 'B',
          text: 'It ignores sample context and units completely.',
        },
        {
          key: 'C',
          text: 'It assumes every sample has zero variability.',
        },
        {
          key: 'D',
          text: 'It replaces empirical evidence with guesswork.',
        },
      ],
      correctKey: 'A',
      correctAnswerText: `It applies ${concepts} directly to the study context.`,
      explanation: `Focus on ${concepts} when interpreting results for ${title}.`,
    },
    {
      id: 'gen-2',
      question: `Which point supports "${secondObjective}"?`,
      options: [
        {
          key: 'A',
          text: 'Comparing definitions and assumptions before drawing conclusions.',
        },
        {
          key: 'B',
          text: 'Treating all estimates as exact population parameters.',
        },
        {
          key: 'C',
          text: 'Dropping measurement units from final interpretations.',
        },
        {
          key: 'D',
          text: 'Skipping worked examples before evaluating findings.',
        },
      ],
      correctKey: 'A',
      correctAnswerText:
        'Comparing definitions and assumptions before drawing conclusions.',
      explanation:
        'Careful comparison prevents common misinterpretations in applied analysis.',
    },
    {
      id: 'gen-3',
      question: `What should you check first when reviewing materials for ${title}?`,
      options: [
        { key: 'A', text: 'Only the final page number' },
        {
          key: 'B',
          text: 'How the core concepts and terms relate to the problem setup',
        },
        { key: 'C', text: 'Whether font size is bold' },
        { key: 'D', text: 'Nothing before the exam' },
      ],
      correctKey: 'B',
      correctAnswerText:
        'How the core concepts and terms relate to the problem setup',
      explanation:
        'Connecting definitions to the problem context makes each step clearer.',
    },
    {
      id: 'gen-4',
      question: `Why are worked examples helpful before taking a quiz on ${title}?`,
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
      id: 'gen-5',
      question: `Which key concept area is central to ${title}?`,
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
  ];
}

const TOPIC_HISTORY = [
  {
    id: 'h-1',
    title: 'Interpreting confidence intervals',
    meta: 'Applied Statistics · Week 4',
    courseCode: 'STAT 204',
    weekLabel: 'WEEK 4',
    subjectTitle: 'Applied Statistics for Health and Social Sciences',
    badgeText: 'Viewed · 80%',
    badgeBg: colors.lightBlue,
    badgeColor: colors.blue,
    statusPillText: 'Viewed',
    statusPillBg: colors.lightBlue,
    statusPillColor: colors.blue,
    latestQuizScore: '80%',
    showQuizSection: true,
    icon: 'time-outline',
    summary:
      'A confidence interval expresses the precision of an estimate. Use this lesson to practice writing an interpretation in context.',
    objectives: [
      'Interpret interval endpoints in context.',
      'Distinguish confidence level from probability.',
    ],
    instructions:
      'Read the guide, then try the worked examples before starting the quiz.',
    keyConcepts: 'Point estimate · Margin of error · Confidence level',
    questions: CONFIDENCE_INTERVAL_QUESTIONS,
  },
  {
    id: 'h-2',
    title: 'Sampling distributions',
    meta: 'Applied Statistics · Week 4',
    courseCode: 'STAT 204',
    weekLabel: 'WEEK 4',
    subjectTitle: 'Applied Statistics for Health and Social Sciences',
    badgeText: 'Viewed · 54%',
    badgeBg: colors.amberBg,
    badgeColor: colors.amberText,
    statusPillText: 'Viewed',
    statusPillBg: colors.lightBlue,
    statusPillColor: colors.blue,
    latestQuizScore: '54%',
    showQuizSection: true,
    icon: 'radio-button-on-outline',
    summary:
      'Explore how sample statistics vary across repeated random samples drawn from the same population.',
    objectives: [
      'Describe the shape, center, and spread of a sampling distribution.',
      'Identify how sample size affects variability.',
    ],
    instructions:
      'Review the sampling notes and complete the practice items before taking the quiz.',
    keyConcepts: 'Sampling distribution · Sample mean · Variability',
  },
  {
    id: 'h-3',
    title: 'Reading a research abstract',
    meta: 'Research Methods · Week 3',
    courseCode: 'RES 210',
    weekLabel: 'WEEK 3',
    subjectTitle: 'Research Methods and Academic Writing',
    badgeText: 'Completed · 80%',
    badgeBg: colors.softGreenBg,
    badgeColor: colors.green,
    statusPillText: 'Completed',
    statusPillBg: colors.softGreenBg,
    statusPillColor: colors.green,
    latestQuizScore: '80%',
    showQuizSection: false,
    icon: 'checkmark',
    summary:
      'Identify the research question, study methods, and key result in a scholarly abstract.',
  },
];

export default function ProgressStudent() {
  const [selectedTopic, setSelectedTopic] = useState(null);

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

  const [accountInfo, setAccountInfo] = useState({
    fullName: 'Isabella Marie Del Rosario-Mendoza',
    email: 'isabella.mendoza@northbridge.edu',
  });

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
            : [user?.first_name ?? user?.firstName, user?.last_name ?? user?.lastName]
                .filter((v) => typeof v === 'string' && v.trim())
                .join(' ')
                .trim();

        const resolvedFirst =
          user?.first_name ??
          user?.firstName ??
          (fullName ? fullName.split(/\s+/)[0] : '');

        if (!isMounted) return;

        setAccountInfo({
          fullName: fullName || resolvedFirst || 'Student User',
          email:
            typeof user?.email === 'string' && user.email.trim()
              ? user.email.trim()
              : 'student@scanfusion.edu',
        });
      } catch (error) {
        console.error('Could not load student profile:', error);
      }
    };

    loadStudentProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const currentQuestion = quizQuestions[currentQuestionIdx] || null;
  const totalQuizQuestions = quizQuestions.length || questionCount;

  const progressPercent = useMemo(() => {
    if (!totalQuizQuestions) return 0;
    return Math.round(((currentQuestionIdx + 1) / totalQuizQuestions) * 100);
  }, [currentQuestionIdx, totalQuizQuestions]);

  const handleOpenTopic = (item) => {
    setQuizStage(null);
    setSubmitConfirmOpen(false);
    setSubmittedAttempt(null);
    setSelectedTopic(item);
  };

  const handleOpenQuizSetup = () => {
    setSubmitConfirmOpen(false);
    setSubmittedAttempt(null);
    setQuizStage('setup');
  };

  const handleGenerateQuiz = () => {
    const baseQuestions =
      Array.isArray(selectedTopic?.questions) && selectedTopic.questions.length > 0
        ? selectedTopic.questions
        : buildQuestionsForTopic(selectedTopic);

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
        <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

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

    if (selectedTopic) {
      return (
        <View style={styles.detailHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setSelectedTopic(null)}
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
    if (quizStage === 'setup') {
      return (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.topicKicker}>AI QUIZ / CONFIGURE</Text>
          <Text style={styles.topicHeroTitle}>Build your quiz</Text>
          <Text style={styles.topicSubjectSubtitle}>
            {selectedTopic?.title || 'Interpreting confidence intervals'}
          </Text>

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

          <Text style={styles.sectionTitle}>Recent quiz history</Text>
          <View style={styles.historyList}>
            {RECENT_QUIZ_HISTORY.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.historyCard}
                activeOpacity={0.85}
                onPress={handleGenerateQuiz}
              >
                <View style={styles.iconBox}>
                  <Ionicons name={item.icon} size={21} color={colors.blue} />
                </View>

                <View style={styles.historyBody}>
                  <Text style={styles.historyTitle}>{item.scoreLabel}</Text>
                  <Text style={styles.historyMeta}>{item.meta}</Text>
                </View>

                <Ionicons name="chevron-forward" size={18} color={colors.blue} />
              </TouchableOpacity>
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
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.topicKicker}>
            {selectedTopic?.courseCode || 'STAT 204'} / PRACTICE
          </Text>
          <Text style={styles.topicHeroTitle}>
            {selectedTopic?.title || 'Interpreting confidence intervals'}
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
          contentContainerStyle={styles.scrollContent}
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

          <Text style={styles.sectionTitle}>Question-by-question feedback</Text>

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
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.topicKicker}>
            {selectedTopic.courseCode} / {selectedTopic.weekLabel}
          </Text>
          <Text style={styles.topicHeroTitle}>{selectedTopic.title}</Text>
          <Text style={styles.topicSubjectSubtitle}>
            {selectedTopic.subjectTitle}
          </Text>

          {selectedTopic.showQuizSection ? (
            <View style={styles.progressDetailCard}>
              <View style={styles.progressDetailTop}>
                <Text style={styles.progressDetailHeading}>Your progress</Text>
                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: selectedTopic.statusPillBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: selectedTopic.statusPillColor },
                    ]}
                  >
                    {selectedTopic.statusPillText}
                  </Text>
                </View>
              </View>

              <Text style={styles.latestScoreText}>
                Latest quiz score: {selectedTopic.latestQuizScore}
              </Text>

              <TouchableOpacity
                style={styles.takeQuizBtn}
                activeOpacity={0.85}
                onPress={handleOpenQuizSetup}
              >
                <Ionicons name="flash" size={17} color={colors.white} />
                <Text style={styles.takeQuizBtnText}>Take Quiz</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.completedDetailCard}>
              <View
                style={[
                  styles.statusPill,
                  { backgroundColor: selectedTopic.statusPillBg },
                ]}
              >
                <Text
                  style={[
                    styles.statusPillText,
                    { color: selectedTopic.statusPillColor },
                  ]}
                >
                  {selectedTopic.statusPillText}
                </Text>
              </View>

              <Text style={styles.completedSummaryLabel}>Instructor summary</Text>
              <Text style={styles.completedSummaryBody}>
                {selectedTopic.summary}
              </Text>
            </View>
          )}

          {selectedTopic.showQuizSection ? (
            <>
              <Text style={styles.sectionTitle}>Topic overview</Text>
              <View style={styles.overviewCard}>
                <Text style={styles.overviewLabel}>Instructor summary</Text>
                <Text style={styles.overviewBody}>{selectedTopic.summary}</Text>

                <Text style={styles.overviewLabel}>Learning objectives</Text>
                {(selectedTopic.objectives || []).map((obj, idx) => (
                  <Text
                    key={`${selectedTopic.id}-obj-${idx}`}
                    style={styles.bulletItem}
                  >
                    •  {obj}
                  </Text>
                ))}

                <Text style={styles.overviewLabel}>Study instructions</Text>
                <Text style={styles.overviewBody}>
                  {selectedTopic.instructions}
                </Text>

                <Text style={styles.overviewLabel}>Key concepts</Text>
                <Text style={styles.overviewBodyLast}>
                  {selectedTopic.keyConcepts}
                </Text>
              </View>
            </>
          ) : null}

          <TouchableOpacity
            style={styles.backActionBtn}
            activeOpacity={0.85}
            onPress={() => setSelectedTopic(null)}
          >
            <Text style={styles.backActionBtnText}>Back</Text>
          </TouchableOpacity>
        </ScrollView>
      );
    }

    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>LEARNING JOURNEY</Text>
        <Text style={styles.title}>My Progress</Text>
        <Text style={styles.subtitle}>
          Keep track of the topics you&apos;ve explored and completed.
        </Text>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>
            {PROGRESS_SUMMARY.completedCount} topics completed
          </Text>
          <Text style={styles.summarySub}>
            {PROGRESS_SUMMARY.viewedCount} topics viewed across{' '}
            {PROGRESS_SUMMARY.subjectsCount} enrolled subjects
          </Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${PROGRESS_SUMMARY.progressPercent}%` },
              ]}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Topic history</Text>

        <View style={styles.historyList}>
          {TOPIC_HISTORY.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.historyCard}
              activeOpacity={0.85}
              onPress={() => handleOpenTopic(item)}
            >
              <View style={styles.iconBox}>
                <Ionicons name={item.icon} size={21} color={colors.blue} />
              </View>

              <View style={styles.historyBody}>
                <Text style={styles.historyTitle}>{item.title}</Text>
                <Text style={styles.historyMeta}>{item.meta}</Text>
                <View style={[styles.badge, { backgroundColor: item.badgeBg }]}>
                  <Text style={[styles.badgeText, { color: item.badgeColor }]}>
                    {item.badgeText}
                  </Text>
                </View>
              </View>

              <Ionicons name="chevron-forward" size={18} color={colors.blue} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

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
          activeOpacity={0.75}
          onPress={() => router.replace('/students/learn_student')}
        >
          <Ionicons name="book-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Learn</Text>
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
          activeOpacity={0.85}
          onPress={() => {
            setQuizStage(null);
            setSelectedTopic(null);
          }}
        >
          <View style={styles.activePill}>
            <Ionicons name="bar-chart" size={20} color={colors.blue} />
          </View>
          <Text style={styles.activeTabText}>Progress</Text>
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
  pressed: {
    opacity: 0.78,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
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
    marginTop: 4,
    marginBottom: 16,
  },
  summaryCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  summarySub: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondary,
    marginBottom: 12,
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
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 10,
  },
  historyList: {
    gap: 10,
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
  iconBox: {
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
  historyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 20,
  },
  historyMeta: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
    marginBottom: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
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
  completedDetailCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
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
  overviewCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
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
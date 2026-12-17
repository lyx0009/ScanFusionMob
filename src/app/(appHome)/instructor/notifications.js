import { useState } from 'react';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppButton,
  Card,
  EmptyState,
  IconPlate,
  LoadingCard,
  NoticeBanner,
  colors,
} from '../../../components/InstructorUI';
import { InstructorScreenHeader } from '../../../components/InstructorScreens';
import { useInstructor } from '../../../components/InstructorContext';

/**
 * The instructor API has no dedicated /notifications endpoint yet, so the
 * inbox mirrors the dashboard's recent student activity feed.
 */
function buildNotifications(activity) {
  return (activity ?? []).map((item, index) => {
    const isCompleted = item.status === 'completed';
    const action = isCompleted ? 'completed' : 'viewed';
    return {
      id: item.id ?? `notification-${index}`,
      title: `${item.studentName} ${action} ${item.topicTitle || 'a topic'}`,
      meta: [item.subjectCode || item.subjectName, item.timeLabel].filter(Boolean).join('  ·  '),
      read: index > 0,
      subjectId: item.subjectId ?? null,
    };
  });
}

function NotificationRow({ item, isLast, onPress }) {
  return (
    <Card style={[styles.row, isLast && styles.rowLast]}>
      <IconPlate
        name={item.read ? 'notifications-outline' : 'notifications'}
        size={36}
        tone={item.read ? 'blue' : 'orange'}
      />
      <View style={styles.rowCopy}>
        <Text style={[styles.rowTitle, !item.read && styles.rowTitleUnread]} numberOfLines={2}>
          {item.title}
        </Text>
        {item.meta ? (
          <Text style={styles.rowMeta} numberOfLines={2}>
            {item.meta}
          </Text>
        ) : null}
      </View>
      {!item.read ? <View style={styles.unreadDot} /> : null}
      <AppButton label="Open" variant="secondary" compact onPress={onPress} />
    </Card>
  );
}

export default function Notifications() {
  const { loading, refreshing, errorMessage, activity, refresh } = useInstructor();
  const [dismissedError, setDismissedError] = useState(false);
  const isInitialLoading = loading && !refreshing;
  const notifications = buildNotifications(activity);

  return (
    <View style={styles.screen}>
      <InstructorScreenHeader
        eyebrow="INBOX"
        title="Notifications"
        subtitle="Recent activity across your subjects"
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/instructor/instructorDashboard'))}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setDismissedError(false);
              refresh();
            }}
            tintColor={colors.blue}
          />
        }
      >
        {errorMessage && !dismissedError ? (
          <NoticeBanner
            tone="red"
            message={errorMessage}
            actionLabel="Dismiss"
            onAction={() => setDismissedError(true)}
          />
        ) : null}

        {isInitialLoading ? (
          <LoadingCard lines={3} />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon="notifications-outline"
            title="You’re all caught up"
            description="Recent student activity across your subjects will appear here."
            tone="blue"
          />
        ) : (
          notifications.map((item, index) => (
            <NotificationRow
              key={item.id ?? `notification-${index}`}
              item={item}
              isLast={index === notifications.length - 1}
              onPress={() =>
                router.push({
                  pathname: item.subjectId ? '/instructor/subjectDetail' : '/instructor/notifications',
                  params: item.subjectId ? { id: String(item.subjectId) } : {},
                })
              }
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 12 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  rowLast: {},
  rowCopy: { flex: 1, gap: 3 },
  rowTitle: { color: colors.text, fontSize: 14, fontWeight: '600', lineHeight: 19 },
  rowTitleUnread: { fontWeight: '700' },
  rowMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.blue },
});

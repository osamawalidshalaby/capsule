// ═══════════════════════════════════════════════════════════
// هيكل الصفحة الموحد + العنوان الرئيسي للشاشة
//
// منقول من lib/widgets/journal_layout.dart:
//   PageWrapper  → خلفية ورق الدفتر + هوامش + SafeArea + تمرير
//   PageHeading  → العنوان الصغير فوق (eyebrow) + العنوان الكبير + الوصف
// ═══════════════════════════════════════════════════════════

import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, TextStyles, Fonts } from '../lib/theme';

export function PageWrapper({
  children,
  style,
  scroll = true,
  refreshControl,
  contentContainerStyle,
  ...rest
}) {
  const insets = useSafeAreaInsets();

  // الحشو الموحد — بيحترم شريط الحالة والنوتش وشريط التنقل السفلي
  const padding = {
    paddingTop: insets.top + Spacing.xl,
    paddingBottom: insets.bottom + Spacing.xxxl,
    paddingLeft: Math.max(insets.left, Spacing.lg),
    paddingRight: Math.max(insets.right, Spacing.lg),
  };

  // شاشة ثابتة بدون تمرير
  if (!scroll) {
    return <View style={[styles.page, padding, style]}>{children}</View>;
  }

  // شاشة قابلة للتمرير — ScrollView واحد فقط لكل صفحة
  return (
    <ScrollView
      style={[styles.page, style]}
      contentContainerStyle={[styles.content, padding, contentContainerStyle]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
      {...rest}
    >
      {children}
    </ScrollView>
  );
}

export function PageHeading({ eyebrow, title, description, trailing, style }) {
  return (
    <View style={[styles.heading, style]}>
      {eyebrow ? (
        <View style={styles.eyebrowRow}>
          <View style={styles.eyebrowRule} />
          <Text style={styles.eyebrow}>{eyebrow}</Text>
        </View>
      ) : null}
      <View style={styles.titleRow}>
        <Text style={[TextStyles.screenTitle, styles.title]}>{title}</Text>
        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      </View>
      {description ? <Text style={styles.description}>{description}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flexGrow: 1,
  },
  heading: {
    marginBottom: Spacing.lg,
  },
  eyebrowRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  eyebrowRule: {
    width: 24,
    height: 3,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primary,
  },
  eyebrow: {
    fontSize: 13,
    fontFamily: Fonts.semiBold,
    color: Colors.primary,
  },
  titleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    flexWrap: 'wrap',
  },
  title: {
    flexShrink: 1,
    flexGrow: 1,
  },
  trailing: {
    flexShrink: 0,
  },
  description: {
    ...TextStyles.bodySecondary,
    marginTop: Spacing.sm,
  },
});

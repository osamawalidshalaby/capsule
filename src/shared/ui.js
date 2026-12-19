// مكوّنات الواجهة المشتركة بين كل الصفحات
import { ToastAndroid, Platform, Alert, StyleSheet, Text, View, ActivityIndicator, Pressable, TextInput, ScrollView } from 'react-native';
import { Colors, Spacing, TextStyles, Shadows, Fonts } from '../lib/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

// ── رسالة سريعة للمستخدم ──
export function showMessage(message) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.LONG);
  } else {
    Alert.alert(message);
  }
}

// ── شارة الحالة ──
export function StatusBadge({ label, color, backgroundColor, style }) {
  return (
    <View style={[statusBadgeStyles.badge, { backgroundColor: backgroundColor || Colors.neutralLight }, style]}>
      <Text style={[statusBadgeStyles.text, { color: color || Colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const statusBadgeStyles = StyleSheet.create({
  badge: {
    borderRadius: Spacing.radiusFull,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    alignSelf: 'flex-start',
  },
  text: {
    ...TextStyles.badge,
    color: Colors.textSecondary,
  },
});

// ── لوجو كبسولة ──
export function CapsuleLogo({ size = 48, style }) {
  return (
    <View
      style={[
        logoStyles.circle,
        { width: size, height: size },
        style,
      ]}
    >
      {/* الكبسولة نفسها — مستطيل بحواف دائرية مايل، نصين بلونين */}
      <View style={[logoStyles.capsule, { width: size * 0.55, height: size * 0.26 }]}>
        <View style={[logoStyles.half, { backgroundColor: Colors.primary, borderTopRightRadius: 99, borderBottomRightRadius: 99 }]} />
        <View style={[logoStyles.half, { backgroundColor: Colors.primaryLight }]} />
      </View>
    </View>
  );
}

const logoStyles = StyleSheet.create({
  circle: {
    borderRadius: 999,
    backgroundColor: '#F7F0E2', // نفس لون خلفية اللوجو في فلاتر
    alignItems: 'center',
    justifyContent: 'center',
  },
  capsule: {
    flexDirection: 'row',
    borderRadius: 99,
    overflow: 'hidden',
    transform: [{ rotate: '-45deg' }],
  },
  half: {
    flex: 1,
  },
});

// ── زر التطبيق ──
const VARIANTS = {
  primary: { bg: Colors.primary, text: '#FFFFFF', border: null },
  secondary: { bg: Colors.surface, text: Colors.primary, border: Colors.border },
  danger: { bg: Colors.danger, text: '#FFFFFF', border: null },
  ghost: { bg: 'transparent', text: Colors.primary, border: null },
};

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  compact = false,
  icon,
  style,
  textStyle,
}) {
  const colors = VARIANTS[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        buttonStyles.button,
        compact ? buttonStyles.compact : null,
        { backgroundColor: colors.bg },
        colors.border ? { borderWidth: 1, borderColor: colors.border } : null,
        variant === 'primary' && !inactive ? Shadows.card : null,
        pressed && !inactive ? buttonStyles.pressed : null,
        inactive ? buttonStyles.inactive : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <View style={buttonStyles.content}>
          {icon ? (
            <Ionicons name={icon} size={compact ? 18 : 20} color={colors.text} />
          ) : null}
          <Text
            numberOfLines={1}
            style={[
              buttonStyles.text,
              compact ? buttonStyles.compactText : null,
              { color: colors.text },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const buttonStyles = StyleSheet.create({
  // 52px زي فلاتر — مساحة ضغط كبيرة مريحة لكبار السن
  button: {
    height: 52,
    borderRadius: Spacing.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  compact: {
    height: 44,
    borderRadius: Spacing.radiusSm + 2,
    paddingHorizontal: Spacing.md,
  },
  content: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    maxWidth: '100%',
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  inactive: {
    opacity: 0.55,
  },
  text: {
    ...TextStyles.button,
    flexShrink: 1,
  },
  compactText: {
    fontSize: 15,
  },
});

// ── حقل الإدخال ──
export function AppTextField({
  label,
  value,
  onChangeText,
  error,
  secureTextEntry = false,
  multiline = false,
  keyboardType = 'default',
  placeholder,
  ltr = false, // حقول زي البريد الإلكتروني بتتكتب إنجليزي
  style,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);
  const isPassword = secureTextEntry;

  return (
    <View style={[fieldStyles.container, style]}>
      <Text style={[fieldStyles.label, focused ? fieldStyles.labelFocused : null]}>{label}</Text>
      <View>
        <TextInput
          style={[
            fieldStyles.input,
            multiline ? fieldStyles.multiline : null,
            ltr ? fieldStyles.ltr : null,
            isPassword ? fieldStyles.passwordInput : null,
            focused ? fieldStyles.inputFocused : null,
            error ? fieldStyles.inputError : null,
          ]}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={Colors.placeholder}
          secureTextEntry={isPassword && !showPassword}
          multiline={multiline}
          keyboardType={keyboardType}
          textAlignVertical={multiline ? 'top' : 'center'}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setShowPassword(!showPassword)}
            style={fieldStyles.eyeButton}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={focused ? Colors.primary : Colors.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={fieldStyles.errorRow}>
          <Ionicons name="alert-circle" size={14} color={Colors.danger} />
          <Text style={fieldStyles.error}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    ...TextStyles.body,
    fontFamily: Fonts.semiBold,
    marginBottom: Spacing.sm,
  },
  labelFocused: {
    color: Colors.primaryDark,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
    borderColor: Colors.borderSoft,
    paddingHorizontal: Spacing.lg,
    height: 54,
    fontSize: 16,
    fontFamily: Fonts.regular,
    color: Colors.textPrimary,
  },
  inputFocused: {
    borderColor: Colors.primary,
    backgroundColor: '#FCFEFD',
  },
  multiline: {
    height: 'auto',
    minHeight: 96,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  ltr: {
    textAlign: 'left',
  },
  passwordInput: {
    paddingLeft: 48,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  eyeButton: {
    position: 'absolute',
    left: Spacing.md,
    top: 0,
    bottom: 0,
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  error: {
    ...TextStyles.small,
    color: Colors.danger,
    flexShrink: 1,
  },
});

// ── رسالة القايمة الفاضية ──
export function EmptyState({ icon, title, message, buttonTitle, onButtonPress }) {
  return (
    <View style={emptyStateStyles.card}>
      <View style={emptyStateStyles.iconBox}>
        <Ionicons name={icon} size={34} color={Colors.primary} />
      </View>
      <Text style={emptyStateStyles.title}>{title}</Text>
      <Text style={emptyStateStyles.message}>{message}</Text>
      {buttonTitle && onButtonPress ? (
        <AppButton title={buttonTitle} onPress={onButtonPress} style={emptyStateStyles.button} />
      ) : null}
    </View>
  );
}

const emptyStateStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xxl,
    alignItems: 'center',
    ...Shadows.card,
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    ...TextStyles.cardTitle,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  message: {
    ...TextStyles.bodySecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.lg,
  },
  button: {
    alignSelf: 'stretch',
  },
});

// ── غلاف الصفحة والعنوان ──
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
    return <View style={[pageWrapperStyles.page, padding, style]}>{children}</View>;
  }

  // شاشة قابلة للتمرير — ScrollView واحد فقط لكل صفحة
  return (
    <ScrollView
      style={[pageWrapperStyles.page, style]}
      contentContainerStyle={[pageWrapperStyles.content, padding, contentContainerStyle]}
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
    <View style={[pageWrapperStyles.heading, style]}>
      {eyebrow ? (
        <View style={pageWrapperStyles.eyebrowRow}>
          <View style={pageWrapperStyles.eyebrowRule} />
          <Text style={pageWrapperStyles.eyebrow}>{eyebrow}</Text>
        </View>
      ) : null}
      <View style={pageWrapperStyles.titleRow}>
        <Text style={[TextStyles.screenTitle, pageWrapperStyles.title]}>{title}</Text>
        {trailing ? <View style={pageWrapperStyles.trailing}>{trailing}</View> : null}
      </View>
      {description ? <Text style={pageWrapperStyles.description}>{description}</Text> : null}
    </View>
  );
}

const pageWrapperStyles = StyleSheet.create({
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
    width: 20,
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
    lineHeight: 22,
  },
});

// ── رأس الصفحات الفرعية ──
export function ScreenHeader({ title, subtitle, onBack, right, style }) {
  const router = useRouter();

  function goBack() {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/home');
    }
  }

  return (
    <View style={[screenHeaderStyles.wrap, style]}>
      <View style={screenHeaderStyles.row}>
        <Pressable
          onPress={goBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="رجوع"
          style={({ pressed }) => [screenHeaderStyles.backButton, pressed ? screenHeaderStyles.pressed : null]}
        >
          <Ionicons name="arrow-forward" size={22} color={Colors.textPrimary} />
        </Pressable>

        <View style={screenHeaderStyles.titleWrap}>
          <Text style={TextStyles.screenTitle}>{title}</Text>
          {subtitle ? <Text style={screenHeaderStyles.subtitle}>{subtitle}</Text> : null}
        </View>

        {right ? <View style={screenHeaderStyles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const screenHeaderStyles = StyleSheet.create({
  wrap: {
    marginBottom: Spacing.xl,
  },
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  subtitle: {
    ...TextStyles.bodySecondary,
    fontFamily: Fonts.semiBold,
    marginTop: 2,
  },
  right: {
    flexShrink: 0,
  },
});

// ── عنوان القسم ──
export function SectionHeader({ title, action, style }) {
  return (
    <View style={[sectionHeaderStyles.row, style]}>
      <View style={sectionHeaderStyles.titleRow}>
        <View style={sectionHeaderStyles.rule} />
        <Text style={sectionHeaderStyles.title}>{title}</Text>
      </View>
      {action}
    </View>
  );
}

const sectionHeaderStyles = StyleSheet.create({
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    flexShrink: 1,
  },
  rule: {
    width: 18,
    height: 3,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primary,
  },
  title: {
    ...TextStyles.heading,
    flexShrink: 1,
  },
});

// ── شرائح الأمراض المزمنة ──
export function ConditionChips({ conditions, selected, onToggle }) {
  return (
    <View style={conditionChipsStyles.row}>
      {conditions.map((condition) => {
        const isSelected = selected.includes(condition.key);
        return (
          <Pressable
            key={condition.key}
            onPress={() => onToggle(condition.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            style={({ pressed }) => [
              conditionChipsStyles.chip,
              isSelected ? conditionChipsStyles.chipSelected : null,
              pressed ? conditionChipsStyles.pressed : null,
            ]}
          >
            <Ionicons
              name={condition.icon}
              size={18}
              color={isSelected ? Colors.primaryDark : Colors.textSecondary}
            />
            <Text style={[conditionChipsStyles.chipText, isSelected ? conditionChipsStyles.chipTextSelected : null]}>
              {condition.label}
            </Text>
            {isSelected ? (
              <Ionicons name="checkmark-circle" size={17} color={Colors.primary} />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const conditionChipsStyles = StyleSheet.create({
  row: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    borderWidth: 1.5,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    height: 44,
  },
  chipSelected: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  pressed: {
    opacity: 0.8,
  },
  chipText: {
    fontSize: 15,
    fontFamily: Fonts.semiBold,
    color: Colors.textSecondary,
  },
  chipTextSelected: {
    color: Colors.primaryDark,
    fontFamily: Fonts.bold,
  },
});

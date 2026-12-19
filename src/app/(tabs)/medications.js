// ── خريطة الصفحة ──
// المسار: /medications
// يقرأ/يكتب: medicationService, settingsService
// الجداول: medications, medication_schedules, user_settings
// المكوّنات: PageHeading, MedicationCard, EmptyState, AppButton

// ═══════════════════════════════════════════════════════════
// شاشة «أدويتي» — قايمة كل الأدوية بأرقام
//
// منقولة من lib/screens/medications_screen.dart في فلاتر.
// أي تعديل هنا (إضافة/إيقاف/حذف) بنعيد جدولة إشعارات الأدوية
// فوراً عشان التذكيرات تفضل متطابقة مع القاعدة.
// ═══════════════════════════════════════════════════════════

import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, StyleSheet, Text, View, Pressable, Switch } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { medicationService, settingsService } from '../../services/api';
import { scheduleMedicationReminders } from '../../reminders';
import { Strings } from '../../lib/strings';
import { Colors, Spacing, Fonts, Shadows, TextStyles } from '../../lib/theme';
import { formatArabicNumber, formatTime12h } from '../../lib/utils';
import { showMessage, PageWrapper, PageHeading, AppButton, EmptyState } from '../../shared/ui';
import { Ionicons } from '@expo/vector-icons';

export default function MedicationsScreen() {
  const router = useRouter();
  const { userId, fullName } = useAuth();

  const [loading, setLoading] = useState(false);
  const [medications, setMedications] = useState([]);
  const [schedules, setSchedules] = useState([]);

  const loadData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [meds, scheds] = await Promise.all([
        medicationService.fetchMedications(),
        medicationService.fetchSchedules(),
      ]);
      setMedications(meds);
      setSchedules(scheds);
    } catch (error) {
      showMessage(Strings.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // بعد أي تغيير بنعيد جدولة إشعارات الأدوية كلها
  async function rescheduleReminders(meds, scheds) {
    try {
      const settings = await settingsService.fetchSettings(userId);
      await scheduleMedicationReminders(
        userId,
        fullName,
        meds,
        scheds,
        settings.medication_notifications_enabled
      );
    } catch (error) {
      // فشل الجدولة مش بيمنع المتابعة — الإشعارات بتتصلح في الجلسة الجاية
    }
  }

  async function handleToggle(medication) {
    const newValue = !medication.is_active;
    try {
      await medicationService.setActive(medication.id, newValue);
      const newMeds = medications.map((m) =>
        m.id === medication.id ? { ...m, is_active: newValue } : m
      );
      setMedications(newMeds);
      rescheduleReminders(newMeds, schedules);
    } catch (error) {
      showMessage(Strings.errorGeneric);
    }
  }

  async function handleDelete(medication) {
    Alert.alert(Strings.confirmDelete, Strings.deleteMedicationQuestion, [
      { text: Strings.cancel, style: 'cancel' },
      {
        text: Strings.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await medicationService.deleteMedication(medication.id);
            const newMeds = medications.filter((m) => m.id !== medication.id);
            const newScheds = schedules.filter(
              (s) => s.medication_id !== medication.id
            );
            setMedications(newMeds);
            setSchedules(newScheds);
            showMessage(Strings.successDeleted);
            await rescheduleReminders(newMeds, newScheds);
          } catch (error) {
            showMessage(Strings.errorGeneric);
          }
        },
      },
    ]);
  }

  return (
    <PageWrapper
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} />}
    >
      <PageHeading
        eyebrow="دليل العلاج"
        title={Strings.myMedications}
        trailing={
          <AppButton
            title={Strings.addMedication}
            icon="add"
            compact
            onPress={() => router.push('/medication-form')}
          />
        }
      />

      {loading ? (
        <ActivityIndicator
          style={{ marginTop: Spacing.xxl }}
          size="large"
          color={Colors.primary}
        />
      ) : null}

      {/* مفيش أدوية؟ بنقول للمستخدم يبدأ */}
      {!loading && medications.length === 0 ? (
        <EmptyState
          icon="medkit-outline"
          title={Strings.medicationEmptyTitle}
          message={Strings.medicationEmptyMessage}
          buttonTitle={Strings.addMedication}
          onButtonPress={() => router.push('/medication-form')}
        />
      ) : null}

      {!loading && medications.length > 0 ? (
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>
            {`${formatArabicNumber(medications.length)} دواء في دفترك`}
          </Text>
          <Text style={styles.summaryActive}>
            {`${formatArabicNumber(medications.filter((m) => m.is_active).length)} تذكير مفعّل`}
          </Text>
        </View>
      ) : null}

      <View style={styles.list}>
        {medications.map((medication, index) => (
          <MedicationCard
            key={medication.id}
            medication={medication}
            schedules={schedules}
            indexNumber={index + 1}
            onToggle={() => handleToggle(medication)}
            onEdit={() =>
              router.push({ pathname: '/medication-form', params: { id: medication.id } })
            }
            onDelete={() => handleDelete(medication)}
          />
        ))}
      </View>
    </PageWrapper>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  summaryText: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
    color: Colors.textSecondary,
  },
  summaryActive: {
    fontSize: 13,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
  },
  list: {
    gap: Spacing.md,
  },
});

// ── كارت الدواء ──
function MedicationCard({
  medication,
  schedules,
  onToggle,
  onEdit,
  onDelete,
  indexNumber,
}) {
  // أوقات التذكير المفعلة بس — مرتبة
  const times = schedules
    .filter((s) => s.is_enabled && s.medication_id === medication.id)
    .map((s) => s.reminder_time)
    .sort();

  const active = medication.is_active;

  return (
    <View style={[cardStyles.card, active ? null : cardStyles.cardInactive]}>
      {/* الرقم + الاسم */}
      <View style={cardStyles.header}>
        <View style={[cardStyles.numberBadge, active ? null : cardStyles.numberBadgeInactive]}>
          <Text style={cardStyles.numberText}>{formatArabicNumber(indexNumber)}</Text>
        </View>
        <View style={cardStyles.headerText}>
          <Text style={[TextStyles.heading, active ? null : cardStyles.nameInactive]}>
            {medication.name}
          </Text>
          {medication.dosage && medication.dosage.length > 0 ? (
            <Text style={TextStyles.bodySecondary}>{medication.dosage}</Text>
          ) : null}
        </View>
      </View>

      {/* شرائح أوقات الجرعات */}
      <View style={cardStyles.timesBox}>
        <View style={cardStyles.timesLabelRow}>
          <Ionicons name="alarm-outline" size={16} color={Colors.primaryDark} />
          <Text style={cardStyles.timesLabel}>مواعيد الجرعات</Text>
        </View>
        <View style={cardStyles.timesRow}>
          {times.length === 0 ? (
            <Text style={TextStyles.bodySecondary}>مفيش وقت مسجل</Text>
          ) : (
            times.map((time) => (
              <View key={time} style={cardStyles.timeChip}>
                <Text style={cardStyles.timeChipText}>{formatTime12h(time)}</Text>
              </View>
            ))
          )}
        </View>
      </View>

      {medication.notes && medication.notes.length > 0 ? (
        <View style={cardStyles.notesRow}>
          <Ionicons name="document-text-outline" size={16} color={Colors.textSecondary} />
          <Text style={cardStyles.notesText}>{medication.notes}</Text>
        </View>
      ) : null}

      {/* مفتاح التذكير */}
      <View style={cardStyles.divider} />
      <View style={cardStyles.switchRow}>
        <Switch
          value={active}
          onValueChange={onToggle}
          trackColor={{ true: Colors.primary, false: Colors.border }}
          thumbColor="#FFFFFF"
        />
        <View style={cardStyles.switchTextWrap}>
          <Text style={[cardStyles.switchLabel, { color: active ? Colors.primaryDark : Colors.textSecondary }]}>
            {active ? 'التذكير مفعّل' : 'التذكير متوقف'}
          </Text>
          <Text style={cardStyles.switchHint}>
            {active ? 'هنفكرك في ميعاد كل جرعة' : 'مش هتوصلك تذكيرات للدواء ده'}
          </Text>
        </View>
      </View>

      {/* أزرار التعديل والحذف */}
      <View style={cardStyles.actionsRow}>
        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          style={({ pressed }) => [cardStyles.editButton, pressed ? cardStyles.pressed : null]}
        >
          <Ionicons name="create-outline" size={19} color={Colors.primaryDark} />
          <Text style={cardStyles.editText}>{'تعديل'}</Text>
        </Pressable>
        <Pressable
          onPress={onDelete}
          accessibilityRole="button"
          style={({ pressed }) => [cardStyles.deleteButton, pressed ? cardStyles.pressed : null]}
        >
          <Ionicons name="trash-outline" size={19} color={Colors.danger} />
          <Text style={cardStyles.deleteText}>{'حذف'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  cardInactive: {
    backgroundColor: Colors.surfaceMuted,
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  nameInactive: {
    color: Colors.textSecondary,
  },
  numberBadge: {
    minWidth: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.sm,
  },
  numberBadgeInactive: {
    backgroundColor: Colors.textSecondary,
  },
  numberText: {
    ...TextStyles.heading,
    color: Colors.surface,
  },
  timesBox: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    marginTop: Spacing.lg,
  },
  timesLabelRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  timesLabel: {
    fontSize: 13,
    fontFamily: Fonts.semiBold,
    color: Colors.primaryDark,
  },
  timesRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  timeChip: {
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusFull,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 1,
  },
  timeChipText: {
    ...TextStyles.body,
    color: Colors.primaryDark,
    fontFamily: Fonts.bold,
  },
  notesRow: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  notesText: {
    ...TextStyles.bodySecondary,
    flexShrink: 1,
    lineHeight: 21,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSoft,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  switchRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: Spacing.touchMin,
  },
  switchTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  switchLabel: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
  },
  switchHint: {
    ...TextStyles.small,
  },
  actionsRow: {
    flexDirection: 'row-reverse',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    height: 46,
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusMd,
  },
  editText: {
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    height: 46,
    backgroundColor: Colors.dangerLight,
    borderRadius: Spacing.radiusMd,
  },
  deleteText: {
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.danger,
  },
  pressed: {
    opacity: 0.8,
  },
});

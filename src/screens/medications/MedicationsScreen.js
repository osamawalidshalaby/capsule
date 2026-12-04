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
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import * as medicationService from '../../services/medicationService';
import * as settingsService from '../../services/settingsService';
import { scheduleMedicationReminders } from '../../reminders';
import { Strings } from '../../lib/strings';
import { Spacing } from '../../lib/theme';
import { showMessage } from '../../shared/showMessage';
import { PageWrapper, PageHeading } from '../../shared/PageWrapper';
import AppButton from '../../shared/AppButton';
import MedicationCard from '../../shared/MedicationCard';
import EmptyState from '../../shared/EmptyState';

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
            onPress={() => router.push('/medication-form')}
            style={{ height: 44, paddingHorizontal: Spacing.lg }}
          />
        }
      />

      {loading ? <ActivityIndicator style={{ marginTop: Spacing.xxl }} /> : null}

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
  list: {
    gap: Spacing.lg,
  },
});

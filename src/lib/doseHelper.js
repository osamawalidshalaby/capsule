// ═══════════════════════════════════════════════════════════
// منطق «جرعات النهاردة» — قلب الشاشة الرئيسية
//
// منقول من lib/models/dose_helper.dart في فلاتر.
// الفكرة: عندنا 3 مصادر بيانات:
//   1) الأدوية المفعّلة (medications)
//   2) مواعيدها (medication_schedules)
//   3) سجلات النهاردة (medication_logs)
// والدالة computeTodayDoses بتجمعهم في قائمة جرعات، لكل جرعة حالة:
//   taken/skipped → المستخدم سجل القرار
//   late          → ميعادها عدى من غير تسجيل
//   upcoming      → لسه ميعادها جاي
// ═══════════════════════════════════════════════════════════

import { Strings } from './strings';
import { Colors } from './theme';
import { parseTime, timeOn, formatDateTimeTime } from './dateTime';

// نص وشكل كل حالة — بنستخدمه في شارة الحالة على البطاقة
export const DOSE_STATUS_STYLE = {
  upcoming: { label: Strings.doseUpcoming, bg: Colors.neutralLight, color: Colors.textSecondary },
  late: { label: Strings.doseLate, bg: Colors.warningLight, color: Colors.warning },
  taken: { label: Strings.doseTaken, bg: Colors.successLight, color: Colors.success },
  skipped: { label: Strings.doseSkipped, bg: Colors.warningLight, color: Colors.warning },
};

// المجمّع اللي بيحوّل البيانات الخام لقائمة جرعات النهاردة
// medications و schedules و todayLogs دي صفوف Supabase زي ما هي
// بيرجع قائمة مرتبة حسب الوقت: { medication, schedule, scheduledAt, status, logId, timeLabel }
export function computeTodayDoses(medications, schedules, todayLogs, now) {
  const doses = [];

  for (const med of medications) {
    // بنتجاهل الأدوية المتوقفة — بتظهر في شاشة «أدويتي» بس
    if (!med.is_active) continue;

    for (const schedule of schedules) {
      // مواعيد الدواء ده بس
      if (schedule.medication_id !== med.id) continue;
      if (!schedule.is_enabled) continue;

      // بنبني وقت الجرعة النهاردة من نص "08:30"
      const t = parseTime(schedule.reminder_time);
      const scheduledAt = timeOn(now, t.hour, t.minute);

      // ندور على سجل للمستخدم عن نفس الميعاد
      let matchingLog = null;
      for (const log of todayLogs) {
        if (log.medication_id === med.id && new Date(log.scheduled_at).getTime() === scheduledAt.getTime()) {
          matchingLog = log;
          break;
        }
      }

      // تحديد الحالة: سجل؟ متأخرة؟ جاية؟
      let status;
      let logId = null;
      if (matchingLog) {
        status = matchingLog.status === 'taken' ? 'taken' : 'skipped';
        logId = matchingLog.id;
      } else if (scheduledAt.getTime() < now.getTime()) {
        status = 'late';
      } else {
        status = 'upcoming';
      }

      doses.push({
        medication: med,
        schedule,
        scheduledAt,
        status,
        logId,
        timeLabel: formatDateTimeTime(scheduledAt),
      });
    }
  }

  // ترتيب الجرعات حسب وقتها — من أول ميعاد لآخر ميعاد
  doses.sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  return doses;
}

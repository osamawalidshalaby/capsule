// ═══════════════════════════════════════════════════════════
// رسالة سريعة أسفل الشاشة (بديل SnackBar في فلاتر)
//
// أندرويد فيه Toast جاهز من النظام — أبسط بكتير من بناء واحد بإيد.
// ═══════════════════════════════════════════════════════════

import { ToastAndroid, Platform, Alert } from 'react-native';

// رسالة سريعة أسفل الشاشة — أندرويد فيه Toast جاهز من النظام
export function showMessage(message) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.LONG);
  } else {
    Alert.alert(message);
  }
}

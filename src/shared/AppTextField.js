// ═══════════════════════════════════════════════════════════
// حقل الإدخال الموحد — عنوان فوق الحقل + رسالة خطأ تحته
//
// منقول من lib/widgets/app_text_field.dart.
// secureTextEntry=true بيحوّله لحقل كلمة مرور (مع عين للإظهار).
// ═══════════════════════════════════════════════════════════

import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, TextStyles, Fonts } from '../lib/theme';

export default function AppTextField({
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
  const isPassword = secureTextEntry;

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          style={[
            styles.input,
            multiline ? styles.multiline : null,
            ltr ? styles.ltr : null,
            error ? styles.inputError : null,
          ]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.textSecondary}
          secureTextEntry={isPassword && !showPassword}
          multiline={multiline}
          keyboardType={keyboardType}
          textAlignVertical={multiline ? 'top' : 'center'}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setShowPassword(!showPassword)}
            style={styles.eyeButton}
          >
            <Ionicons
              name={showPassword ? 'eye-off' : 'eye'}
              size={22}
              color={Colors.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    ...TextStyles.body,
    marginBottom: Spacing.sm,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    height: 52,
    fontSize: 16,
    fontFamily: Fonts.regular,
    color: Colors.textPrimary,
  },
  multiline: {
    height: 'auto',
    minHeight: 80,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  ltr: {
    textAlign: 'left',
  },
  inputError: {
    borderColor: Colors.danger,
  },
  eyeButton: {
    position: 'absolute',
    left: Spacing.lg,
    top: 14,
  },
  error: {
    ...TextStyles.small,
    color: Colors.danger,
    marginTop: Spacing.sm,
  },
});

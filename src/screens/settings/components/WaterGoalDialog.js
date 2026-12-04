// ═══════════════════════════════════════════════════════════
// نافذة تغيير هدف المياه اليومي — حقل رقمي وحفظ
// ═══════════════════════════════════════════════════════════

import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import AppButton from '../../../shared/AppButton';
import AppTextField from '../../../shared/AppTextField';
import { parseFlexibleInt } from '../../../lib/validators';
import { Strings } from '../../../lib/strings';
import { Colors, Spacing, TextStyles } from '../../../lib/theme';

export default function WaterGoalDialog({ visible, currentGoal, onCancel, onSave }) {
  const [value, setValue] = useState(String(currentGoal));
  const [error, setError] = useState(null);

  function save() {
    const goal = parseFlexibleInt(value);
    // هدف معقول: من كوبين لثلاثة لترات
    if (!goal || goal < 500 || goal > 5000) {
      setError('اكتب هدف بين 500 و 5000 مل');
      return;
    }
    setError(null);
    onSave(goal);
  }

  return (
    <Modal visible={visible} transparent={true} animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.box}>
          <Text style={TextStyles.screenTitle}>{Strings.editWaterGoal}</Text>
          <Text style={[TextStyles.bodySecondary, { marginTop: Spacing.sm }]}>
            {Strings.waterGoalLabel}
          </Text>
          <AppTextField
            label={`${Strings.waterGoalLabel} (${Strings.waterGoalUnit})`}
            value={value}
            onChangeText={(v) => setValue(v)}
            error={error}
            keyboardType="number-pad"
          />
          <View style={styles.row}>
            <AppButton
              title={Strings.cancel}
              variant="secondary"
              onPress={onCancel}
              style={{ flex: 1 }}
            />
            <View style={{ width: Spacing.md }} />
            <AppButton title={Strings.save} onPress={save} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  box: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
  },
  row: {
    flexDirection: 'row-reverse',
    marginTop: Spacing.sm,
  },
});

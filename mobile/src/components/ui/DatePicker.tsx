import React from 'react';
import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Modal,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import CalendarPicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Calendar as CalendarIcon, ChevronDown, X } from 'lucide-react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { formatDate } from '../../utils/dates';

interface DatePickerProps {
  label?: string;
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
  error?: string;
  showPresets?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
  disabled?: boolean;
  allowClear?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

// Timezone-safe YYYY-MM-DD helper functions
function parseYMD(ymdStr: string): Date {
  if (!ymdStr) return new Date();
  const parts = ymdStr.split('T')[0].split('-');
  if (parts.length === 3) {
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
      return new Date(y, m, d);
    }
  }
  return new Date();
}

function toYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DatePicker({
  label,
  value,
  onChange,
  error,
  showPresets = false,
  minimumDate,
  maximumDate,
  disabled = false,
  allowClear = false,
  containerStyle,
}: DatePickerProps) {
  const { colors, isDark } = useTheme();
  const [showNativePicker, setShowNativePicker] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const currentDate = parseYMD(value);
  const todayYMD = toYMD(new Date());

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayYMD = toYMD(yesterdayDate);

  const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowNativePicker(false);
      setIsFocused(false);
      if (event?.type === 'set' && selectedDate) {
        onChange(toYMD(selectedDate));
      }
      return;
    }
    if (selectedDate) {
      onChange(toYMD(selectedDate));
    }
  };

  const handleWebChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      onChange(e.target.value);
    }
  };

  const openWebPicker = () => {
    if (disabled) return;
    if (inputRef.current) {
      if (typeof inputRef.current.showPicker === 'function') {
        try {
          inputRef.current.showPicker();
        } catch {
          inputRef.current.focus();
        }
      } else {
        inputRef.current.focus();
      }
    }
  };

  const handlePresetSelect = (presetYMD: string) => {
    if (!disabled) {
      onChange(presetYMD);
    }
  };

  const minWeb = minimumDate ? toYMD(minimumDate) : undefined;
  const maxWeb = maximumDate ? toYMD(maximumDate) : undefined;

  return (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.headerRow}>
        {label ? (
          <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
        ) : null}
        {showPresets && !disabled ? (
          <View style={styles.presetsRow}>
            <TouchableOpacity
              style={[
                styles.presetChip,
                {
                  borderColor: value === todayYMD ? colors.primary : colors.borderSubtle,
                  backgroundColor: value === todayYMD ? `${colors.primary}15` : colors.surfaceElevated,
                },
              ]}
              onPress={() => handlePresetSelect(todayYMD)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.presetChipText,
                  { color: value === todayYMD ? colors.primary : colors.textMuted },
                ]}
              >
                Today
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.presetChip,
                {
                  borderColor: value === yesterdayYMD ? colors.primary : colors.borderSubtle,
                  backgroundColor: value === yesterdayYMD ? `${colors.primary}15` : colors.surfaceElevated,
                },
              ]}
              onPress={() => handlePresetSelect(yesterdayYMD)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.presetChipText,
                  { color: value === yesterdayYMD ? colors.primary : colors.textMuted },
                ]}
              >
                Yesterday
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {Platform.OS === 'web' ? (
        <View
          style={[
            styles.webPickerContainer,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong },
            isFocused && { borderColor: colors.primary },
            error ? { borderColor: colors.danger } : null,
            disabled ? { backgroundColor: colors.background } : null,
          ]}
        >
          <TouchableOpacity onPress={openWebPicker} activeOpacity={0.7} style={styles.iconButton}>
            <CalendarIcon size={16} color={colors.primary} />
          </TouchableOpacity>
          <input
            ref={inputRef}
            type="date"
            value={value || ''}
            min={minWeb}
            max={maxWeb}
            disabled={disabled}
            onChange={handleWebChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onClick={openWebPicker}
            style={{
              flex: 1,
              minWidth: 0,
              width: '100%',
              backgroundColor: 'transparent',
              border: 'none',
              color: disabled ? colors.textMuted : colors.textPrimary,
              fontFamily: 'monospace',
              fontSize: 12,
              outline: 'none',
              cursor: disabled ? 'not-allowed' : 'pointer',
              colorScheme: isDark ? 'dark' : 'light',
              padding: 0,
              margin: 0,
            } as React.CSSProperties}
          />
          {allowClear && value && !disabled ? (
            <TouchableOpacity
              onPress={() => onChange('')}
              style={styles.clearBtn}
              hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
              accessibilityRole="button"
              accessibilityLabel="Clear date"
            >
              <X size={13} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : (
        <View
          style={[
            styles.pickerButton,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong },
            isFocused && { borderColor: colors.primary },
            error ? { borderColor: colors.danger } : null,
            disabled ? { backgroundColor: colors.background } : null,
          ]}
        >
          <TouchableOpacity
            style={styles.pickerMain}
            onPress={() => {
              if (!disabled) {
                setIsFocused(true);
                setShowNativePicker(true);
              }
            }}
            disabled={disabled}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={value ? formatDate(value) : 'Select date'}
          >
            <View style={styles.pickerLeft}>
              <CalendarIcon size={16} color={colors.primary} />
              <Text
                style={[
                  styles.pickerText,
                  { color: colors.textPrimary },
                  disabled && { color: colors.textMuted },
                ]}
              >
                {value ? formatDate(value) : 'Select date...'}
              </Text>
            </View>
            <ChevronDown size={16} color={colors.textMuted} />
          </TouchableOpacity>

          {allowClear && value && !disabled ? (
            <TouchableOpacity
              onPress={() => {
                onChange('');
              }}
              style={styles.clearBtn}
              accessibilityRole="button"
              accessibilityLabel="Clear date"
            >
              <X size={14} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {error ? (
        <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
      ) : null}

      {/* Mobile Native Date Picker */}
      {Platform.OS !== 'web' && showNativePicker && (
        Platform.OS === 'ios' ? (
          <Modal transparent animationType="fade" visible={showNativePicker}>
            <TouchableOpacity
              style={styles.modalOverlay}
              onPress={() => {
                setShowNativePicker(false);
                setIsFocused(false);
              }}
            >
              <View
                style={[
                  styles.iosPickerCard,
                  { backgroundColor: colors.surface, borderTopColor: colors.borderSubtle },
                ]}
              >
                <CalendarPicker
                  value={currentDate}
                  mode="date"
                  display="spinner"
                  minimumDate={minimumDate}
                  maximumDate={maximumDate}
                  onChange={handleDateChange}
                  textColor={colors.textPrimary}
                />
                <TouchableOpacity
                  style={[styles.doneBtn, { backgroundColor: colors.primary }]}
                  onPress={() => {
                    setShowNativePicker(false);
                    setIsFocused(false);
                  }}
                >
                  <Text style={[styles.doneBtnText, { color: colors.textInverse }]}>Done</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Modal>
        ) : (
          <CalendarPicker
            value={currentDate}
            mode="date"
            display="default"
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            onChange={handleDateChange}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  label: {
    ...typography.body.sm,
    fontSize: 11,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderRadius: 2,
  },
  presetChipText: {
    ...typography.body.sm,
    fontSize: 9,
    fontWeight: '700',
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderRadius: 4,
    paddingHorizontal: 12,
    height: 48,
    gap: 8,
  },
  pickerMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minWidth: 0,
  },
  webPickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 4,
    paddingHorizontal: 12,
    height: 48,
    gap: 6,
    overflow: 'hidden',
  },
  iconButton: {
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    marginRight: 4,
  },
  pickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pickerText: {
    ...typography.tabular.sm,
    fontSize: 13,
  },
  clearBtn: {
    padding: 2,
    flexShrink: 0,
  },
  errorText: {
    ...typography.body.sm,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.75)',
    justifyContent: 'flex-end',
  },
  iosPickerCard: {
    borderTopWidth: 1,
    padding: 16,
  },
  doneBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 2,
    marginTop: 8,
  },
  doneBtnText: {
    ...typography.body.sm,
    fontSize: 11,
  },
});

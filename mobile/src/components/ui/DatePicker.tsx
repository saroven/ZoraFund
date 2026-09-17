import React, { useState } from 'react';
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
import { colors } from '../../theme/colors';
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
        {label ? <Text style={styles.label}>{label}</Text> : null}
        {showPresets && !disabled ? (
          <View style={styles.presetsRow}>
            <TouchableOpacity
              style={[
                styles.presetChip,
                value === todayYMD && styles.presetChipActive,
              ]}
              onPress={() => handlePresetSelect(todayYMD)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.presetChipText,
                  value === todayYMD && styles.presetChipTextActive,
                ]}
              >
                TODAY
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.presetChip,
                value === yesterdayYMD && styles.presetChipActive,
              ]}
              onPress={() => handlePresetSelect(yesterdayYMD)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.presetChipText,
                  value === yesterdayYMD && styles.presetChipTextActive,
                ]}
              >
                YESTERDAY
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {Platform.OS === 'web' ? (
        <View
          style={[
            styles.webPickerContainer,
            isFocused && styles.focusedBorder,
            error ? styles.errorBorder : null,
            disabled ? styles.disabledContainer : null,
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
              colorScheme: 'dark',
              padding: 0,
              margin: 0,
            } as React.CSSProperties}
          />
          {allowClear && value && !disabled ? (
            <TouchableOpacity onPress={() => onChange('')} style={styles.clearBtn} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
              <X size={13} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : (
        <View
          style={[
            styles.pickerButton,
            isFocused && styles.focusedBorder,
            error ? styles.errorBorder : null,
            disabled ? styles.disabledContainer : null,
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
              <Text style={[styles.pickerText, disabled && styles.disabledText]}>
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

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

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
              <View style={styles.iosPickerCard}>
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
                  style={styles.doneBtn}
                  onPress={() => {
                    setShowNativePicker(false);
                    setIsFocused(false);
                  }}
                >
                  <Text style={styles.doneBtnText}>DONE</Text>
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
    ...typography.monoPrimary.label,
    fontSize: 11,
    color: colors.textSecondary,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 2,
  },
  presetChipActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  presetChipText: {
    ...typography.monoPrimary.tiny,
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
  },
  presetChipTextActive: {
    color: colors.primary,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    paddingHorizontal: 12,
    height: 44,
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
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    paddingHorizontal: 8,
    height: 40,
    gap: 6,
    overflow: 'hidden',
  },
  focusedBorder: {
    borderColor: colors.primary,
  },
  disabledContainer: {
    opacity: 0.5,
    backgroundColor: colors.background,
  },
  disabledText: {
    color: colors.textMuted,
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
    ...typography.monoPrimary.sm,
    color: colors.textPrimary,
    fontSize: 13,
  },
  clearBtn: {
    padding: 2,
    flexShrink: 0,
  },
  errorBorder: {
    borderColor: colors.danger,
  },
  errorText: {
    ...typography.monoPrimary.tiny,
    color: colors.danger,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.75)',
    justifyContent: 'flex-end',
  },
  iosPickerCard: {
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderTopColor: colors.borderHard,
    padding: 16,
  },
  doneBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 2,
    marginTop: 8,
  },
  doneBtnText: {
    ...typography.monoPrimary.label,
    color: colors.textInverse,
    fontSize: 11,
  },
});

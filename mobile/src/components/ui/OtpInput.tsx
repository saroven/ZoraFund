import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Platform,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
  type TextStyle,
} from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';
import { splitPastedOtp, handleBackspaceRetreat } from '../../utils/otp';

export interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  error?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function OtpInput({
  length = 6,
  value = '',
  onChange,
  onComplete,
  error = false,
  disabled = false,
  autoFocus = true,
}: OtpInputProps) {
  const { colors } = useTheme();
  const inputsRef = useRef<(TextInput | null)[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(autoFocus ? 0 : null);

  // Pad or slice digits to exact length
  const digits = Array.from({ length }, (_, i) => value[i] || '');

  useEffect(() => {
    if (autoFocus && inputsRef.current[0]) {
      inputsRef.current[0].focus();
    }
  }, [autoFocus]);

  const handleChangeText = (text: string, index: number) => {
    if (disabled) return;
    const result = splitPastedOtp(text, index, digits, length);
    onChange(result.fullCode);

    if (result.nextFocusIndex !== index) {
      inputsRef.current[result.nextFocusIndex]?.focus();
    }

    if (result.isComplete && onComplete) {
      onComplete(result.fullCode);
    }
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number
  ) => {
    if (e.nativeEvent.key === 'Backspace') {
      const result = handleBackspaceRetreat(index, digits, length);
      onChange(result.nextDigits.join(''));
      inputsRef.current[result.nextFocusIndex]?.focus();
    }
  };

  return (
    <View style={styles.container} accessibilityRole="none">
      {digits.map((digit, index) => {
        const isFocused = focusedIndex === index;
        return (
          <TextInput
            key={index}
            ref={(ref) => {
              inputsRef.current[index] = ref;
            }}
            style={[
              styles.digitBox,
              {
                backgroundColor: colors.surface,
                borderColor: error
                  ? colors.danger
                  : isFocused
                  ? colors.primary
                  : colors.borderSubtle,
                backgroundColor: error
                  ? `${colors.danger}12`
                  : isFocused
                  ? `${colors.primary}12`
                  : colors.surface,
                color: colors.textPrimary,
              },
              disabled && styles.digitBoxDisabled,
              Platform.OS === 'web' && ({ outlineStyle: 'none', outlineWidth: 0 } as TextStyle),
            ]}
            value={digit}
            onChangeText={(text) => handleChangeText(text, index)}
            onKeyPress={(e) => handleKeyPress(e, index)}
            onFocus={() => setFocusedIndex(index)}
            onBlur={() => setFocusedIndex((prev) => (prev === index ? null : prev))}
            keyboardType="number-pad"
            maxLength={length}
            selectTextOnFocus
            editable={!disabled}
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            accessibilityLabel={`Digit ${index + 1} of ${length}`}
            accessibilityRole="none"
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    marginVertical: 14,
  },
  digitBox: {
    flex: 1,
    minWidth: 0,
    height: 52,
    borderWidth: 1.5,
    borderRadius: 6,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    fontFamily: typography.mono,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  digitBoxDisabled: {
    opacity: 0.5,
  },
});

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
import { colors } from '../../theme/colors';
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
              isFocused && styles.digitBoxFocused,
              error && styles.digitBoxError,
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
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    fontFamily: typography.mono,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  digitBoxFocused: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}12`,
  },
  digitBoxError: {
    borderColor: colors.danger,
    backgroundColor: `${colors.danger}12`,
  },
  digitBoxDisabled: {
    opacity: 0.5,
  },
});

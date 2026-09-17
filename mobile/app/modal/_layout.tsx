import React from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { colors } from '../../src/theme/colors';

export default function ModalLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack
        screenOptions={{
          headerShown: false,
          presentation: 'modal',
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </View>
  );
}

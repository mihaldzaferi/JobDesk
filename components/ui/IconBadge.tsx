import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius } from '@/lib/theme';

interface IconBadgeProps {
  name: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  backgroundColor: string;
  size?: number;
}

export function IconBadge({ name, color, backgroundColor, size = 20 }: IconBadgeProps) {
  const boxSize = Math.round(size * 1.9);
  return (
    <View style={[styles.badge, { backgroundColor, width: boxSize, height: boxSize, borderRadius: radius.md }]}>
      <Ionicons name={name} size={size} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center' },
});

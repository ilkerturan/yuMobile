import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Colors } from '@/constants/Colors';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { WeightTrackerCard } from '@/components/dashboard/WeightTrackerCard';

export default function WeightScreen() {
  return (
    <View style={styles.container}>
      <DashboardHeader />
      <View style={styles.content}>
        <WeightTrackerCard />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    flex: 1,
    padding: 16,
  },
});
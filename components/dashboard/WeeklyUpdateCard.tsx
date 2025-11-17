import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/Colors';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { weeklyDevelopmentUpdates } from '@/constants/pregnancyData';
import { Ionicons } from '@expo/vector-icons';

type WeeklyUpdateCardProps = {
  currentWeek: number;
};

export function WeeklyUpdateCard({ currentWeek }: WeeklyUpdateCardProps) {
  const updateData =
    weeklyDevelopmentUpdates.find((u) => u.week === currentWeek) ||
    weeklyDevelopmentUpdates[0];

  return (
    <Card>
      <CardHeader>
        <View style={styles.header}>
          <Ionicons name="heart" size={24} color={Colors.light.primary} />
          <CardTitle>Weekly Development</CardTitle>
        </View>
        <CardDescription>Key insights for Week {currentWeek}</CardDescription>
      </CardHeader>
      <CardContent>
        {updateData ? (
          <View style={styles.content}>
            <View style={styles.titleRow}>
              <Ionicons name="sparkles" size={20} color={Colors.light.primary} />
              <Text style={styles.updateTitle}>{updateData.title}</Text>
            </View>

            <View style={styles.item}>
              <Ionicons
                name="resize-outline"
                size={16}
                color={Colors.light.primary}
                style={styles.icon}
              />
              <Text style={styles.itemText}>
                Your baby is now the size of {updateData.sizeComparison}.
              </Text>
            </View>

            <View style={styles.item}>
              <Ionicons
                name="cube-outline"
                size={16}
                color={Colors.light.primary}
                style={styles.icon}
              />
              <Text style={styles.itemText}>
                {updateData.physicalDevelopment}
              </Text>
            </View>

            <View style={styles.item}>
              <Ionicons
                name="heart-outline"
                size={16}
                color={Colors.light.primary}
                style={styles.icon}
              />
              <Text style={styles.itemText}>
                {updateData.organDevelopment}
              </Text>
            </View>

            <View style={styles.item}>
              <Ionicons
                name="sparkles-outline"
                size={16}
                color={Colors.light.primary}
                style={styles.icon}
              />
              <Text style={styles.itemText}>
                {updateData.notableChanges}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.noData}>
            <Text style={styles.noDataText}>
              No update available for this week. Please check back later.
            </Text>
          </View>
        )}
      </CardContent>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  content: {
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  updateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.light.foreground,
  },
  item: {
    flexDirection: 'row',
    gap: 12,
    paddingLeft: 4,
  },
  icon: {
    marginTop: 2,
  },
  itemText: {
    flex: 1,
    fontSize: 14,
    color: Colors.light.mutedForeground,
    lineHeight: 20,
  },
  noData: {
    padding: 16,
    alignItems: 'center',
  },
  noDataText: {
    fontSize: 14,
    color: Colors.light.mutedForeground,
    textAlign: 'center',
  },
});
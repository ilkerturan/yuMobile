import React from 'react';
import { View, Text, StyleSheet, Image, Switch } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { Colors } from '@/constants/Colors';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { weeklySizeComparisons } from '@/constants/pregnancyData';
import { Ionicons } from '@expo/vector-icons';

type SizeVizCardProps = {
  currentWeek: number;
  unitPreference: 'imperial' | 'metric';
  setUnitPreference: (unit: 'imperial' | 'metric') => void;
};

export function SizeVizCard({
  currentWeek,
  unitPreference,
  setUnitPreference,
}: SizeVizCardProps) {
  const { user } = useAuth();
  const comparison =
    weeklySizeComparisons.find((c) => c.week === currentWeek) ||
    weeklySizeComparisons[weeklySizeComparisons.length - 1];

  const handleUnitChange = async (value: boolean) => {
    const newUnit = value ? 'metric' : 'imperial';
    setUnitPreference(newUnit);
    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, { unitPreference: newUnit }, { merge: true });
    }
  };

  return (
    <LinearGradient
      colors={['#8B7CC8', '#7B6CB8']}
      style={styles.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <Card style={styles.card}>
        <CardHeader>
          <View style={styles.header}>
            <CardTitle style={styles.whiteText}>Baby's Size This Week</CardTitle>
            <View style={styles.unitSwitch}>
              <Text style={styles.unitLabel}>lbs/in</Text>
              <Switch
                value={unitPreference === 'metric'}
                onValueChange={handleUnitChange}
                trackColor={{ false: '#E5E7EB', true: '#E5E7EB' }}
                thumbColor={Colors.light.primary}
              />
              <Text style={styles.unitLabel}>kg/cm</Text>
            </View>
          </View>
        </CardHeader>
        <CardContent style={styles.content}>
          <View style={styles.imageContainer}>
            <Image
              source={{ uri: comparison.image }}
              style={styles.image}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.subtitle}>Your baby is about the size of a</Text>
          <Text style={styles.itemName}>{comparison.item}</Text>

          <View style={styles.divider} />

          <View style={styles.stats}>
            <View style={styles.statItem}>
              <Ionicons name="resize-outline" size={20} color="rgba(255,255,255,0.8)" />
              <Text style={styles.statValue}>
                {unitPreference === 'metric' ? comparison.height_cm : comparison.height}
              </Text>
              <Text style={styles.statLabel}>Est. Height</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="fitness-outline" size={20} color="rgba(255,255,255,0.8)" />
              <Text style={styles.statValue}>
                {unitPreference === 'metric' ? comparison.weight_g : comparison.weight}
              </Text>
              <Text style={styles.statLabel}>Est. Weight</Text>
            </View>
          </View>
        </CardContent>
      </Card>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    borderRadius: 12,
  },
  card: {
    backgroundColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  whiteText: {
    color: '#FFFFFF',
  },
  unitSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unitLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  content: {
    alignItems: 'center',
  },
  imageContainer: {
    width: 180,
    height: 180,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 90,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  image: {
    width: 160,
    height: 160,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 4,
  },
  itemName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginVertical: 16,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    gap: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
});
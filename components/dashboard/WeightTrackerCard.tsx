import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Platform,
} from 'react-native';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  query,
  orderBy,
  addDoc,
  deleteDoc,
  updateDoc,
  Timestamp,
} from 'firebase/firestore';
import { format, isValid } from 'date-fns';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { Colors } from '@/constants/Colors';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

type WeightEntry = {
  id: string;
  date: Date;
  weight: number;
  unit: 'lbs' | 'kg';
};

type WeightUnit = 'lbs' | 'kg';

export function WeightTrackerCard() {
  const { user } = useAuth();
  const [startingWeight, setStartingWeight] = useState<number | null>(null);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('lbs');
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [newWeight, setNewWeight] = useState<string>('');
  const [newDate, setNewDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [editingEntry, setEditingEntry] = useState<WeightEntry | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);

    const userDocRef = doc(db, 'users', user.uid);
    const unsubscribeUser = onSnapshot(userDocRef, (doc) => {
      const data = doc.data();
      if (data?.startingWeight) {
        setStartingWeight(data.startingWeight);
        setWeightUnit(data.weightUnit || 'lbs');
        setShowOnboarding(false);
      } else {
        setShowOnboarding(true);
      }
    });

    const q = query(
      collection(db, 'users', user.uid, 'weightTracking'),
      orderBy('date', 'asc')
    );
    const unsubscribeEntries = onSnapshot(q, (querySnapshot) => {
      const entries: WeightEntry[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        entries.push({
          id: doc.id,
          weight: data.weight,
          date: data.date.toDate(),
          unit: data.unit || 'lbs',
        });
      });
      setWeightEntries(entries);
      setLoading(false);
    });

    return () => {
      unsubscribeUser();
      unsubscribeEntries();
    };
  }, [user]);

  const handleSaveStartingWeight = async () => {
    if (!user || !newWeight || isNaN(parseFloat(newWeight))) {
      return;
    }
    try {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(
        userDocRef,
        {
          startingWeight: parseFloat(newWeight),
          weightUnit: weightUnit,
        },
        { merge: true }
      );
      setNewWeight('');
    } catch (error) {
      console.error('Error saving starting weight: ', error);
    }
  };

  const handleAddOrUpdateEntry = async () => {
    if (!user || !newWeight || isNaN(parseFloat(newWeight))) {
      return;
    }

    const weightValue = parseFloat(newWeight);
    const entryData = {
      weight: weightValue,
      date: Timestamp.fromDate(newDate),
      unit: weightUnit,
      userId: user.uid,
    };

    try {
      if (editingEntry) {
        const entryDocRef = doc(
          db,
          'users',
          user.uid,
          'weightTracking',
          editingEntry.id
        );
        await updateDoc(entryDocRef, entryData);
      } else {
        await addDoc(
          collection(db, 'users', user.uid, 'weightTracking'),
          entryData
        );
      }
      setNewWeight('');
      setNewDate(new Date());
      setEditingEntry(null);
    } catch (error) {
      console.error('Error saving weight entry: ', error);
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'weightTracking', entryId));
    } catch (error) {
      console.error('Error deleting weight entry: ', error);
    }
  };

  const startEditing = (entry: WeightEntry) => {
    setEditingEntry(entry);
    setNewWeight(String(entry.weight));
    setNewDate(entry.date);
    setWeightUnit(entry.unit);
  };

  const cancelEditing = () => {
    setEditingEntry(null);
    setNewWeight('');
    setNewDate(new Date());
  };

  const handleUnitChange = async (unit: WeightUnit) => {
    setWeightUnit(unit);
    if (user && !showOnboarding) {
      try {
        const userDocRef = doc(db, 'users', user.uid);
        await updateDoc(userDocRef, { weightUnit: unit });
      } catch (error) {
        console.error('Error updating unit preference:', error);
      }
    }
  };

  const latestEntry = weightEntries.length > 0 ? weightEntries[weightEntries.length - 1] : null;
  const totalGain = startingWeight && latestEntry ? latestEntry.weight - startingWeight : 0;

  if (loading) {
    return (
      <Card style={styles.card}>
        <CardHeader>
          <View style={styles.header}>
            <Ionicons name="scale" size={24} color={Colors.light.primary} />
            <CardTitle>Weight Tracker</CardTitle>
          </View>
        </CardHeader>
        <CardContent style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
        </CardContent>
      </Card>
    );
  }

  if (showOnboarding) {
    return (
      <Card style={styles.card}>
        <CardHeader>
          <CardTitle>Set Your Starting Weight</CardTitle>
          <CardDescription>
            Enter your weight at the beginning of your pregnancy to start tracking.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <View style={styles.unitSelector}>
            <TouchableOpacity
              style={[
                styles.unitButton,
                weightUnit === 'lbs' && styles.unitButtonActive,
              ]}
              onPress={() => setWeightUnit('lbs')}
            >
              <Text
                style={[
                  styles.unitButtonText,
                  weightUnit === 'lbs' && styles.unitButtonTextActive,
                ]}
              >
                Pounds (lbs)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.unitButton,
                weightUnit === 'kg' && styles.unitButtonActive,
              ]}
              onPress={() => setWeightUnit('kg')}
            >
              <Text
                style={[
                  styles.unitButtonText,
                  weightUnit === 'kg' && styles.unitButtonTextActive,
                ]}
              >
                Kilograms (kg)
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.inputRow}>
            <Input
              style={styles.weightInput}
              placeholder="e.g. 150"
              value={newWeight}
              onChangeText={setNewWeight}
              keyboardType="numeric"
            />
            <Text style={styles.unitLabel}>{weightUnit}</Text>
          </View>
          <Button
            title="Save Starting Weight"
            onPress={handleSaveStartingWeight}
            disabled={!newWeight}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card style={styles.card}>
      <CardHeader>
        <View style={styles.header}>
          <Ionicons name="scale" size={24} color={Colors.light.primary} />
          <CardTitle>Weight Tracker</CardTitle>
        </View>
        <CardDescription>Log your weight to monitor your progress.</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{startingWeight || '--'}</Text>
              <Text style={styles.statLabel}>Starting ({weightUnit})</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{latestEntry?.weight || '--'}</Text>
              <Text style={styles.statLabel}>Current ({weightUnit})</Text>
            </View>
            <View style={styles.statBox}>
              <Text
                style={[
                  styles.statValue,
                  { color: totalGain >= 0 ? '#10B981' : '#EF4444' },
                ]}
              >
                {totalGain.toFixed(1)} {weightUnit}
              </Text>
              <Text style={styles.statLabel}>Total Gain</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {editingEntry ? 'Edit Entry' : 'Add New Entry'}
            </Text>
            <View style={styles.unitSelector}>
              <TouchableOpacity
                style={[
                  styles.unitButton,
                  weightUnit === 'lbs' && styles.unitButtonActive,
                ]}
                onPress={() => handleUnitChange('lbs')}
              >
                <Text
                  style={[
                    styles.unitButtonText,
                    weightUnit === 'lbs' && styles.unitButtonTextActive,
                  ]}
                >
                  Pounds (lbs)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.unitButton,
                  weightUnit === 'kg' && styles.unitButtonActive,
                ]}
                onPress={() => handleUnitChange('kg')}
              >
                <Text
                  style={[
                    styles.unitButtonText,
                    weightUnit === 'kg' && styles.unitButtonTextActive,
                  ]}
                >
                  Kilograms (kg)
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.inputRow}>
              <Input
                style={styles.weightInput}
                placeholder={`Weight (${weightUnit})`}
                value={newWeight}
                onChangeText={setNewWeight}
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Ionicons name="calendar-outline" size={20} color={Colors.light.primary} />
                <Text style={styles.dateButtonText}>
                  {isValid(newDate) ? format(newDate, 'MMM d') : 'Date'}
                </Text>
              </TouchableOpacity>
            </View>
            {showDatePicker && (
              <DateTimePicker
                value={newDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(event, date) => {
                  setShowDatePicker(Platform.OS === 'ios');
                  if (date) setNewDate(date);
                }}
                maximumDate={new Date()}
              />
            )}
            <View style={styles.buttonRow}>
              <Button
                title={editingEntry ? 'Update' : 'Add'}
                onPress={handleAddOrUpdateEntry}
                disabled={!newWeight}
                style={styles.actionButton}
              />
              {editingEntry && (
                <Button
                  title="Cancel"
                  onPress={cancelEditing}
                  variant="outline"
                  style={styles.actionButton}
                />
              )}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Entries ({weightUnit})</Text>
            <View style={styles.entriesList}>
              {weightEntries
                .slice()
                .reverse()
                .filter((e) => e.unit === weightUnit)
                .map((entry) => (
                  <View key={entry.id} style={styles.entry}>
                    <View>
                      <Text style={styles.entryWeight}>
                        {entry.weight} {entry.unit}
                      </Text>
                      <Text style={styles.entryDate}>
                        {format(entry.date, 'MMMM d, yyyy')}
                      </Text>
                    </View>
                    <View style={styles.entryActions}>
                      <TouchableOpacity
                        onPress={() => startEditing(entry)}
                        style={styles.actionIcon}
                      >
                        <Ionicons name="create-outline" size={20} color={Colors.light.primary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteEntry(entry.id)}
                        style={styles.actionIcon}
                      >
                        <Ionicons name="trash-outline" size={20} color={Colors.light.destructive} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
            </View>
          </View>
        </ScrollView>
      </CardContent>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    backgroundColor: Colors.light.secondary + '30',
    borderRadius: 12,
    marginBottom: 24,
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.light.primary,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.light.mutedForeground,
    marginTop: 4,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.foreground,
    marginBottom: 12,
  },
  unitSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  unitButton: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    alignItems: 'center',
  },
  unitButtonActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  unitButtonText: {
    fontSize: 14,
    color: Colors.light.foreground,
  },
  unitButtonTextActive: {
    color: Colors.light.primaryForeground,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  weightInput: {
    flex: 1,
  },
  unitLabel: {
    fontSize: 16,
    color: Colors.light.mutedForeground,
    alignSelf: 'center',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
  },
  dateButtonText: {
    fontSize: 14,
    color: Colors.light.foreground,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
  },
  entriesList: {
    gap: 12,
  },
  entry: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: Colors.light.secondary + '50',
    borderRadius: 8,
  },
  entryWeight: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.foreground,
    marginBottom: 4,
  },
  entryDate: {
    fontSize: 12,
    color: Colors.light.mutedForeground,
  },
  entryActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionIcon: {
    padding: 4,
  },
});
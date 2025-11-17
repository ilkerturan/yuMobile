import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import {
  doc,
  onSnapshot,
  setDoc,
  Timestamp,
  writeBatch,
  getDoc,
} from 'firebase/firestore';
import { isToday, isYesterday } from 'date-fns';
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
import { moods, symptoms } from '@/constants/journalData';
import { Ionicons } from '@expo/vector-icons';

type JournalEntry = {
  id: string;
  date: Timestamp;
  mood: string | null;
  symptoms: string[];
  journalText: string;
};

export function DailyJournalCard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [todaysEntry, setTodaysEntry] = useState<Partial<JournalEntry> | null>(
    null
  );
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [journalText, setJournalText] = useState('');

  const todayId = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (!user) return;
    setLoading(true);

    const journalDocRef = doc(db, 'users', user.uid, 'dailyJournal', todayId);

    const unsubscribeEntry = onSnapshot(
      journalDocRef,
      (doc) => {
        if (doc.exists()) {
          const data = doc.data() as JournalEntry;
          setTodaysEntry(data);
          setSelectedMood(data.mood);
          setSelectedSymptoms(data.symptoms);
          setJournalText(data.journalText);
        } else {
          setTodaysEntry(null);
          setSelectedMood(null);
          setSelectedSymptoms([]);
          setJournalText('');
        }
      },
      (err) => {
        console.error("Error fetching today's journal entry:", err);
      }
    );

    const userDocRef = doc(db, 'users', user.uid);
    const unsubscribeUser = onSnapshot(userDocRef, (doc) => {
      const data = doc.data();
      setCurrentStreak(data?.journalStreak || 0);
      setLongestStreak(data?.longestJournalStreak || 0);
    });

    setLoading(false);

    return () => {
      unsubscribeEntry();
      unsubscribeUser();
    };
  }, [user, todayId]);

  const handleSymptomChange = (symptom: string) => {
    setSelectedSymptoms((prev) => {
      if (symptom === 'No Symptoms') {
        return prev.includes('No Symptoms') ? [] : ['No Symptoms'];
      }
      const newSymptoms = prev.filter((s) => s !== 'No Symptoms');
      if (newSymptoms.includes(symptom)) {
        return newSymptoms.filter((s) => s !== symptom);
      } else {
        return [...newSymptoms, symptom];
      }
    });
  };

  const handleSave = async () => {
    if (!user) return;
    if (
      !selectedMood &&
      selectedSymptoms.length === 0 &&
      journalText.trim() === ''
    ) {
      return;
    }

    try {
      const batch = writeBatch(db);
      const userDocRef = doc(db, 'users', user.uid);
      const journalDocRef = doc(db, 'users', user.uid, 'dailyJournal', todayId);
      const userDocSnap = await getDoc(userDocRef);

      let currentStreak = userDocSnap.data()?.journalStreak || 0;
      let longestStreak = userDocSnap.data()?.longestJournalStreak || 0;
      const lastEntryDate = userDocSnap.data()?.lastJournalEntry?.toDate();

      if (!todaysEntry) {
        if (lastEntryDate && isYesterday(lastEntryDate)) {
          currentStreak++;
        } else if (!lastEntryDate || !isToday(lastEntryDate)) {
          currentStreak = 1;
        }
      }

      if (currentStreak > longestStreak) {
        longestStreak = currentStreak;
      }

      const entryData: Omit<JournalEntry, 'id'> = {
        date: Timestamp.now(),
        mood: selectedMood,
        symptoms: selectedSymptoms,
        journalText: journalText,
      };

      batch.set(journalDocRef, entryData, { merge: true });
      batch.update(userDocRef, {
        journalStreak: currentStreak,
        longestJournalStreak: longestStreak,
        lastJournalEntry: Timestamp.now(),
      });

      await batch.commit();
    } catch (error) {
      console.error('Error saving journal entry:', error);
    }
  };

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <CardTitle>Daily Check-in</CardTitle>
          <CardDescription>How are you feeling today?</CardDescription>
        </View>
        <View style={styles.streakContainer}>
          <View style={styles.streakItem}>
            <Ionicons name="flame" size={24} color={Colors.light.secondary} />
            <Text style={styles.streakNumber}>{currentStreak}</Text>
            <Text style={styles.streakLabel}>Day Streak</Text>
          </View>
          <View style={styles.streakItem}>
            <Ionicons name="trophy" size={24} color={Colors.light.secondary} />
            <Text style={styles.streakNumber}>{longestStreak}</Text>
            <Text style={styles.streakLabel}>Longest</Text>
          </View>
        </View>
      </View>
      <CardContent>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How's your mood?</Text>
            <View style={styles.moods}>
              {moods.map((mood) => (
                <TouchableOpacity
                  key={mood.label}
                  style={[
                    styles.moodButton,
                    selectedMood === mood.label && styles.moodButtonSelected,
                  ]}
                  onPress={() => setSelectedMood(mood.label)}
                >
                  <Text style={styles.moodIcon}>{mood.icon}</Text>
                  <Text style={styles.moodLabel}>{mood.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Any symptoms?</Text>
            <View style={styles.symptoms}>
              {symptoms.map((symptom) => (
                <TouchableOpacity
                  key={symptom}
                  style={styles.symptomRow}
                  onPress={() => handleSymptomChange(symptom)}
                >
                  <View
                    style={[
                      styles.checkbox,
                      selectedSymptoms.includes(symptom) &&
                        styles.checkboxChecked,
                    ]}
                  >
                    {selectedSymptoms.includes(symptom) && (
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                    )}
                  </View>
                  <Text style={styles.symptomLabel}>{symptom}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Today's Journal</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Write about your day, your feelings, or any special moments..."
              placeholderTextColor={Colors.light.mutedForeground}
              value={journalText}
              onChangeText={setJournalText}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
          </View>

          <Button
            title={
              todaysEntry ? "Update Today's Entry" : "Save Today's Entry"
            }
            onPress={handleSave}
            variant="secondary"
          />
        </ScrollView>
      </CardContent>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.light.secondary + '20',
    padding: 16,
  },
  headerLeft: {
    flex: 1,
  },
  streakContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  streakItem: {
    alignItems: 'center',
  },
  streakNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.foreground,
  },
  streakLabel: {
    fontSize: 10,
    color: Colors.light.mutedForeground,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.foreground,
    marginBottom: 12,
  },
  moods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  moodButton: {
    width: '30%',
    aspectRatio: 1,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: Colors.light.muted + '80',
  },
  moodButtonSelected: {
    borderColor: Colors.light.secondary,
    backgroundColor: Colors.light.secondary + '20',
  },
  moodIcon: {
    fontSize: 32,
    marginBottom: 4,
  },
  moodLabel: {
    fontSize: 10,
    color: Colors.light.mutedForeground,
  },
  symptoms: {
    gap: 12,
  },
  symptomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: Colors.light.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.light.secondary,
  },
  symptomLabel: {
    fontSize: 14,
    color: Colors.light.foreground,
  },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: Colors.light.foreground,
    minHeight: 120,
  },
});
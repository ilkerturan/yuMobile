import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import {
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { format } from 'date-fns';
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
import { Ionicons } from '@expo/vector-icons';

type LogEntry = {
  id: string;
  date: Date;
  notes: string;
};

export function SymptomLogCard() {
  const { user } = useAuth();
  const [notes, setNotes] = useState('');
  const [logEntries, setLogEntries] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const q = query(
      collection(db, 'users', user.uid, 'symptomLogs'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const entries: LogEntry[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          entries.push({
            id: doc.id,
            notes: data.notes,
            date: data.createdAt.toDate(),
          });
        });
        setLogEntries(entries);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching logs: ', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const handleAddLog = async () => {
    if (notes.trim() === '' || !user) {
      return;
    }

    try {
      await addDoc(collection(db, 'users', user.uid, 'symptomLogs'), {
        notes: notes.trim(),
        createdAt: serverTimestamp(),
      });
      setNotes('');
    } catch (error) {
      console.error('Error adding log: ', error);
    }
  };

  return (
    <Card style={styles.card}>
      <CardHeader>
        <View style={styles.header}>
          <Ionicons name="book" size={24} color={Colors.light.primary} />
          <CardTitle>Notes & Symptoms</CardTitle>
        </View>
        <CardDescription>
          Log your daily feelings and experiences.
        </CardDescription>
      </CardHeader>
      <CardContent style={styles.content}>
        <TextInput
          style={styles.input}
          placeholder="How are you feeling today?"
          placeholderTextColor={Colors.light.mutedForeground}
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          editable={!!user}
        />
        <Button
          title="Add Log Entry"
          onPress={handleAddLog}
          disabled={!user || notes.trim() === ''}
        />

        <View style={styles.entriesSection}>
          <Text style={styles.sectionTitle}>Recent Entries</Text>
          <ScrollView style={styles.entriesList} showsVerticalScrollIndicator={false}>
            {loading ? (
              <ActivityIndicator color={Colors.light.primary} />
            ) : logEntries.length > 0 ? (
              <View style={styles.entries}>
                {logEntries.map((entry) => (
                  <View key={entry.id} style={styles.entry}>
                    <Text style={styles.entryDate}>
                      {format(entry.date, 'MMMM d, yyyy - h:mm a')}
                    </Text>
                    <Text style={styles.entryNotes}>{entry.notes}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.noEntries}>
                <Text style={styles.noEntriesText}>No entries yet.</Text>
                <Text style={styles.noEntriesText}>
                  Add a note to start your journal.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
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
  content: {
    flex: 1,
    gap: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: Colors.light.foreground,
    minHeight: 100,
  },
  entriesSection: {
    flex: 1,
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.foreground,
    marginBottom: 12,
  },
  entriesList: {
    flex: 1,
  },
  entries: {
    gap: 16,
  },
  entry: {
    padding: 12,
    backgroundColor: Colors.light.secondary + '30',
    borderRadius: 8,
  },
  entryDate: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.foreground,
    marginBottom: 4,
  },
  entryNotes: {
    fontSize: 14,
    color: Colors.light.mutedForeground,
    lineHeight: 20,
  },
  noEntries: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noEntriesText: {
    fontSize: 14,
    color: Colors.light.mutedForeground,
    textAlign: 'center',
  },
});
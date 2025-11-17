import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { addWeeks, differenceInDays, differenceInWeeks, format } from 'date-fns';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { Colors } from '@/constants/Colors';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

type DueDateCardProps = {
  dueDate: Date | null;
  setDueDate: (date: Date | null) => void;
};

export function DueDateCard({ dueDate, setDueDate }: DueDateCardProps) {
  const { user } = useAuth();
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedLMP, setSelectedLMP] = useState<Date>(new Date());
  const [showPicker, setShowPicker] = useState(false);

  const handleSave = async () => {
    if (!user) return;

    const calculatedDueDate = addWeeks(selectedLMP, 40);
    const pregnancyStartDate = selectedLMP;

    try {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(
        userDocRef,
        {
          dueDate: Timestamp.fromDate(calculatedDueDate),
          pregnancyStartDate: Timestamp.fromDate(pregnancyStartDate),
        },
        { merge: true }
      );
      setDueDate(calculatedDueDate);
      setModalVisible(false);
    } catch (error) {
      console.error('Error saving due date:', error);
    }
  };

  if (!dueDate) {
    return (
      <>
        <Card style={styles.card}>
          <CardContent style={styles.welcomeContent}>
            <Ionicons name="calendar" size={48} color={Colors.light.primary} />
            <Text style={styles.welcomeTitle}>Welcome to yuPregnancy!</Text>
            <Text style={styles.welcomeText}>
              Let's calculate your due date to get started.
            </Text>
            <Button
              title="Calculate Your Due Date"
              onPress={() => setModalVisible(true)}
            />
          </CardContent>
        </Card>

        <Modal
          visible={modalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Calculate Your Due Date</Text>
              <Text style={styles.modalDescription}>
                Select the first day of your last menstrual period.
              </Text>

              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowPicker(true)}
              >
                <Ionicons name="calendar-outline" size={24} color={Colors.light.primary} />
                <Text style={styles.dateButtonText}>
                  {format(selectedLMP, 'MMMM d, yyyy')}
                </Text>
              </TouchableOpacity>

              {showPicker && (
                <DateTimePicker
                  value={selectedLMP}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, date) => {
                    setShowPicker(Platform.OS === 'ios');
                    if (date) setSelectedLMP(date);
                  }}
                  maximumDate={new Date()}
                />
              )}

              <View style={styles.modalButtons}>
                <Button
                  title="Cancel"
                  onPress={() => setModalVisible(false)}
                  variant="outline"
                  style={styles.modalButton}
                />
                <Button
                  title="Calculate and Save"
                  onPress={handleSave}
                  style={styles.modalButton}
                />
              </View>
            </View>
          </View>
        </Modal>
      </>
    );
  }

  const today = new Date();
  const weeksPregnant = 40 - differenceInWeeks(dueDate, today);
  const daysRemaining = differenceInDays(dueDate, today);
  const trimester = weeksPregnant <= 13 ? 1 : weeksPregnant <= 27 ? 2 : 3;

  return (
    <Card>
      <CardHeader>
        <View style={styles.header}>
          <View>
            <CardTitle>Your Journey</CardTitle>
            <CardDescription>
              Estimated Due Date: {format(dueDate, 'MMMM d, yyyy')}
            </CardDescription>
          </View>
          <TouchableOpacity onPress={() => setModalVisible(true)}>
            <Ionicons name="create-outline" size={24} color={Colors.light.primary} />
          </TouchableOpacity>
        </View>
      </CardHeader>
      <CardContent style={styles.statsContent}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{weeksPregnant}</Text>
          <Text style={styles.statLabel}>Weeks</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{daysRemaining > 0 ? daysRemaining : 0}</Text>
          <Text style={styles.statLabel}>Days to Go</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{trimester}</Text>
          <Text style={styles.statLabel}>Trimester</Text>
        </View>
      </CardContent>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 400,
  },
  welcomeContent: {
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.foreground,
    textAlign: 'center',
  },
  welcomeText: {
    fontSize: 16,
    color: Colors.light.mutedForeground,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  statsContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.light.primary,
  },
  statLabel: {
    fontSize: 14,
    color: Colors.light.mutedForeground,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.light.background,
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.light.foreground,
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 14,
    color: Colors.light.mutedForeground,
    marginBottom: 24,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    marginBottom: 24,
  },
  dateButtonText: {
    fontSize: 16,
    color: Colors.light.foreground,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
  },
});
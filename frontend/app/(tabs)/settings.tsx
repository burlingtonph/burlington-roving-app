import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system/next';
import * as Sharing from 'expo-sharing';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { format } from 'date-fns';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const ADMIN_PASSWORD = 'burlington_1967';

export default function SettingsScreen() {
  const [fullName, setFullName] = useState('');
  const [fuelRatePerLiter, setFuelRatePerLiter] = useState('80');
  const [kmPerLiter, setKmPerLiter] = useState('25');
  const [perKmRate, setPerKmRate] = useState('3.20');
  const [adminPassword, setAdminPassword] = useState('');
  const [showFuelRateEdit, setShowFuelRateEdit] = useState(false);
  const [showClearDataModal, setShowClearDataModal] = useState(false);
  const [clearStartDate, setClearStartDate] = useState<Date | null>(null);
  const [clearEndDate, setClearEndDate] = useState<Date | null>(null);
  const [showClearStartPicker, setShowClearStartPicker] = useState(false);
  const [showClearEndPicker, setShowClearEndPicker] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/settings`);
      const data = await response.json();
      setFullName(data.full_name);
      setFuelRatePerLiter(data.fuel_rate_per_liter.toString());
      setKmPerLiter(data.km_per_liter.toString());
      setPerKmRate(data.per_km_rate.toFixed(2));
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const saveSettings = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName }),
      });

      if (response.ok) {
        Alert.alert('Success', 'Settings saved successfully');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'Failed to save settings');
    }
  };

  const verifyAdminPassword = () => {
    if (adminPassword === ADMIN_PASSWORD) {
      setShowFuelRateEdit(true);
      setAdminPassword('');
    } else {
      Alert.alert('Error', 'Incorrect admin password');
      setAdminPassword('');
    }
  };

  const saveFuelRateSettings = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fuel_rate_per_liter: parseFloat(fuelRatePerLiter),
          km_per_liter: parseFloat(kmPerLiter),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setPerKmRate(data.per_km_rate.toFixed(2));
        Alert.alert('Success', 'Fuel rate settings updated successfully');
        setShowFuelRateEdit(false);
      }
    } catch (error) {
      console.error('Error saving fuel rate settings:', error);
      Alert.alert('Error', 'Failed to update fuel rate settings');
    }
  };

  const downloadBackup = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/backup`);
      const backupData = await response.json();

      const filename = `roving_expenses_backup_${new Date().getTime()}.json`;
      const file = new File(Paths.cache, filename);
      
      await file.write(JSON.stringify(backupData, null, 2));

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri);
      } else {
        Alert.alert('Success', `Backup saved to ${file.uri}`);
      }
    } catch (error) {
      console.error('Error downloading backup:', error);
      Alert.alert('Error', 'Failed to download backup');
    }
  };

  const restoreFromBackup = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const fileUri = result.assets[0].uri;
      console.log('Selected file URI:', fileUri);
      
      // Read file content
      const file = new File(fileUri);
      const fileContent = await file.text();
      console.log('File content length:', fileContent.length);
      
      const backupData = JSON.parse(fileContent);
      console.log('Parsed backup data:', Object.keys(backupData));
      console.log('Store visits count:', backupData.store_visits?.length || 0);

      const response = await fetch(`${BACKEND_URL}/api/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backupData),
      });

      const responseData = await response.json();
      console.log('Restore response:', responseData);

      if (response.ok) {
        // Refresh settings first
        await fetchSettings();
        
        // Show success and navigate to home to refresh all data
        Alert.alert(
          'Success', 
          responseData.message || 'Backup restored successfully',
          [
            {
              text: 'OK',
              onPress: () => {
                // Navigate to home tab to show restored data
                router.replace('/(tabs)/');
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', responseData.detail || 'Failed to restore backup');
      }
    } catch (error) {
      console.error('Error restoring backup:', error);
      Alert.alert('Error', `Failed to restore backup: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const confirmClearData = async () => {
    // Download backup before clearing
    await downloadBackup();

    try {
      const payload: any = {};
      if (clearStartDate && clearEndDate) {
        payload.start_date = clearStartDate.toISOString();
        payload.end_date = clearEndDate.toISOString();
      }

      const response = await fetch(`${BACKEND_URL}/api/clear-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        Alert.alert('Success', data.message);
        setShowClearDataModal(false);
        setClearStartDate(null);
        setClearEndDate(null);
      }
    } catch (error) {
      console.error('Error clearing data:', error);
      Alert.alert('Error', 'Failed to clear data');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView style={styles.content}>
        {/* User Profile Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="account" size={24} color="#F59E0B" />
            <View style={styles.sectionHeaderText}>
              <Text style={styles.sectionTitle}>User Profile</Text>
              <Text style={styles.sectionSubtitle}>This name will appear on PDF reports</Text>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter your full name"
            />
          </View>

          <TouchableOpacity style={styles.saveButton} onPress={saveSettings}>
            <MaterialCommunityIcons name="content-save" size={20} color="#FFFFFF" />
            <Text style={styles.saveButtonText}>Save Settings</Text>
          </TouchableOpacity>
        </View>

        {/* Fuel Rate Settings Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="gauge" size={24} color="#10B981" />
            <View style={styles.sectionHeaderText}>
              <Text style={styles.sectionTitle}>Fuel Rate Settings</Text>
              <Text style={styles.sectionSubtitle}>Used to compute personal vehicle fares</Text>
            </View>
          </View>

          <View style={styles.fuelRateInfo}>
            <View style={styles.fuelRateRow}>
              <Text style={styles.fuelRateLabel}>Rate per Liter</Text>
              <Text style={styles.fuelRateValue}>₱{fuelRatePerLiter}</Text>
            </View>
            <View style={styles.fuelRateRow}>
              <Text style={styles.fuelRateLabel}>km per 1L</Text>
              <Text style={styles.fuelRateValue}>{kmPerLiter} km</Text>
            </View>
            <View style={styles.fuelRateRow}>
              <Text style={styles.fuelRateLabel}>Per km Rate</Text>
              <Text style={styles.fuelRateValue}>₱{perKmRate}/km</Text>
            </View>
          </View>

          {!showFuelRateEdit && (
            <View>
              <Text style={styles.label}>Admin Password to Edit</Text>
              <View style={styles.passwordInputContainer}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  value={adminPassword}
                  onChangeText={setAdminPassword}
                  placeholder="Enter admin password"
                  secureTextEntry
                />
                <TouchableOpacity
                  style={styles.unlockButton}
                  onPress={verifyAdminPassword}
                  disabled={!adminPassword}
                >
                  <MaterialCommunityIcons name="lock-open" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {showFuelRateEdit && (
            <View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Rate per Liter (₱)</Text>
                <TextInput
                  style={styles.input}
                  value={fuelRatePerLiter}
                  onChangeText={setFuelRatePerLiter}
                  keyboardType="decimal-pad"
                  placeholder="80"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>km per 1L</Text>
                <TextInput
                  style={styles.input}
                  value={kmPerLiter}
                  onChangeText={setKmPerLiter}
                  keyboardType="decimal-pad"
                  placeholder="25"
                />
              </View>

              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={[styles.button, styles.cancelButton]}
                  onPress={() => {
                    setShowFuelRateEdit(false);
                    fetchSettings();
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.updateButton]}
                  onPress={saveFuelRateSettings}
                >
                  <Text style={styles.updateButtonText}>Update</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Backup & Restore Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="cloud-download" size={24} color="#3B82F6" />
            <View style={styles.sectionHeaderText}>
              <Text style={styles.sectionTitle}>Backup & Restore</Text>
              <Text style={styles.sectionSubtitle}>Transfer your data to another device</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.backupButton} onPress={downloadBackup}>
            <MaterialCommunityIcons name="download" size={20} color="#3B82F6" />
            <Text style={styles.backupButtonText}>Download Backup</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.backupButton} onPress={restoreFromBackup}>
            <MaterialCommunityIcons name="upload" size={20} color="#3B82F6" />
            <Text style={styles.backupButtonText}>Restore from Backup</Text>
          </TouchableOpacity>
        </View>

        {/* Clear Data Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="delete" size={24} color="#EF4444" />
            <View style={styles.sectionHeaderText}>
              <Text style={styles.sectionTitle}>Clear Data</Text>
              <Text style={styles.sectionSubtitle}>Delete all expense records</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.clearButton}
            onPress={() => setShowClearDataModal(true)}
          >
            <MaterialCommunityIcons name="delete-forever" size={20} color="#FFFFFF" />
            <Text style={styles.clearButtonText}>Clear All Expenses</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Clear Data Modal */}
      <Modal
        visible={showClearDataModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowClearDataModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <MaterialCommunityIcons name="delete" size={32} color="#EF4444" />
              <Text style={styles.modalTitle}>Clear Data</Text>
              <Text style={styles.modalSubtitle}>Delete all expense records</Text>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.modalLabel}>Date Range (leave blank to delete all)</Text>

              <View style={styles.modalDateRow}>
                <View style={styles.modalDateInput}>
                  <Text style={styles.modalDateLabel}>From</Text>
                  <TouchableOpacity
                    style={styles.modalDateButton}
                    onPress={() => setShowClearStartPicker(true)}
                  >
                    <Text style={styles.modalDateButtonText}>
                      {clearStartDate ? format(clearStartDate, 'MM/dd/yyyy') : 'mm/dd/yyyy'}
                    </Text>
                    <MaterialCommunityIcons name="calendar" size={16} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <View style={styles.modalDateInput}>
                  <Text style={styles.modalDateLabel}>To</Text>
                  <TouchableOpacity
                    style={styles.modalDateButton}
                    onPress={() => setShowClearEndPicker(true)}
                  >
                    <Text style={styles.modalDateButtonText}>
                      {clearEndDate ? format(clearEndDate, 'MM/dd/yyyy') : 'mm/dd/yyyy'}
                    </Text>
                    <MaterialCommunityIcons name="calendar" size={16} color="#6B7280" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.warningBox}>
                <MaterialCommunityIcons name="alert" size={20} color="#F59E0B" />
                <Text style={styles.warningText}>Delete ALL expense records?</Text>
              </View>

              <Text style={styles.warningSubtext}>
                A backup will be downloaded automatically before deleting.
              </Text>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={() => {
                  setShowClearDataModal(false);
                  setClearStartDate(null);
                  setClearEndDate(null);
                }}
              >
                <Text style={styles.modalCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalDeleteButton]}
                onPress={confirmClearData}
              >
                <Text style={styles.modalDeleteButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {showClearStartPicker && (
        <DateTimePicker
          value={clearStartDate || new Date()}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowClearStartPicker(false);
            if (selectedDate) setClearStartDate(selectedDate);
          }}
        />
      )}

      {showClearEndPicker && (
        <DateTimePicker
          value={clearEndDate || new Date()}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowClearEndPicker(false);
            if (selectedDate) setClearEndDate(selectedDate);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    padding: 20,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
  },
  content: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  section: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  sectionHeaderText: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  fuelRateInfo: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  fuelRateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  fuelRateLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  fuelRateValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  passwordInputContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  passwordInput: {
    flex: 1,
  },
  unlockButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  updateButton: {
    backgroundColor: '#10B981',
  },
  updateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  backupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#3B82F6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    gap: 8,
  },
  backupButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3B82F6',
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginTop: 12,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  modalBody: {
    marginBottom: 24,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  modalDateRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  modalDateInput: {
    flex: 1,
  },
  modalDateLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 6,
  },
  modalDateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 10,
  },
  modalDateButtonText: {
    fontSize: 12,
    color: '#6B7280',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400E',
    flex: 1,
  },
  warningSubtext: {
    fontSize: 12,
    color: '#DC2626',
    lineHeight: 18,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  modalCancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalDeleteButton: {
    backgroundColor: '#EF4444',
  },
  modalDeleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

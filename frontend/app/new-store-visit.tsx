import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import { format } from 'date-fns';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback } from 'react';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const TEMP_EXPENSES_KEY = '@temp_expenses';

interface Expense {
  id: string;
  photo_base64: string;
  from_location: string;
  to_location: string;
  vehicle_type: string;
  vehicle_other_specify?: string;
  fare?: number;
  odo_start?: number;
  odo_start_photo?: string;
  odo_pending?: boolean;
  created_at: string;
}

export default function NewStoreVisitScreen() {
  const [storeDestination, setStoreDestination] = useState('');
  const [mealAllowance, setMealAllowance] = useState('');
  const [parkingFee, setParkingFee] = useState('');
  const [checkInPhoto, setCheckInPhoto] = useState<string | null>(null);
  const [checkOutPhoto, setCheckOutPhoto] = useState<string | null>(null);
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<Date | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraType, setCameraType] = useState<'check-in' | 'check-out'>('check-in');
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraRef, setCameraRef] = useState<any>(null);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('back');
  const [mealAllowanceDisabled, setMealAllowanceDisabled] = useState(false);
  const [loading, setLoading] = useState(false);

  const visitDate = new Date();

  const hasPersonalVehicle = expenses.some(exp => exp.vehicle_type === 'Personal Vehicle');
  const hasPendingODO = expenses.some(exp => exp.odo_pending === true);

  useEffect(() => {
    checkMealAllowanceAvailability();
  }, []);

  // Load expenses when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadTempExpenses();
    }, [])
  );

  const loadTempExpenses = async () => {
    try {
      const stored = await AsyncStorage.getItem(TEMP_EXPENSES_KEY);
      if (stored) {
        const tempExpenses = JSON.parse(stored);
        setExpenses(tempExpenses);
      }
    } catch (error) {
      console.error('Error loading temp expenses:', error);
    }
  };

  const checkMealAllowanceAvailability = async () => {
    try {
      const startOfDay = new Date(visitDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(visitDate);
      endOfDay.setHours(23, 59, 59, 999);

      const response = await fetch(
        `${BACKEND_URL}/api/store-visits?start_date=${startOfDay.toISOString()}&end_date=${endOfDay.toISOString()}`
      );
      const visits = await response.json();

      const hasMealAllowance = visits.some(
        (visit: any) => visit.meal_allowance && visit.meal_allowance > 0
      );

      setMealAllowanceDisabled(hasMealAllowance);
    } catch (error) {
      console.error('Error checking meal allowance:', error);
    }
  };

  const openCamera = async (type: 'check-in' | 'check-out') => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permission Required', 'Camera permission is required to take photos');
        return;
      }
    }

    setCameraType(type);
    setShowCamera(true);
  };

  const takePicture = async () => {
    if (!cameraRef) return;

    try {
      const photo = await cameraRef.takePictureAsync({
        quality: 0.7,
        base64: true,
      });

      // Compress and resize the image
      const manipResult = await ImageManipulator.manipulateAsync(
        photo.uri,
        [{ resize: { width: 800 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );

      const base64Image = `data:image/jpeg;base64,${manipResult.base64}`;
      const timestamp = new Date();

      if (cameraType === 'check-in') {
        setCheckInPhoto(base64Image);
        setCheckInTime(timestamp);
      } else {
        setCheckOutPhoto(base64Image);
        setCheckOutTime(timestamp);
      }

      setShowCamera(false);
    } catch (error) {
      console.error('Error taking picture:', error);
      Alert.alert('Error', 'Failed to take picture');
    }
  };

  const performSave = async () => {
    setLoading(true);
    try {
      const payload = {
        store_destination: storeDestination,
        visit_date: visitDate.toISOString(),
        check_in_time: checkInTime?.toISOString(),
        check_out_time: checkOutTime?.toISOString(),
        check_in_photo: checkInPhoto,
        check_out_photo: checkOutPhoto,
        meal_allowance: mealAllowance ? parseFloat(mealAllowance) : null,
        parking_fee: parkingFee ? parseFloat(parkingFee) : null,
      };

      const response = await fetch(`${BACKEND_URL}/api/store-visits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const visitData = await response.json();
        
        // Add expenses to the visit if any
        if (expenses.length > 0) {
          for (const expense of expenses) {
            // Remove temp ID and fields before sending to backend
            const { id, created_at, ...expenseData } = expense;
            await fetch(`${BACKEND_URL}/api/store-visits/${visitData.id}/expenses`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(expenseData),
            });
          }
          // Clear temp expenses from AsyncStorage
          await AsyncStorage.removeItem(TEMP_EXPENSES_KEY);
        }
        
        // Navigate immediately to home
        router.replace('/(tabs)');
      } else {
        const error = await response.json();
        Alert.alert('Error', error.detail || 'Failed to create store visit');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error saving store visit:', error);
      Alert.alert('Error', 'Failed to save store visit');
      setLoading(false);
    }
  };

  const saveStoreVisit = async () => {
    if (!storeDestination.trim()) {
      Alert.alert('Error', 'Please enter store destination');
      return;
    }

    const parkingAmount = parseFloat(parkingFee);
    if (parkingFee && parkingAmount > 25) {
      Alert.alert('Error', 'Parking fee cannot exceed ₱25.00');
      return;
    }

    // On web, Alert with buttons may not work properly, so use confirm
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to save this store visit?')) {
        await performSave();
      }
    } else {
      Alert.alert(
        'Save Store Visit',
        'Are you sure you want to save this store visit?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Save',
            onPress: performSave,
          },
        ]
      );
    }
  };

  const addExpenseItem = () => {
    if (!storeDestination.trim()) {
      Alert.alert('Error', 'Please enter store destination first');
      return;
    }

    if (hasPendingODO) {
      Alert.alert('Error', 'Complete pending ODO End before adding new expense');
      return;
    }

    // Navigate to add expense - don't pass storeDestination to "To" field
    router.push({
      pathname: '/add-expense-modal',
      params: {
        visitId: 'new-visit-temp',
        fromLocation: '',
        toLocation: '', // Keep empty, don't copy store destination
        isNewVisit: 'true',
      },
    });
  };

  const deleteExpense = async (expenseId: string) => {
    const performDelete = async () => {
      const updatedExpenses = expenses.filter(exp => exp.id !== expenseId);
      setExpenses(updatedExpenses);
      // Also update AsyncStorage
      await AsyncStorage.setItem(TEMP_EXPENSES_KEY, JSON.stringify(updatedExpenses));
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to delete this expense?')) {
        await performDelete();
      }
    } else {
      Alert.alert(
        'Delete Expense',
        'Are you sure you want to delete this expense?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: performDelete,
          },
        ]
      );
    }
  };

  const toggleCameraFacing = () => {
    setCameraFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  if (showCamera) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          ref={(ref) => setCameraRef(ref)}
          facing={cameraFacing}
        >
          <SafeAreaView style={styles.cameraOverlay}>
            <View style={styles.cameraHeader}>
              <TouchableOpacity
                style={styles.cameraCloseButton}
                onPress={() => setShowCamera(false)}
              >
                <MaterialCommunityIcons name="close" size={28} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.cameraTitle}>
                Take {cameraType === 'check-in' ? 'Check-IN' : 'Check-OUT'} Photo
              </Text>
              <TouchableOpacity
                style={styles.cameraFlipButton}
                onPress={toggleCameraFacing}
              >
                <MaterialCommunityIcons name="camera-flip" size={28} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.cameraControls}>
              <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
                <View style={styles.captureButtonInner} />
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </CameraView>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Store Visit</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={styles.content}>
          {/* Date & Time Display */}
          <View style={styles.dateTimeCard}>
            <Text style={styles.dateTimeLabel}>DATE & TIME</Text>
            <Text style={styles.dateTimeValue}>{format(visitDate, 'MMMM dd, yyyy')}</Text>
            <Text style={styles.dateTimeSubtext}>{format(visitDate, 'h:mm:ss a')}</Text>
          </View>

          {/* Store Destination */}
          <View style={styles.inputSection}>
            <View style={styles.inputLabel}>
              <MaterialCommunityIcons name="map-marker" size={20} color="#F59E0B" />
              <Text style={styles.inputLabelText}>Store Destination</Text>
              <Text style={styles.required}>*</Text>
            </View>
            <TextInput
              style={styles.input}
              value={storeDestination}
              onChangeText={setStoreDestination}
              placeholder="Enter store name or location"
              placeholderTextColor="#9CA3AF"
            />
          </View>

          {/* Store Check-In / Check-Out */}
          <View style={styles.checkInOutSection}>
            <View style={styles.inputLabel}>
              <MaterialCommunityIcons name="map-marker-check" size={20} color="#F59E0B" />
              <Text style={styles.inputLabelText}>Store Check-In / Check-Out</Text>
            </View>

            <View style={styles.checkInOutRow}>
              <TouchableOpacity
                style={[
                  styles.checkInOutButton,
                  !checkInPhoto && styles.checkInOutButtonEmpty,
                  checkInPhoto && styles.checkInOutButtonActive,
                  !storeDestination.trim() && styles.buttonDisabled,
                ]}
                onPress={() => {
                  if (!storeDestination.trim()) {
                    Alert.alert('Required', 'Please enter Store Destination first');
                    return;
                  }
                  openCamera('check-in');
                }}
                disabled={!storeDestination.trim()}
              >
                {checkInPhoto ? (
                  <View style={styles.photoPreview}>
                    <Image source={{ uri: checkInPhoto }} style={styles.photoPreviewImage} />
                    <View style={styles.photoPreviewOverlay}>
                      <Text style={styles.photoPreviewLabel}>Store IN</Text>
                      {checkInTime && (
                        <Text style={styles.photoPreviewTime}>
                          {format(checkInTime, 'h:mm:ss a')}
                        </Text>
                      )}
                    </View>
                  </View>
                ) : (
                  <>
                    <MaterialCommunityIcons name="location-enter" size={32} color={storeDestination.trim() ? "#10B981" : "#D1D5DB"} />
                    <Text style={[styles.checkInOutButtonText, !storeDestination.trim() && styles.disabledText]}>Store IN</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.checkInOutButton,
                  !checkOutPhoto && styles.checkInOutButtonEmpty,
                  checkOutPhoto && styles.checkInOutButtonActive,
                  (!storeDestination.trim() || !checkInPhoto) && styles.buttonDisabled,
                ]}
                onPress={() => {
                  if (!storeDestination.trim()) {
                    Alert.alert('Required', 'Please enter Store Destination first');
                    return;
                  }
                  if (!checkInPhoto) {
                    Alert.alert('Required', 'Please take Store IN photo first');
                    return;
                  }
                  openCamera('check-out');
                }}
                disabled={!storeDestination.trim() || !checkInPhoto}
              >
                {checkOutPhoto ? (
                  <View style={styles.photoPreview}>
                    <Image source={{ uri: checkOutPhoto }} style={styles.photoPreviewImage} />
                    <View style={styles.photoPreviewOverlay}>
                      <Text style={[styles.photoPreviewLabel, { color: '#EF4444' }]}>
                        Store OUT
                      </Text>
                      {checkOutTime && (
                        <Text style={styles.photoPreviewTime}>
                          {format(checkOutTime, 'h:mm:ss a')}
                        </Text>
                      )}
                    </View>
                  </View>
                ) : (
                  <>
                    <MaterialCommunityIcons name="location-exit" size={32} color={(storeDestination.trim() && checkInPhoto) ? "#EF4444" : "#D1D5DB"} />
                    <Text style={[styles.checkInOutButtonText, (!storeDestination.trim() || !checkInPhoto) && styles.disabledText]}>Store OUT</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Expenses Section */}
          <View style={styles.expensesSection}>
            <View style={styles.expensesHeader}>
              <MaterialCommunityIcons name="receipt" size={20} color="#F59E0B" />
              <Text style={styles.expensesTitle}>Expenses</Text>
              <View style={styles.expensesBadge}>
                <Text style={styles.expensesBadgeText}>{expenses.length} items</Text>
              </View>
            </View>

            {expenses.map((expense) => (
              <View key={expense.id} style={[styles.expenseCard, expense.odo_pending && styles.expenseCardPending]}>
                <View style={styles.expenseCardHeader}>
                  {/* Show ODO photos for Personal Vehicle, receipt photo for others */}
                  {expense.vehicle_type === 'Personal Vehicle' ? (
                    <View style={styles.odoPhotosContainer}>
                      {expense.odo_start_photo && (
                        <Image source={{ uri: expense.odo_start_photo }} style={styles.odoPhoto} />
                      )}
                      {expense.odo_end_photo && (
                        <Image source={{ uri: expense.odo_end_photo }} style={styles.odoPhoto} />
                      )}
                      {!expense.odo_start_photo && !expense.odo_end_photo && expense.photo_base64 && (
                        <Image source={{ uri: expense.photo_base64 }} style={styles.expenseThumbnail} />
                      )}
                    </View>
                  ) : (
                    <Image source={{ uri: expense.photo_base64 }} style={styles.expenseThumbnail} />
                  )}
                  <View style={styles.expenseHeaderRight}>
                    <Text style={styles.expenseRoute}>
                      {expense.from_location} → {expense.to_location}
                    </Text>
                    <Text style={styles.expenseDetails}>
                      {format(new Date(expense.created_at), 'MMM dd, yyyy h:mm:ss a')}
                    </Text>
                    <View style={styles.expenseVehicleRow}>
                      <MaterialCommunityIcons name="car" size={14} color="#6B7280" />
                      <Text style={styles.expenseVehicle}>
                        {expense.vehicle_type}
                        {expense.vehicle_type === 'Others' && expense.vehicle_other_specify && (
                          `: ${expense.vehicle_other_specify}`
                        )}
                      </Text>
                      {expense.vehicle_type === 'Personal Vehicle' && (
                        <Text style={styles.expenseOdoReading}>
                          ODO: {expense.odo_start || '—'} → {expense.odo_end || '—'}
                        </Text>
                      )}
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => deleteExpense(expense.id)}
                  >
                    <MaterialCommunityIcons name="delete-outline" size={22} color="#9CA3AF" />
                  </TouchableOpacity>
                </View>
                
                {expense.odo_pending ? (
                  <View style={styles.expenseOdoSection}>
                    <Text style={styles.expenseFareTbd}>Fare TBD after ODO End</Text>
                    <TouchableOpacity
                      style={styles.enterOdoEndButton}
                      onPress={() => {
                        // For temp expenses, we need to save first
                        Alert.alert('Save Required', 'Please save the store visit first, then enter ODO End from the Edit Store Visit page.');
                      }}
                    >
                      <MaterialCommunityIcons name="camera" size={16} color="#FFFFFF" />
                      <Text style={styles.enterOdoEndButtonText}>Enter ODO End</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  expense.fare !== undefined && (
                    <Text style={styles.expenseFare}>₱{expense.fare.toFixed(2)}</Text>
                  )
                )}
              </View>
            ))}

            <TouchableOpacity
              style={[styles.addExpenseButton, !storeDestination.trim() && styles.buttonDisabled]}
              onPress={addExpenseItem}
              disabled={!storeDestination.trim()}
            >
              <MaterialCommunityIcons name="plus" size={20} color="#F59E0B" />
              <Text style={styles.addExpenseButtonText}>Add Expense Item</Text>
            </TouchableOpacity>

            {!storeDestination.trim() && (
              <Text style={styles.warningText}>
                Please enter store destination first
              </Text>
            )}
          </View>

          {/* Meal Allowance */}
          <View style={styles.inputSection}>
            <View style={styles.inputLabel}>
              <MaterialCommunityIcons name="silverware-fork-knife" size={20} color="#10B981" />
              <Text style={styles.inputLabelText}>Meal Allowance</Text>
              <Text style={styles.optional}>(once per day, optional)</Text>
            </View>
            {mealAllowanceDisabled && (
              <Text style={styles.disabledText}>
                Meal allowance already added for today
              </Text>
            )}
            <TextInput
              style={[styles.input, mealAllowanceDisabled && styles.inputDisabled]}
              value={mealAllowance}
              onChangeText={setMealAllowance}
              placeholder="Enter meal allowance amount"
              placeholderTextColor="#9CA3AF"
              keyboardType="decimal-pad"
              editable={!mealAllowanceDisabled}
            />
          </View>

          {/* Parking Fee - Only show if there's a Personal Vehicle expense */}
          {hasPersonalVehicle && (
            <View style={styles.inputSection}>
              <View style={styles.inputLabel}>
                <MaterialCommunityIcons name="parking" size={20} color="#3B82F6" />
                <Text style={styles.inputLabelText}>Parking Fee</Text>
                <Text style={styles.optional}>(optional, max ₱25.00)</Text>
              </View>
              <TextInput
                style={styles.input}
                value={parkingFee}
                onChangeText={setParkingFee}
                placeholder="Enter parking fee (0 - 25.00)"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
              />
            </View>
          )}

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={saveStoreVisit}
            disabled={loading}
          >
            <Text style={styles.saveButtonText}>
              {loading ? 'Saving...' : 'Save Store Visit'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  content: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  dateTimeCard: {
    backgroundColor: '#111827',
    margin: 12,
    padding: 14,
    borderRadius: 10,
  },
  dateTimeLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#9CA3AF',
    letterSpacing: 0.5,
  },
  dateTimeValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 4,
  },
  dateTimeSubtext: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  inputSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 12,
    borderRadius: 10,
  },
  inputLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  inputLabelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  required: {
    fontSize: 13,
    color: '#EF4444',
  },
  optional: {
    fontSize: 11,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  inputDisabled: {
    backgroundColor: '#F3F4F6',
    color: '#9CA3AF',
  },
  disabledText: {
    fontSize: 13,
    color: '#EF4444',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  checkInOutSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  checkInOutRow: {
    flexDirection: 'row',
    gap: 12,
  },
  checkInOutButton: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    height: 140,
    overflow: 'hidden',
    position: 'relative',
  },
  checkInOutButtonEmpty: {
    padding: 24,
  },
  checkInOutButtonActive: {
    borderStyle: 'solid',
    borderColor: '#10B981',
    padding: 0,
  },
  checkInOutButtonDisabled: {
    opacity: 0.4,
    borderColor: '#D1D5DB',
  },
  checkInOutButtonContent: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  checkInOutButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 6,
  },
  photoPreview: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 10,
    overflow: 'hidden',
  },
  photoPreviewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  photoPreviewOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 8,
    alignItems: 'center',
  },
  photoPreviewLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
  },
  photoPreviewTime: {
    fontSize: 9,
    color: '#FFFFFF',
    marginTop: 2,
  },
  disabledText: {
    color: '#9CA3AF',
  },
  saveButton: {
    backgroundColor: '#F59E0B',
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 24,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  cameraHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  cameraCloseButton: {
    padding: 4,
  },
  cameraFlipButton: {
    padding: 4,
  },
  cameraTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cameraControls: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
  },
  expensesSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 12,
    borderRadius: 10,
  },
  expensesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 6,
  },
  expensesTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  expensesBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  expensesBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
  },
  expenseCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  expenseCardPending: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  expenseCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  expenseThumbnail: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  odoPhotosContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  odoPhoto: {
    width: 55,
    height: 70,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  expenseHeaderRight: {
    flex: 1,
    marginLeft: 12,
  },
  expenseRoute: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  expenseDetails: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 6,
  },
  expenseVehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  expenseVehicle: {
    fontSize: 12,
    color: '#6B7280',
  },
  expenseOdoReading: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '600',
  },
  expenseOdoPending: {
    fontSize: 11,
    color: '#F59E0B',
    fontWeight: '600',
  },
  expenseOdoSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#FCD34D',
  },
  expenseFareTbd: {
    fontSize: 13,
    color: '#F59E0B',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
  },
  enterOdoEndButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 6,
    alignSelf: 'center',
  },
  enterOdoEndButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  expenseFare: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10B981',
    marginTop: 8,
  },
  deleteButton: {
    padding: 6,
  },
  addExpenseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#F59E0B',
    borderRadius: 8,
    borderStyle: 'dashed',
    padding: 10,
    gap: 6,
  },
  addExpenseButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F59E0B',
  },
  warningText: {
    fontSize: 11,
    color: '#F59E0B',
    marginTop: 8,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  buttonDisabled: {
    opacity: 0.4,
  },
});

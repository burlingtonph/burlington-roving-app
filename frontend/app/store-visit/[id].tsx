import React, { useState, useEffect, useCallback } from 'react';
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
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import { format } from 'date-fns';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function EditStoreVisitScreen() {
  const params = useLocalSearchParams();
  const visitId = params.id as string;

  const [visit, setVisit] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Editable fields
  const [mealAllowance, setMealAllowance] = useState('');
  const [parkingFee, setParkingFee] = useState('');
  const [checkInPhoto, setCheckInPhoto] = useState<string | null>(null);
  const [checkOutPhoto, setCheckOutPhoto] = useState<string | null>(null);
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<Date | null>(null);
  const [mealAllowanceDisabled, setMealAllowanceDisabled] = useState(false);

  // Camera state
  const [showCamera, setShowCamera] = useState(false);
  const [cameraType, setCameraType] = useState<'check-in' | 'check-out'>('check-in');
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraRef, setCameraRef] = useState<any>(null);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('back');

  // Track initial values to detect changes
  const [initialCheckInPhoto, setInitialCheckInPhoto] = useState<string | null>(null);
  const [initialCheckOutPhoto, setInitialCheckOutPhoto] = useState<string | null>(null);
  const [initialExpenseCount, setInitialExpenseCount] = useState(0);

  const toggleCameraFacing = () => {
    setCameraFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const hasUnsavedChanges = () => {
    if (!visit?.is_active) return false; // No changes for ended visits
    
    // Check if Store IN/OUT photos were added or changed
    const checkInChanged = checkInPhoto !== initialCheckInPhoto;
    const checkOutChanged = checkOutPhoto !== initialCheckOutPhoto;
    
    // Check if new expenses were added
    const currentExpenseCount = visit?.expenses?.length || 0;
    const expensesAdded = currentExpenseCount > initialExpenseCount;
    
    return checkInChanged || checkOutChanged || expensesAdded;
  };

  const handleBackPress = () => {
    if (hasUnsavedChanges()) {
      if (Platform.OS === 'web') {
        if (window.confirm('You have unsaved changes. Are you sure you want to discard them?')) {
          router.back();
        }
      } else {
        Alert.alert(
          'Discard Changes?',
          'You have unsaved changes. Are you sure you want to discard them?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Discard', style: 'destructive', onPress: () => router.back() },
          ]
        );
      }
    } else {
      router.back();
    }
  };

  const fetchVisit = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/store-visits/${visitId}`);
      const data = await response.json();
      setVisit(data);
      
      // Populate editable fields
      setMealAllowance(data.meal_allowance ? data.meal_allowance.toString() : '');
      setParkingFee(data.parking_fee ? data.parking_fee.toString() : '');
      setCheckInPhoto(data.check_in_photo || null);
      setCheckOutPhoto(data.check_out_photo || null);
      setCheckInTime(data.check_in_time ? new Date(data.check_in_time) : null);
      setCheckOutTime(data.check_out_time ? new Date(data.check_out_time) : null);
      
      // Set initial values for change detection (only on first load)
      if (loading) {
        setInitialCheckInPhoto(data.check_in_photo || null);
        setInitialCheckOutPhoto(data.check_out_photo || null);
        setInitialExpenseCount(data.expenses?.length || 0);
      }
      
      // Check if meal allowance is already added for this day (excluding this visit)
      checkMealAllowanceAvailability(data);
    } catch (error) {
      console.error('Error fetching visit:', error);
      Alert.alert('Error', 'Failed to load store visit');
    }
    setLoading(false);
  };

  const checkMealAllowanceAvailability = async (currentVisit: any) => {
    try {
      // If this visit already has a meal allowance, don't disable
      if (currentVisit.meal_allowance && currentVisit.meal_allowance > 0) {
        setMealAllowanceDisabled(false);
        return;
      }

      const visitDate = new Date(currentVisit.visit_date);
      const startOfDay = new Date(visitDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(visitDate);
      endOfDay.setHours(23, 59, 59, 999);

      const response = await fetch(
        `${BACKEND_URL}/api/store-visits?start_date=${startOfDay.toISOString()}&end_date=${endOfDay.toISOString()}`
      );
      const visits = await response.json();

      // Check if any OTHER visit on the same day has meal allowance
      const hasMealAllowance = visits.some(
        (v: any) => v.id !== currentVisit.id && v.meal_allowance && v.meal_allowance > 0
      );

      setMealAllowanceDisabled(hasMealAllowance);
    } catch (error) {
      console.error('Error checking meal allowance:', error);
    }
  };

  useEffect(() => {
    fetchVisit();
  }, [visitId]);

  useFocusEffect(
    useCallback(() => {
      fetchVisit();
    }, [visitId])
  );

  const hasPersonalVehicle = visit?.expenses?.some((exp: any) => exp.vehicle_type === 'Personal Vehicle');
  const hasPendingODO = visit?.expenses?.some((exp: any) => exp.odo_pending);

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

  const deleteVisitConfirm = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to delete this store visit?')) {
        performDelete();
      }
    } else {
      Alert.alert('Delete Store Visit', 'Are you sure you want to delete this store visit?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: performDelete },
      ]);
    }
  };

  const performDelete = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/store-visits/${visitId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        router.replace('/(tabs)');
      }
    } catch (error) {
      console.error('Error deleting visit:', error);
      Alert.alert('Error', 'Failed to delete visit');
    }
  };

  const addExpense = () => {
    if (hasPendingODO) {
      Alert.alert('Error', 'Complete pending ODO End before adding new expense');
      return;
    }

    router.push({
      pathname: '/add-expense-modal',
      params: {
        visitId: visitId,
        // Don't pass storeDestination for Edit Store Visit page
        // Store destination auto-fill only applies to New Store Visit
      },
    });
  };

  const enterODOEnd = (expenseId: string) => {
    router.push({
      pathname: `/odo-end/${visitId}/${expenseId}`,
    });
  };

  const deleteExpense = (expenseId: string) => {
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to delete this expense?')) {
        performDeleteExpense(expenseId);
      }
    } else {
      Alert.alert('Delete Expense', 'Are you sure you want to delete this expense?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => performDeleteExpense(expenseId) },
      ]);
    }
  };

  const performDeleteExpense = async (expenseId: string) => {
    try {
      const response = await fetch(
        `${BACKEND_URL}/api/store-visits/${visitId}/expenses/${expenseId}`,
        { method: 'DELETE' }
      );

      if (response.ok) {
        fetchVisit();
      }
    } catch (error) {
      console.error('Error deleting expense:', error);
      Alert.alert('Error', 'Failed to delete expense');
    }
  };

  const performUpdate = async () => {
    const parkingAmount = parseFloat(parkingFee);
    if (parkingFee && parkingAmount > 25) {
      Alert.alert('Error', 'Parking fee cannot exceed ₱25.00');
      return;
    }

    setUpdating(true);
    try {
      const payload = {
        check_in_time: checkInTime?.toISOString(),
        check_out_time: checkOutTime?.toISOString(),
        check_in_photo: checkInPhoto,
        check_out_photo: checkOutPhoto,
        meal_allowance: mealAllowance ? parseFloat(mealAllowance) : null,
        parking_fee: parkingFee ? parseFloat(parkingFee) : null,
      };

      const response = await fetch(`${BACKEND_URL}/api/store-visits/${visitId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        router.replace('/(tabs)');
      } else {
        const error = await response.json();
        Alert.alert('Error', error.detail || 'Failed to update store visit');
        setUpdating(false);
      }
    } catch (error) {
      console.error('Error updating visit:', error);
      Alert.alert('Error', 'Failed to update store visit');
      setUpdating(false);
    }
  };

  const updateStoreVisit = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to update this store visit?')) {
        performUpdate();
      }
    } else {
      Alert.alert('Update Store Visit', 'Are you sure you want to update this store visit?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Update', onPress: performUpdate },
      ]);
    }
  };

  const performEndVisit = async () => {
    try {
      // Save all photos and data when ending the visit
      const payload = {
        check_in_time: checkInTime?.toISOString(),
        check_out_time: checkOutTime?.toISOString(),
        check_in_photo: checkInPhoto,
        check_out_photo: checkOutPhoto,
        meal_allowance: mealAllowance ? parseFloat(mealAllowance) : null,
        parking_fee: parkingFee ? parseFloat(parkingFee) : null,
        is_active: false,
      };

      const response = await fetch(`${BACKEND_URL}/api/store-visits/${visitId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        router.replace('/(tabs)');
      } else {
        const error = await response.json();
        Alert.alert('Error', error.detail || 'Failed to end visit');
      }
    } catch (error) {
      console.error('Error ending visit:', error);
      Alert.alert('Error', 'Failed to end visit');
    }
  };

  const endVisit = () => {
    if (!checkOutPhoto) {
      Alert.alert('Required', 'Please take Store OUT photo before ending visit');
      return;
    }

    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to end this store visit?')) {
        performEndVisit();
      }
    } else {
      Alert.alert('End Store Visit', 'Are you sure you want to end this store visit?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'End Visit', onPress: performEndVisit },
      ]);
    }
  };

  const getTotalAmount = () => {
    let total = 0;
    if (mealAllowance) total += parseFloat(mealAllowance) || 0;
    if (parkingFee) total += parseFloat(parkingFee) || 0;
    visit?.expenses?.forEach((exp: any) => {
      if (exp.fare) total += exp.fare;
    });
    return total.toFixed(2);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!visit) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Store visit not found</Text>
        </View>
      </SafeAreaView>
    );
  }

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
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {visit.is_active ? 'Edit Store Visit' : 'View Store Visit'}
          </Text>
          {visit.is_active ? (
            <TouchableOpacity onPress={deleteVisitConfirm} style={styles.headerDeleteButton}>
              <MaterialCommunityIcons name="delete-outline" size={24} color="#EF4444" />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 32 }} />
          )}
        </View>

        <ScrollView style={styles.content}>
          {/* Date & Time Display */}
          <View style={styles.dateTimeCard}>
            <Text style={styles.dateTimeLabel}>DATE & TIME</Text>
            <Text style={styles.dateTimeValue}>
              {format(new Date(visit.visit_date), 'MMMM dd, yyyy')}
            </Text>
            <Text style={styles.dateTimeSubtext}>
              {format(new Date(visit.visit_date), 'h:mm:ss a')}
            </Text>
            <View style={styles.totalBadge}>
              <Text style={styles.totalBadgeText}>Total: ₱{getTotalAmount()}</Text>
            </View>
            {visit.is_active && (
              <View style={styles.statusBadge}>
                <MaterialCommunityIcons name="clock-outline" size={14} color="#F59E0B" />
                <Text style={styles.statusBadgeText}>Active</Text>
              </View>
            )}
          </View>

          {/* Store Destination (Read-only) */}
          <View style={styles.inputSection}>
            <View style={styles.inputLabel}>
              <MaterialCommunityIcons name="map-marker" size={20} color="#F59E0B" />
              <Text style={styles.inputLabelText}>Store Destination</Text>
            </View>
            <View style={styles.readOnlyField}>
              <Text style={styles.readOnlyText}>{visit.store_destination}</Text>
              <MaterialCommunityIcons name="lock" size={16} color="#9CA3AF" />
            </View>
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
                ]}
                onPress={() => visit.is_active && openCamera('check-in')}
                disabled={!visit.is_active}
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
                    <MaterialCommunityIcons name="location-enter" size={32} color="#10B981" />
                    <Text style={styles.checkInOutButtonText}>Store IN</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.checkInOutButton,
                  !checkOutPhoto && styles.checkInOutButtonEmpty,
                  checkOutPhoto && styles.checkInOutButtonActive,
                  (visit.is_active && !checkInPhoto) && styles.buttonDisabled,
                ]}
                onPress={() => {
                  if (!visit.is_active) return;
                  if (!checkInPhoto) {
                    Alert.alert('Required', 'Please take Store IN photo first');
                    return;
                  }
                  openCamera('check-out');
                }}
                disabled={!visit.is_active || !checkInPhoto}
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
                    <MaterialCommunityIcons name="location-exit" size={32} color={(visit.is_active && checkInPhoto) ? "#EF4444" : "#D1D5DB"} />
                    <Text style={[styles.checkInOutButtonText, (visit.is_active && !checkInPhoto) && styles.disabledText]}>Store OUT</Text>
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
                <Text style={styles.expensesBadgeText}>{visit.expenses?.length || 0} items</Text>
              </View>
            </View>

            {visit.expenses?.map((expense: any) => (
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
                    <Text style={styles.expenseDateTime}>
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
                  {visit.is_active && (
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => deleteExpense(expense.id)}
                    >
                      <MaterialCommunityIcons name="delete-outline" size={22} color="#9CA3AF" />
                    </TouchableOpacity>
                  )}
                </View>
                
                {expense.odo_pending ? (
                  <View style={styles.expenseOdoSection}>
                    <Text style={styles.expenseFareTbd}>Fare TBD after ODO End</Text>
                    {visit.is_active && (
                      <TouchableOpacity
                        style={styles.enterOdoEndButton}
                        onPress={() => enterODOEnd(expense.id)}
                      >
                        <MaterialCommunityIcons name="camera" size={16} color="#FFFFFF" />
                        <Text style={styles.enterOdoEndButtonText}>Enter ODO End</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  expense.fare !== undefined && (
                    <Text style={styles.expenseFare}>₱{expense.fare?.toFixed(2) || '0.00'}</Text>
                  )
                )}
              </View>
            ))}

            {visit.is_active && (
              <TouchableOpacity
                style={styles.addExpenseButton}
                onPress={addExpense}
              >
                <MaterialCommunityIcons name="plus" size={20} color="#F59E0B" />
                <Text style={styles.addExpenseButtonText}>Add Expense Item</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Meal Allowance */}
          <View style={styles.inputSection}>
            <View style={styles.inputLabel}>
              <MaterialCommunityIcons name="silverware-fork-knife" size={20} color="#10B981" />
              <Text style={styles.inputLabelText}>Meal Allowance</Text>
              <Text style={styles.optional}>(once per day, optional)</Text>
            </View>
            {mealAllowanceDisabled && visit.is_active && (
              <Text style={styles.mealAllowanceDisabledText}>
                Meal allowance already added for today
              </Text>
            )}
            {visit.is_active ? (
              <TextInput
                style={[styles.input, mealAllowanceDisabled && styles.inputDisabled]}
                value={mealAllowance}
                onChangeText={setMealAllowance}
                placeholder="Enter meal allowance amount"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                editable={!mealAllowanceDisabled}
              />
            ) : (
              <View style={styles.readOnlyField}>
                <Text style={styles.readOnlyText}>
                  {mealAllowance ? `₱${parseFloat(mealAllowance).toFixed(2)}` : 'No meal allowance'}
                </Text>
              </View>
            )}
          </View>

          {/* Parking Fee - Only show if there's a Personal Vehicle expense */}
          {hasPersonalVehicle && (
            <View style={styles.inputSection}>
              <View style={styles.inputLabel}>
                <MaterialCommunityIcons name="parking" size={20} color="#3B82F6" />
                <Text style={styles.inputLabelText}>Parking Fee</Text>
                <Text style={styles.optional}>(optional, max ₱25.00)</Text>
              </View>
              {visit.is_active ? (
                <TextInput
                  style={styles.input}
                  value={parkingFee}
                  onChangeText={setParkingFee}
                  placeholder="Enter parking fee (0 - 25.00)"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="decimal-pad"
                />
              ) : (
                <View style={styles.readOnlyField}>
                  <Text style={styles.readOnlyText}>
                    {parkingFee ? `₱${parseFloat(parkingFee).toFixed(2)}` : 'No parking fee'}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Update and End Buttons for Active Visits */}
          {visit.is_active && (
            <>
              <TouchableOpacity
                style={[styles.updateButton, updating && styles.buttonDisabled]}
                onPress={updateStoreVisit}
                disabled={updating}
              >
                <MaterialCommunityIcons name="content-save" size={18} color="#FFFFFF" />
                <Text style={styles.updateButtonText}>
                  {updating ? 'Updating...' : 'Update Store Visit'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.endVisitButton, !checkOutPhoto && styles.buttonDisabled]}
                onPress={endVisit}
                disabled={!checkOutPhoto}
              >
                <MaterialCommunityIcons name="check-circle" size={18} color="#FFFFFF" />
                <Text style={styles.endVisitButtonText}>End Store Visit</Text>
              </TouchableOpacity>

              {!checkOutPhoto && (
                <Text style={styles.warningText}>
                  Store OUT photo is required to end this visit
                </Text>
              )}
            </>
          )}

          {/* Store Visit Ended Indicator for Ended Visits */}
          {!visit.is_active && (
            <View style={styles.storeVisitEndedContainer}>
              <MaterialCommunityIcons name="check" size={20} color="#10B981" />
              <Text style={styles.storeVisitEndedText}>Store Visit Ended</Text>
            </View>
          )}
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
  headerDeleteButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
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
  totalBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 10,
  },
  totalBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
    gap: 4,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#92400E',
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
  readOnlyField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#F9FAFB',
  },
  readOnlyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    flex: 1,
  },
  checkInOutSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 12,
    borderRadius: 10,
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
  expenseDateTime: {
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
  mealAllowanceDisabledText: {
    fontSize: 12,
    color: '#EF4444',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  inputDisabled: {
    backgroundColor: '#F3F4F6',
    color: '#9CA3AF',
  },
  updateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    marginHorizontal: 12,
    marginTop: 8,
    padding: 12,
    borderRadius: 10,
    gap: 6,
  },
  updateButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  endVisitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    marginHorizontal: 12,
    marginTop: 10,
    marginBottom: 24,
    padding: 12,
    borderRadius: 10,
    gap: 6,
  },
  endVisitButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  storeVisitEndedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D1FAE5',
    marginHorizontal: 12,
    marginTop: 16,
    marginBottom: 24,
    padding: 16,
    borderRadius: 10,
    gap: 8,
  },
  storeVisitEndedText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#065F46',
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
});

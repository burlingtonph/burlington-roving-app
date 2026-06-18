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
import { router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import { format } from 'date-fns';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function NewStoreVisitScreen() {
  const [storeDestination, setStoreDestination] = useState('');
  const [mealAllowance, setMealAllowance] = useState('');
  const [parkingFee, setParkingFee] = useState('');
  const [checkInPhoto, setCheckInPhoto] = useState<string | null>(null);
  const [checkOutPhoto, setCheckOutPhoto] = useState<string | null>(null);
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<Date | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraType, setCameraType] = useState<'check-in' | 'check-out'>('check-in');
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraRef, setCameraRef] = useState<any>(null);
  const [mealAllowanceDisabled, setMealAllowanceDisabled] = useState(false);
  const [loading, setLoading] = useState(false);

  const visitDate = new Date();

  useEffect(() => {
    checkMealAllowanceAvailability();
  }, []);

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

  const saveStoreVisit = async () => {
    if (!storeDestination.trim()) {
      Alert.alert('Error', 'Please enter store destination');
      return;
    }

    if (!checkInPhoto || !checkOutPhoto) {
      Alert.alert('Error', 'Please take both Check-IN and Check-OUT photos');
      return;
    }

    const parkingAmount = parseFloat(parkingFee);
    if (parkingAmount > 25) {
      Alert.alert('Error', 'Parking fee cannot exceed ₱25.00');
      return;
    }

    Alert.alert(
      'Save Store Visit',
      'Are you sure you want to save this store visit?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save',
          onPress: async () => {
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
                const data = await response.json();
                Alert.alert('Success', 'Store visit created successfully', [
                  {
                    text: 'OK',
                    onPress: () => router.replace(`/store-visit/${data.id}`),
                  },
                ]);
              } else {
                const error = await response.json();
                Alert.alert('Error', error.detail || 'Failed to create store visit');
              }
            } catch (error) {
              console.error('Error saving store visit:', error);
              Alert.alert('Error', 'Failed to save store visit');
            }
            setLoading(false);
          },
        },
      ]
    );
  };

  if (showCamera) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          ref={(ref) => setCameraRef(ref)}
          facing="back"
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
              <View style={{ width: 40 }} />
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
                  checkInPhoto && styles.checkInOutButtonActive,
                ]}
                onPress={() => openCamera('check-in')}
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
                  checkOutPhoto && styles.checkInOutButtonActive,
                ]}
                onPress={() => openCamera('check-out')}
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
                    <MaterialCommunityIcons name="location-exit" size={32} color="#EF4444" />
                    <Text style={styles.checkInOutButtonText}>Store OUT</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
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

          {/* Parking Fee */}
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
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  content: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  dateTimeCard: {
    backgroundColor: '#111827',
    margin: 16,
    padding: 20,
    borderRadius: 12,
  },
  dateTimeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
    letterSpacing: 1,
  },
  dateTimeValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 8,
  },
  dateTimeSubtext: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 4,
  },
  inputSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  inputLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  inputLabelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  required: {
    fontSize: 16,
    color: '#EF4444',
  },
  optional: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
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
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
  },
  checkInOutButtonActive: {
    borderStyle: 'solid',
    borderColor: '#10B981',
  },
  checkInOutButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 8,
  },
  photoPreview: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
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
    fontSize: 12,
    fontWeight: '700',
    color: '#10B981',
  },
  photoPreviewTime: {
    fontSize: 10,
    color: '#FFFFFF',
    marginTop: 2,
  },
  saveButton: {
    backgroundColor: '#F59E0B',
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 32,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  saveButtonText: {
    fontSize: 18,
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

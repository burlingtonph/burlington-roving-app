import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const TEMP_EXPENSES_KEY = '@temp_expenses';

const VEHICLE_TYPES = [
  'Tricycle',
  'Jeepney',
  'Bus',
  'Taxi',
  'Grab/Ride-hailing',
  'MRT/LRT/Train',
  'Personal Vehicle',
  'Others',
];

export default function AddExpenseModal() {
  const params = useLocalSearchParams();
  const { visitId, fromLocation, toLocation, storeDestination } = params as {
    visitId?: string;
    fromLocation?: string;
    toLocation?: string;
    storeDestination?: string;
  };

  const [photo, setPhoto] = useState<string | null>(null);
  const [from, setFrom] = useState(fromLocation || '');
  const [to, setTo] = useState(toLocation || storeDestination || '');
  const [vehicleType, setVehicleType] = useState('');
  const [vehicleOtherSpecify, setVehicleOtherSpecify] = useState('');
  const [fare, setFare] = useState('');
  const [odoStart, setOdoStart] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [cameraType, setCameraType] = useState<'receipt' | 'odo'>('receipt');
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraRef, setCameraRef] = useState<any>(null);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('back');
  const [showVehiclePicker, setShowVehiclePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  const isPersonalVehicle = vehicleType === 'Personal Vehicle';
  const isOthers = vehicleType === 'Others';

  const toggleCameraFacing = () => {
    setCameraFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const openCamera = async (type: 'receipt' | 'odo') => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permission Required', 'Camera permission is required');
        return;
      }
    }

    setCameraType(type);
    setShowCamera(true);
  };

  const takePicture = async () => {
    if (!cameraRef) return;

    try {
      const photoResult = await cameraRef.takePictureAsync({
        quality: 0.6,
        base64: true,
      });

      const manipResult = await ImageManipulator.manipulateAsync(
        photoResult.uri,
        [{ resize: { width: 800 } }],
        { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );

      const base64Image = `data:image/jpeg;base64,${manipResult.base64}`;
      setPhoto(base64Image);
      setShowCamera(false);
    } catch (error) {
      console.error('Error taking picture:', error);
      Alert.alert('Error', 'Failed to take picture');
    }
  };

  const saveExpense = async () => {
    if (!photo) {
      Alert.alert('Error', 'Please take a receipt photo');
      return;
    }

    if (!from.trim() || !to.trim()) {
      Alert.alert('Error', 'Please enter from and to locations');
      return;
    }

    if (!vehicleType) {
      Alert.alert('Error', 'Please select vehicle type');
      return;
    }

    if (isOthers && !vehicleOtherSpecify.trim()) {
      Alert.alert('Error', 'Please specify the vehicle type');
      return;
    }

    if (isPersonalVehicle && !odoStart) {
      Alert.alert('Error', 'Please enter ODO Start reading');
      return;
    }

    if (!isPersonalVehicle && !fare) {
      Alert.alert('Error', 'Please enter fare amount');
      return;
    }

    Alert.alert('Save Expense', 'Are you sure you want to add this expense?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Save',
        onPress: async () => {
          setLoading(true);
          try {
            const payload: any = {
              id: `temp_${Date.now()}`,
              photo_base64: photo,
              from_location: from,
              to_location: to,
              vehicle_type: vehicleType,
              vehicle_other_specify: isOthers ? vehicleOtherSpecify : undefined,
              created_at: new Date().toISOString(),
            };

            if (isPersonalVehicle) {
              payload.odo_start = parseFloat(odoStart);
              payload.odo_start_photo = photo;
              payload.odo_pending = true;
            } else {
              payload.fare = parseFloat(fare);
            }

            // Check if this is a new visit (not yet saved)
            if (visitId === 'new-visit-temp') {
              // Save to AsyncStorage for new visits
              const existingExpenses = await AsyncStorage.getItem(TEMP_EXPENSES_KEY);
              const expenses = existingExpenses ? JSON.parse(existingExpenses) : [];
              expenses.push(payload);
              await AsyncStorage.setItem(TEMP_EXPENSES_KEY, JSON.stringify(expenses));
              
              Alert.alert('Success', 'Expense added successfully', [
                {
                  text: 'OK',
                  onPress: () => router.back(),
                },
              ]);
            } else {
              // Save to backend for existing visits
              const response = await fetch(
                `${BACKEND_URL}/api/store-visits/${visitId}/expenses`,
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(payload),
                }
              );

              if (response.ok) {
                Alert.alert('Success', 'Expense added successfully', [
                  {
                    text: 'OK',
                    onPress: () => router.back(),
                  },
                ]);
              } else {
                const error = await response.json();
                Alert.alert('Error', error.detail || 'Failed to add expense');
              }
            }
          } catch (error) {
            console.error('Error saving expense:', error);
            Alert.alert('Error', 'Failed to save expense');
          }
          setLoading(false);
        },
      },
    ]);
  };

  if (showCamera) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView style={styles.camera} ref={(ref) => setCameraRef(ref)} facing={cameraFacing}>
          <SafeAreaView style={styles.cameraOverlay}>
            <View style={styles.cameraHeader}>
              <TouchableOpacity
                style={styles.cameraCloseButton}
                onPress={() => setShowCamera(false)}
              >
                <MaterialCommunityIcons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.cameraTitle}>
                Take {cameraType === 'receipt' ? 'Receipt' : 'ODO'} Photo
              </Text>
              <TouchableOpacity
                style={styles.cameraFlipButton}
                onPress={toggleCameraFacing}
              >
                <MaterialCommunityIcons name="camera-flip" size={24} color="#FFFFFF" />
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
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <MaterialCommunityIcons name="close" size={22} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Add Expense Item</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView style={styles.content}>
          {/* Photo */}
          <View style={styles.section}>
            <View style={styles.sectionLabel}>
              <MaterialCommunityIcons name="camera" size={18} color="#F59E0B" />
              <Text style={styles.sectionLabelText}>Photo</Text>
              <Text style={styles.required}>*</Text>
            </View>

            <TouchableOpacity
              style={[styles.photoButton, photo && styles.photoButtonActive]}
              onPress={() => openCamera('receipt')}
            >
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photoPreview} />
              ) : (
                <>
                  <MaterialCommunityIcons name="camera-outline" size={32} color="#9CA3AF" />
                  <Text style={styles.photoButtonText}>Tap to take a photo</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* From & To */}
          <View style={styles.row}>
            <View style={[styles.section, { flex: 1 }]}>
              <View style={styles.sectionLabel}>
                <Text style={styles.sectionLabelText}>From</Text>
                <Text style={styles.required}>*</Text>
              </View>
              <TextInput
                style={styles.input}
                value={from}
                onChangeText={setFrom}
                placeholder="Origin"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View style={[styles.section, { flex: 1 }]}>
              <View style={styles.sectionLabel}>
                <Text style={styles.sectionLabelText}>To</Text>
                <Text style={styles.required}>*</Text>
              </View>
              <TextInput
                style={styles.input}
                value={to}
                onChangeText={setTo}
                placeholder="Destination"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>

          {/* Vehicle Type */}
          <View style={styles.section}>
            <View style={styles.sectionLabel}>
              <Text style={styles.sectionLabelText}>Vehicle Type</Text>
              <Text style={styles.required}>*</Text>
            </View>

            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setShowVehiclePicker(true)}
            >
              <Text style={vehicleType ? styles.selectButtonTextActive : styles.selectButtonText}>
                {vehicleType || 'Select vehicle type'}
              </Text>
              <MaterialCommunityIcons name="chevron-down" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Others - Specify */}
          {isOthers && (
            <View style={styles.section}>
              <View style={styles.sectionLabel}>
                <Text style={styles.sectionLabelText}>Specify Vehicle</Text>
                <Text style={styles.required}>*</Text>
              </View>
              <TextInput
                style={styles.input}
                value={vehicleOtherSpecify}
                onChangeText={setVehicleOtherSpecify}
                placeholder="Enter vehicle type"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          )}

          {/* Personal Vehicle - ODO Start */}
          {isPersonalVehicle && (
            <View style={styles.odoSection}>
              <Text style={styles.odoTitle}>Odometer Start Reading</Text>
              <TextInput
                style={styles.input}
                value={odoStart}
                onChangeText={setOdoStart}
                placeholder="Enter ODO Start (km)"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
              />
              <Text style={styles.odoHint}>
                💡 You'll enter the ODO End and take another photo after completing the trip.
              </Text>
            </View>
          )}

          {/* Fare (for non-personal vehicles) */}
          {!isPersonalVehicle && vehicleType && (
            <View style={styles.section}>
              <View style={styles.sectionLabel}>
                <Text style={styles.sectionLabelText}>Fare Amount</Text>
                <Text style={styles.required}>*</Text>
              </View>
              <TextInput
                style={styles.input}
                value={fare}
                onChangeText={setFare}
                placeholder="Enter fare amount"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
              />
            </View>
          )}

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={saveExpense}
            disabled={loading}
          >
            <MaterialCommunityIcons name="check" size={18} color="#FFFFFF" />
            <Text style={styles.saveButtonText}>
              {loading ? 'Saving...' : isPersonalVehicle ? 'Save ODO Start' : 'Add Expense Item'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Vehicle Picker Modal */}
      <Modal visible={showVehiclePicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Vehicle Type</Text>
              <TouchableOpacity onPress={() => setShowVehiclePicker(false)}>
                <MaterialCommunityIcons name="close" size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {VEHICLE_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.vehicleOption,
                    vehicleType === type && styles.vehicleOptionActive,
                  ]}
                  onPress={() => {
                    setVehicleType(type);
                    setShowVehiclePicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.vehicleOptionText,
                      vehicleType === type && styles.vehicleOptionTextActive,
                    ]}
                  >
                    {type}
                  </Text>
                  {vehicleType === type && (
                    <MaterialCommunityIcons name="check-circle" size={20} color="#F59E0B" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  content: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  section: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 12,
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
  },
  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  sectionLabelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  required: {
    fontSize: 13,
    color: '#EF4444',
  },
  photoButton: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
  },
  photoButtonActive: {
    borderStyle: 'solid',
    borderColor: '#F59E0B',
    padding: 0,
  },
  photoButtonText: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 8,
  },
  photoPreview: {
    width: '100%',
    height: 140,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 10,
    backgroundColor: '#FFFFFF',
  },
  selectButtonText: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  selectButtonTextActive: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '500',
  },
  odoSection: {
    backgroundColor: '#FEF3C7',
    marginHorizontal: 12,
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
  },
  odoTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#92400E',
    marginBottom: 8,
  },
  odoHint: {
    fontSize: 11,
    color: '#92400E',
    marginTop: 8,
    lineHeight: 16,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    marginHorizontal: 12,
    marginTop: 16,
    marginBottom: 24,
    padding: 12,
    borderRadius: 10,
    gap: 6,
  },
  saveButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  saveButtonText: {
    fontSize: 14,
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
    padding: 16,
  },
  cameraCloseButton: {
    padding: 4,
  },
  cameraFlipButton: {
    padding: 4,
  },
  cameraTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cameraControls: {
    position: 'absolute',
    bottom: 32,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButtonInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  vehicleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  vehicleOptionActive: {
    backgroundColor: '#FEF3C7',
  },
  vehicleOptionText: {
    fontSize: 14,
    color: '#374151',
  },
  vehicleOptionTextActive: {
    fontSize: 14,
    color: '#92400E',
    fontWeight: '600',
  },
});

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
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ODOEndScreen() {
  const params = useLocalSearchParams();
  const { visitId, expenseId } = params as { visitId: string; expenseId: string };

  const [expense, setExpense] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [odoEndPhoto, setOdoEndPhoto] = useState<string | null>(null);
  const [odoEnd, setOdoEnd] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraRef, setCameraRef] = useState<any>(null);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('back');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch visit to get the expense
      const visitResponse = await fetch(`${BACKEND_URL}/api/store-visits/${visitId}`);
      const visitData = await visitResponse.json();
      const expenseData = visitData.expenses.find((exp: any) => exp.id === expenseId);
      setExpense(expenseData);

      // Fetch settings for per_km_rate
      const settingsResponse = await fetch(`${BACKEND_URL}/api/settings`);
      const settingsData = await settingsResponse.json();
      setSettings(settingsData);
    } catch (error) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', 'Failed to load expense data');
    }
    setLoading(false);
  };

  const toggleCameraFacing = () => {
    setCameraFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const openCamera = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permission Required', 'Camera permission is required');
        return;
      }
    }
    setShowCamera(true);
  };

  const takePicture = async () => {
    if (!cameraRef) return;

    try {
      const photo = await cameraRef.takePictureAsync({
        quality: 0.6,
        base64: true,
      });

      const manipResult = await ImageManipulator.manipulateAsync(
        photo.uri,
        [{ resize: { width: 800 } }],
        { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );

      const base64Image = `data:image/jpeg;base64,${manipResult.base64}`;
      setOdoEndPhoto(base64Image);
      setShowCamera(false);
    } catch (error) {
      console.error('Error taking picture:', error);
      Alert.alert('Error', 'Failed to take picture');
    }
  };

  const calculateFare = () => {
    if (!odoEnd || !expense?.odo_start || !settings?.per_km_rate) return 0;
    const kmTraveled = parseFloat(odoEnd) - expense.odo_start;
    if (kmTraveled < 0) return 0;
    return kmTraveled * settings.per_km_rate;
  };

  const performSave = async () => {
    setSaving(true);
    try {
      const fare = calculateFare();
      const response = await fetch(
        `${BACKEND_URL}/api/store-visits/${visitId}/expenses/${expenseId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            odo_end: parseFloat(odoEnd),
            odo_end_photo: odoEndPhoto,
            fare: fare,
            odo_pending: false,
          }),
        }
      );

      if (response.ok) {
        router.back();
      } else {
        const error = await response.json();
        Alert.alert('Error', error.detail || 'Failed to update expense');
      }
    } catch (error) {
      console.error('Error saving ODO End:', error);
      Alert.alert('Error', 'Failed to save ODO End');
    }
    setSaving(false);
  };

  const saveODOEnd = () => {
    if (!odoEndPhoto) {
      Alert.alert('Required', 'Please take ODO End photo');
      return;
    }

    if (!odoEnd || parseFloat(odoEnd) <= 0) {
      Alert.alert('Required', 'Please enter valid ODO End reading');
      return;
    }

    if (parseFloat(odoEnd) <= expense.odo_start) {
      Alert.alert('Error', 'ODO End must be greater than ODO Start');
      return;
    }

    const fare = calculateFare();
    const distance = parseFloat(odoEnd) - expense.odo_start;

    if (Platform.OS === 'web') {
      if (window.confirm(`Distance: ${distance.toFixed(2)} km\nFare: ₱${fare.toFixed(2)}\n\nConfirm and compute fare?`)) {
        performSave();
      }
    } else {
      Alert.alert(
        'Complete Trip',
        `Distance: ${distance.toFixed(2)} km\nFare: ₱${fare.toFixed(2)}\n\nConfirm and compute fare?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Confirm', onPress: performSave },
        ]
      );
    }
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
                <MaterialCommunityIcons name="close" size={28} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.cameraTitle}>Take ODO End Photo</Text>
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

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!expense) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Expense not found</Text>
        </View>
      </SafeAreaView>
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
          <Text style={styles.headerTitle}>ODO End — Personal Vehicle</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView style={styles.content}>
          {/* Trip Started Card */}
          <View style={styles.tripCard}>
            <Text style={styles.tripCardLabel}>TRIP STARTED</Text>
            <View style={styles.tripCardContent}>
              {expense.odo_start_photo && (
                <Image source={{ uri: expense.odo_start_photo }} style={styles.tripPhoto} />
              )}
              <View style={styles.tripInfo}>
                <Text style={styles.tripRoute}>
                  {expense.from_location} → {expense.to_location}
                </Text>
                <Text style={styles.tripOdoStart}>
                  ODO Start: <Text style={styles.tripOdoValue}>{expense.odo_start} km</Text>
                </Text>
              </View>
            </View>
          </View>

          {/* ODO End Photo Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="camera" size={20} color="#111827" />
              <Text style={styles.sectionTitle}>ODO End Photo</Text>
              <Text style={styles.required}>*</Text>
            </View>
            
            <TouchableOpacity
              style={[styles.photoButton, odoEndPhoto && styles.photoButtonActive]}
              onPress={openCamera}
            >
              {odoEndPhoto ? (
                <Image source={{ uri: odoEndPhoto }} style={styles.photoPreview} />
              ) : (
                <>
                  <MaterialCommunityIcons name="camera-outline" size={48} color="#D1D5DB" />
                  <Text style={styles.photoButtonText}>Tap to take ODO End photo</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* ODO End Reading Section */}
          <View style={styles.inputCard}>
            <Text style={styles.inputCardLabel}>ODOMETER END READING</Text>
            <TextInput
              style={styles.input}
              value={odoEnd}
              onChangeText={setOdoEnd}
              placeholder="Enter ODO End (km)"
              placeholderTextColor="#9CA3AF"
              keyboardType="decimal-pad"
            />
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={saveODOEnd}
            disabled={saving}
          >
            <MaterialCommunityIcons name="check" size={20} color="#FFFFFF" />
            <Text style={styles.saveButtonText}>
              {saving ? 'Saving...' : 'Save ODO End & Compute Fare'}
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
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#FFFFFF',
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
    padding: 16,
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
  tripCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  tripCardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D97706',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  tripCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tripPhoto: {
    width: 100,
    height: 70,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  tripInfo: {
    flex: 1,
    marginLeft: 16,
  },
  tripRoute: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  tripOdoStart: {
    fontSize: 14,
    color: '#D97706',
  },
  tripOdoValue: {
    fontWeight: '700',
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  required: {
    fontSize: 14,
    color: '#EF4444',
    fontWeight: '600',
  },
  photoButton: {
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    minHeight: 160,
  },
  photoButtonActive: {
    borderStyle: 'solid',
    borderColor: '#F59E0B',
    padding: 0,
    overflow: 'hidden',
  },
  photoButtonText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 12,
  },
  photoPreview: {
    width: '100%',
    height: 160,
    borderRadius: 10,
    resizeMode: 'cover',
  },
  inputCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  inputCardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D97706',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 24,
  },
  saveButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  saveButtonText: {
    fontSize: 16,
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
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButtonInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFFFFF',
  },
});

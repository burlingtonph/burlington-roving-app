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

  const saveODOEnd = () => {
    if (!odoEndPhoto) {
      Alert.alert('Error', 'Please take ODO End photo');
      return;
    }

    if (!odoEnd || parseFloat(odoEnd) <= 0) {
      Alert.alert('Error', 'Please enter valid ODO End reading');
      return;
    }

    if (parseFloat(odoEnd) <= expense.odo_start) {
      Alert.alert('Error', 'ODO End must be greater than ODO Start');
      return;
    }

    const fare = calculateFare();

    Alert.alert(
      'Complete Trip',
      `ODO Start: ${expense.odo_start} km\nODO End: ${odoEnd} km\nDistance: ${(
        parseFloat(odoEnd) - expense.odo_start
      ).toFixed(2)} km\nFare: ₱${fare.toFixed(2)}\n\nConfirm and compute fare?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setSaving(true);
            try {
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
                Alert.alert('Success', 'Trip completed and fare calculated', [
                  {
                    text: 'OK',
                    onPress: () => router.back(),
                  },
                ]);
              } else {
                const error = await response.json();
                Alert.alert('Error', error.detail || 'Failed to update expense');
              }
            } catch (error) {
              console.error('Error saving ODO End:', error);
              Alert.alert('Error', 'Failed to save ODO End');
            }
            setSaving(false);
          },
        },
      ]
    );
  };

  if (showCamera) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView style={styles.camera} ref={(ref) => setCameraRef(ref)} facing="back">
          <SafeAreaView style={styles.cameraOverlay}>
            <View style={styles.cameraHeader}>
              <TouchableOpacity
                style={styles.cameraCloseButton}
                onPress={() => setShowCamera(false)}
              >
                <MaterialCommunityIcons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.cameraTitle}>Take ODO End Photo</Text>
              <View style={{ width: 32 }} />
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

  const fare = calculateFare();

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
          <Text style={styles.headerTitle}>Complete Trip</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView style={styles.content}>
          {/* Trip Info */}
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>From → To</Text>
              <Text style={styles.infoValue}>
                {expense.from_location} → {expense.to_location}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Vehicle Type</Text>
              <Text style={styles.infoValue}>{expense.vehicle_type}</Text>
            </View>
          </View>

          {/* ODO Start (Already completed) */}
          <View style={styles.odoCard}>
            <View style={styles.odoHeader}>
              <MaterialCommunityIcons name="gauge" size={20} color="#10B981" />
              <Text style={styles.odoTitle}>Trip Started</Text>
              <MaterialCommunityIcons name="check-circle" size={18} color="#10B981" />
            </View>

            {expense.odo_start_photo && (
              <Image source={{ uri: expense.odo_start_photo }} style={styles.odoPhoto} />
            )}

            <View style={styles.odoReading}>
              <Text style={styles.odoReadingLabel}>ODO Start</Text>
              <Text style={styles.odoReadingValue}>{expense.odo_start} km</Text>
            </View>
          </View>

          {/* ODO End (To be completed) */}
          <View style={[styles.odoCard, styles.odoCardActive]}>
            <View style={styles.odoHeader}>
              <MaterialCommunityIcons name="gauge" size={20} color="#F59E0B" />
              <Text style={styles.odoTitle}>Complete Trip</Text>
            </View>

            {/* ODO End Photo */}
            <TouchableOpacity
              style={[styles.photoButton, odoEndPhoto && styles.photoButtonActive]}
              onPress={openCamera}
            >
              {odoEndPhoto ? (
                <Image source={{ uri: odoEndPhoto }} style={styles.odoPhoto} />
              ) : (
                <>
                  <MaterialCommunityIcons name="camera-outline" size={32} color="#9CA3AF" />
                  <Text style={styles.photoButtonText}>Tap to take ODO End photo</Text>
                </>
              )}
            </TouchableOpacity>

            {/* ODO End Reading */}
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Odometer End Reading (km)</Text>
              <TextInput
                style={styles.input}
                value={odoEnd}
                onChangeText={setOdoEnd}
                placeholder="Enter ODO End reading"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
              />
            </View>

            {/* Calculation Preview */}
            {odoEnd && parseFloat(odoEnd) > expense.odo_start && (
              <View style={styles.calculationCard}>
                <View style={styles.calcRow}>
                  <Text style={styles.calcLabel}>Distance Traveled</Text>
                  <Text style={styles.calcValue}>
                    {(parseFloat(odoEnd) - expense.odo_start).toFixed(2)} km
                  </Text>
                </View>
                <View style={styles.calcRow}>
                  <Text style={styles.calcLabel}>Rate per km</Text>
                  <Text style={styles.calcValue}>₱{settings?.per_km_rate.toFixed(2)}</Text>
                </View>
                <View style={[styles.calcRow, styles.calcRowTotal]}>
                  <Text style={styles.calcLabelTotal}>Total Fare</Text>
                  <Text style={styles.calcValueTotal}>₱{fare.toFixed(2)}</Text>
                </View>
              </View>
            )}
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={saveODOEnd}
            disabled={saving}
          >
            <MaterialCommunityIcons name="calculator" size={18} color="#FFFFFF" />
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    margin: 12,
    padding: 12,
    borderRadius: 10,
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
  },
  odoCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 12,
    borderRadius: 10,
  },
  odoCardActive: {
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  odoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  odoTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  odoPhoto: {
    width: '100%',
    height: 140,
    borderRadius: 8,
    resizeMode: 'cover',
    marginBottom: 10,
  },
  odoReading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3F4F6',
    padding: 10,
    borderRadius: 8,
  },
  odoReadingLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  odoReadingValue: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '700',
  },
  photoButton: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
    marginBottom: 12,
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
  inputSection: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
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
  calculationCard: {
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  calcRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calcRowTotal: {
    paddingTop: 8,
    borderTopWidth: 2,
    borderTopColor: '#F59E0B',
    marginTop: 4,
  },
  calcLabel: {
    fontSize: 12,
    color: '#92400E',
    fontWeight: '500',
  },
  calcValue: {
    fontSize: 13,
    color: '#92400E',
    fontWeight: '600',
  },
  calcLabelTotal: {
    fontSize: 14,
    color: '#92400E',
    fontWeight: '700',
  },
  calcValueTotal: {
    fontSize: 18,
    color: '#92400E',
    fontWeight: 'bold',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    marginHorizontal: 12,
    marginTop: 4,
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
});

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { format } from 'date-fns';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function StoreVisitDetailScreen() {
  const params = useLocalSearchParams();
  const visitId = params.id as string;

  const [visit, setVisit] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchVisit = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/store-visits/${visitId}`);
      const data = await response.json();
      setVisit(data);
    } catch (error) {
      console.error('Error fetching visit:', error);
      Alert.alert('Error', 'Failed to load store visit');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchVisit();
  }, [visitId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchVisit();
    setRefreshing(false);
  }, [visitId]);

  const deleteVisitConfirm = () => {
    Alert.alert('Delete Store Visit', 'Are you sure you want to delete this store visit?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await fetch(`${BACKEND_URL}/api/store-visits/${visitId}`, {
              method: 'DELETE',
            });

            if (response.ok) {
              Alert.alert('Success', 'Store visit deleted', [
                { text: 'OK', onPress: () => router.replace('/(tabs)') },
              ]);
            }
          } catch (error) {
            console.error('Error deleting visit:', error);
            Alert.alert('Error', 'Failed to delete visit');
          }
        },
      },
    ]);
  };

  const addExpense = () => {
    const hasPendingODO = visit?.expenses?.some((exp: any) => exp.odo_pending);
    
    if (hasPendingODO) {
      Alert.alert('Error', 'Complete pending ODO End before adding new expense');
      return;
    }

    router.push({
      pathname: '/add-expense-modal',
      params: {
        visitId: visitId,
        storeDestination: visit?.store_destination,
      },
    });
  };

  const enterODOEnd = (expenseId: string) => {
    router.push({
      pathname: `/odo-end/${visitId}/${expenseId}`,
    });
  };

  const deleteExpense = (expenseId: string) => {
    Alert.alert('Delete Expense', 'Are you sure you want to delete this expense?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await fetch(
              `${BACKEND_URL}/api/store-visits/${visitId}/expenses/${expenseId}`,
              { method: 'DELETE' }
            );

            if (response.ok) {
              Alert.alert('Success', 'Expense deleted');
              fetchVisit();
            }
          } catch (error) {
            console.error('Error deleting expense:', error);
            Alert.alert('Error', 'Failed to delete expense');
          }
        },
      },
    ]);
  };

  const endVisit = () => {
    const hasPendingODO = visit?.expenses?.some((exp: any) => exp.odo_pending);

    if (hasPendingODO) {
      Alert.alert('Error', 'Complete all pending ODO End before ending visit');
      return;
    }

    Alert.alert('End Store Visit', 'Are you sure you want to end this store visit?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'End Visit',
        onPress: async () => {
          try {
            const response = await fetch(`${BACKEND_URL}/api/store-visits/${visitId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ is_active: false }),
            });

            if (response.ok) {
              Alert.alert('Success', 'Store visit ended', [
                { text: 'OK', onPress: () => router.back() },
              ]);
            }
          } catch (error) {
            console.error('Error ending visit:', error);
            Alert.alert('Error', 'Failed to end visit');
          }
        },
      },
    ]);
  };

  const getTotalAmount = () => {
    let total = 0;
    if (visit?.meal_allowance) total += visit.meal_allowance;
    if (visit?.parking_fee) total += visit.parking_fee;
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

  const hasPendingODO = visit.expenses?.some((exp: any) => exp.odo_pending);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Store Visit</Text>
        <TouchableOpacity onPress={() => deleteVisitConfirm()} style={styles.deleteButton}>
          <MaterialCommunityIcons name="delete-outline" size={22} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <MaterialCommunityIcons name="store" size={24} color="#F59E0B" />
            <View style={styles.summaryInfo}>
              <Text style={styles.summaryTitle}>{visit.store_destination}</Text>
              <Text style={styles.summaryDate}>
                {format(new Date(visit.visit_date), 'MMMM dd, yyyy • h:mm a')}
              </Text>
            </View>
            <Text style={styles.summaryTotal}>₱{getTotalAmount()}</Text>
          </View>

          {visit.is_active && (
            <View style={styles.statusBadge}>
              <MaterialCommunityIcons name="clock-outline" size={14} color="#F59E0B" />
              <Text style={styles.statusBadgeText}>Active</Text>
            </View>
          )}
        </View>

        {/* Check IN/OUT Photos */}
        <View style={styles.photosSection}>
          <Text style={styles.sectionTitle}>Store Check-In / Check-Out</Text>
          <View style={styles.photosRow}>
            {visit.check_in_photo && (
              <View style={styles.photoCard}>
                <Image source={{ uri: visit.check_in_photo }} style={styles.photoImage} />
                <View style={styles.photoLabel}>
                  <MaterialCommunityIcons name="location-enter" size={16} color="#10B981" />
                  <Text style={styles.photoLabelText}>Store IN</Text>
                </View>
                {visit.check_in_time && (
                  <Text style={styles.photoTime}>
                    {format(new Date(visit.check_in_time), 'h:mm:ss a')}
                  </Text>
                )}
              </View>
            )}

            {visit.check_out_photo && (
              <View style={styles.photoCard}>
                <Image source={{ uri: visit.check_out_photo }} style={styles.photoImage} />
                <View style={styles.photoLabel}>
                  <MaterialCommunityIcons name="location-exit" size={16} color="#EF4444" />
                  <Text style={styles.photoLabelText}>Store OUT</Text>
                </View>
                {visit.check_out_time && (
                  <Text style={styles.photoTime}>
                    {format(new Date(visit.check_out_time), 'h:mm:ss a')}
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>

        {/* Expenses Section */}
        <View style={styles.expensesSection}>
          <View style={styles.expensesHeader}>
            <Text style={styles.sectionTitle}>Expenses</Text>
            <View style={styles.expensesBadge}>
              <Text style={styles.expensesBadgeText}>{visit.expenses?.length || 0} items</Text>
            </View>
          </View>

          {visit.expenses?.map((expense: any) => (
            <View key={expense.id} style={styles.expenseCard}>
              <Image source={{ uri: expense.photo_base64 }} style={styles.expenseThumbnail} />
              <View style={styles.expenseInfo}>
                <Text style={styles.expenseRoute}>
                  {expense.from_location} → {expense.to_location}
                </Text>
                <View style={styles.expenseDetails}>
                  <MaterialCommunityIcons name="car" size={12} color="#6B7280" />
                  <Text style={styles.expenseVehicle}>{expense.vehicle_type}</Text>
                </View>
                {expense.odo_pending ? (
                  <>
                    <Text style={styles.expensePending}>
                      ODO Start: {expense.odo_start} km — awaiting end
                    </Text>
                    <TouchableOpacity
                      style={styles.odoEndButton}
                      onPress={() => enterODOEnd(expense.id)}
                    >
                      <Text style={styles.odoEndButtonText}>Enter ODO End</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <Text style={styles.expenseFare}>₱{expense.fare?.toFixed(2) || '0.00'}</Text>
                )}
              </View>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteExpense(expense.id)}
              >
                <MaterialCommunityIcons name="delete-outline" size={18} color="#EF4444" />
              </TouchableOpacity>
            </View>
          ))}

          {visit.is_active && (
            <>
              <TouchableOpacity
                style={[styles.addExpenseButton, hasPendingODO && styles.buttonDisabled]}
                onPress={addExpense}
                disabled={hasPendingODO}
              >
                <MaterialCommunityIcons name="plus" size={18} color="#F59E0B" />
                <Text style={styles.addExpenseButtonText}>Add Expense Item</Text>
              </TouchableOpacity>

              {hasPendingODO && (
                <Text style={styles.warningText}>
                  Complete pending ODO End before adding new expense
                </Text>
              )}
            </>
          )}
        </View>

        {/* Meal Allowance & Parking Fee */}
        {(visit.meal_allowance || visit.parking_fee) && (
          <View style={styles.allowancesSection}>
            {visit.meal_allowance && visit.meal_allowance > 0 && (
              <View style={styles.allowanceCard}>
                <View style={styles.allowanceIcon}>
                  <MaterialCommunityIcons name="silverware-fork-knife" size={20} color="#10B981" />
                </View>
                <Text style={styles.allowanceLabel}>Meal Allowance</Text>
                <Text style={styles.allowanceAmount}>₱{visit.meal_allowance.toFixed(2)}</Text>
              </View>
            )}

            {visit.parking_fee && visit.parking_fee > 0 && (
              <View style={styles.allowanceCard}>
                <View style={[styles.allowanceIcon, { backgroundColor: '#DBEAFE' }]}>
                  <MaterialCommunityIcons name="parking" size={20} color="#3B82F6" />
                </View>
                <Text style={styles.allowanceLabel}>Parking Fee</Text>
                <Text style={styles.allowanceAmount}>₱{visit.parking_fee.toFixed(2)}</Text>
              </View>
            )}
          </View>
        )}

        {/* End Visit Button */}
        {visit.is_active && (
          <TouchableOpacity
            style={[styles.endVisitButton, hasPendingODO && styles.buttonDisabled]}
            onPress={endVisit}
            disabled={hasPendingODO}
          >
            <MaterialCommunityIcons name="check-circle" size={18} color="#FFFFFF" />
            <Text style={styles.endVisitButtonText}>End Store Visit</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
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
  deleteButton: {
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
  summaryCard: {
    backgroundColor: '#FFFFFF',
    margin: 12,
    padding: 12,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  summaryInfo: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  summaryDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  summaryTotal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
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
  photosSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 12,
    borderRadius: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 10,
  },
  photosRow: {
    flexDirection: 'row',
    gap: 10,
  },
  photoCard: {
    flex: 1,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  photoImage: {
    width: '100%',
    height: 120,
    resizeMode: 'cover',
  },
  photoLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 6,
    gap: 4,
  },
  photoLabelText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  photoTime: {
    fontSize: 10,
    color: '#6B7280',
    textAlign: 'center',
    padding: 4,
    backgroundColor: '#F9FAFB',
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
    justifyContent: 'space-between',
    marginBottom: 10,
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    gap: 10,
  },
  expenseThumbnail: {
    width: 48,
    height: 48,
    borderRadius: 6,
    backgroundColor: '#E5E7EB',
  },
  expenseInfo: {
    flex: 1,
  },
  expenseRoute: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  expenseDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  expenseVehicle: {
    fontSize: 11,
    color: '#6B7280',
  },
  expensePending: {
    fontSize: 11,
    color: '#F59E0B',
    marginBottom: 4,
    fontStyle: 'italic',
  },
  odoEndButton: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  odoEndButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  expenseFare: {
    fontSize: 13,
    fontWeight: '700',
    color: '#10B981',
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
    marginTop: 4,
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
  allowancesSection: {
    marginHorizontal: 12,
    marginBottom: 12,
    gap: 8,
  },
  allowanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  allowanceIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  allowanceLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  allowanceAmount: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#10B981',
  },
  endVisitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    marginHorizontal: 12,
    marginTop: 4,
    marginBottom: 24,
    padding: 12,
    borderRadius: 10,
    gap: 6,
  },
  endVisitButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});

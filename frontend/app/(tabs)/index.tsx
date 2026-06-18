import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { format, startOfMonth, endOfMonth } from 'date-fns';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function HomeScreen() {
  const [storeVisits, setStoreVisits] = useState([]);
  const [statistics, setStatistics] = useState({ total_expenses: 0, total_visits: 0 });
  const [refreshing, setRefreshing] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const fetchData = async () => {
    try {
      const startDate = startOfMonth(currentMonth).toISOString();
      const endDate = endOfMonth(currentMonth).toISOString();

      // Fetch store visits
      const visitsResponse = await fetch(
        `${BACKEND_URL}/api/store-visits?start_date=${startDate}&end_date=${endDate}`
      );
      const visitsData = await visitsResponse.json();
      setStoreVisits(visitsData);

      // Fetch statistics
      const statsResponse = await fetch(
        `${BACKEND_URL}/api/statistics?start_date=${startDate}&end_date=${endDate}`
      );
      const statsData = await statsResponse.json();
      setStatistics(statsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentMonth]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [currentMonth]);

  const getVisitBadges = (visit: any) => {
    const badges = [];
    if (visit.meal_allowance && visit.meal_allowance > 0) {
      badges.push('Meal');
    }
    if (visit.parking_fee && visit.parking_fee > 0) {
      badges.push('Parking');
    }
    return badges;
  };

  const getTotalForVisit = (visit: any) => {
    let total = 0;
    if (visit.meal_allowance) total += visit.meal_allowance;
    if (visit.parking_fee) total += visit.parking_fee;
    visit.expenses?.forEach((expense: any) => {
      if (expense.fare) total += expense.fare;
    });
    return total.toFixed(2);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Roving Expenses</Text>
          <Text style={styles.headerSubtitle}>Track your field expenses</Text>
          <Text style={styles.headerHint}>
            Showing only the current month. Go to Reports to view previous dates.
          </Text>
        </View>
        <View style={styles.headerIcons}>
          <TouchableOpacity onPress={() => router.push('/reports')} style={styles.iconButton}>
            <MaterialCommunityIcons name="file-document-outline" size={24} color="#9CA3AF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/settings')} style={styles.iconButton}>
            <MaterialCommunityIcons name="cog-outline" size={24} color="#9CA3AF" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Total Expenses Card */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>TOTAL EXPENSES</Text>
          <Text style={styles.totalAmount}>₱{statistics.total_expenses.toFixed(2)}</Text>
          <Text style={styles.totalSubtext}>
            {statistics.total_visits} store visit{statistics.total_visits !== 1 ? 's' : ''} ·{' '}
            {format(currentMonth, 'MMMM yyyy')}
          </Text>
        </View>

        {/* New Store Visit Button */}
        <TouchableOpacity
          style={styles.newVisitButton}
          onPress={() => router.push('/new-store-visit')}
        >
          <MaterialCommunityIcons name="plus" size={24} color="#FFFFFF" />
          <Text style={styles.newVisitButtonText}>New Store Visit</Text>
        </TouchableOpacity>

        {/* Store Visits List */}
        <View style={styles.visitsList}>
          {storeVisits.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="clipboard-text-outline" size={64} color="#D1D5DB" />
              <Text style={styles.emptyStateText}>No expenses yet</Text>
            </View>
          ) : (
            storeVisits.map((visit: any) => {
              const isEnded = !visit.is_active;
              return (
                <TouchableOpacity
                  key={visit.id}
                  style={[styles.visitCard, isEnded && styles.visitCardEnded]}
                  onPress={() => router.push(`/store-visit/${visit.id}`)}
                >
                  <View style={styles.visitHeader}>
                    <View style={styles.visitHeaderLeft}>
                      <MaterialCommunityIcons name="calendar" size={20} color={isEnded ? '#10B981' : '#6B7280'} />
                      <Text style={[styles.visitDate, isEnded && styles.visitDateEnded]}>
                        {format(new Date(visit.visit_date), 'MMMM dd, yyyy')}
                      </Text>
                      {isEnded && (
                        <View style={styles.endedBadge}>
                          <MaterialCommunityIcons name="check-circle" size={12} color="#10B981" />
                          <Text style={styles.endedBadgeText}>Ended</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.visitAmount, isEnded && styles.visitAmountEnded]}>₱{getTotalForVisit(visit)}</Text>
                  </View>

                  <View style={styles.visitBody}>
                    <MaterialCommunityIcons name="store" size={32} color={isEnded ? '#10B981' : '#F59E0B'} />
                    <View style={styles.visitInfo}>
                      <Text style={styles.visitStore}>{visit.store_destination}</Text>
                      <Text style={styles.visitTime}>
                        {format(new Date(visit.visit_date), 'h:mm a')} · {visit.expenses?.length || 0}{' '}
                        expense{visit.expenses?.length !== 1 ? 's' : ''}
                      </Text>
                      {getVisitBadges(visit).length > 0 && (
                        <View style={styles.badges}>
                          {getVisitBadges(visit).map((badge, index) => (
                            <View
                              key={index}
                              style={[
                                styles.badge,
                                badge === 'Meal' ? styles.badgeMeal : styles.badgeParking,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.badgeText,
                                  badge === 'Meal' ? styles.badgeTextMeal : styles.badgeTextParking,
                                ]}
                              >
                                {badge}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                    <MaterialCommunityIcons name="chevron-right" size={24} color={isEnded ? '#10B981' : '#D1D5DB'} />
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {storeVisits.length > 0 && (
          <View style={styles.mealAllowanceSection}>
            {storeVisits
              .filter((visit: any) => visit.meal_allowance && visit.meal_allowance > 0)
              .map((visit: any) => (
                <View key={`meal-${visit.id}`} style={styles.mealAllowanceCard}>
                  <View style={styles.mealAllowanceIcon}>
                    <MaterialCommunityIcons name="silverware-fork-knife" size={24} color="#10B981" />
                  </View>
                  <View style={styles.mealAllowanceInfo}>
                    <Text style={styles.mealAllowanceTitle}>Meal Allowance</Text>
                    <Text style={styles.mealAllowanceSubtitle}>Daily allowance</Text>
                  </View>
                  <Text style={styles.mealAllowanceAmount}>₱{visit.meal_allowance.toFixed(2)}</Text>
                </View>
              ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  headerHint: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 4,
  },
  headerIcons: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  totalCard: {
    backgroundColor: '#1F2937',
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  totalLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9CA3AF',
    letterSpacing: 0.5,
  },
  totalAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 4,
  },
  totalSubtext: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
  },
  newVisitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 12,
    borderRadius: 10,
    gap: 6,
  },
  newVisitButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  visitsList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  visitCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  visitCardEnded: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  visitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  visitHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  visitDate: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  visitDateEnded: {
    color: '#10B981',
  },
  endedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 8,
    gap: 4,
  },
  endedBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#065F46',
  },
  visitAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  visitAmountEnded: {
    color: '#10B981',
  },
  visitBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  visitInfo: {
    flex: 1,
  },
  visitStore: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  visitTime: {
    fontSize: 12,
    color: '#6B7280',
  },
  badges: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeMeal: {
    backgroundColor: '#D1FAE5',
  },
  badgeParking: {
    backgroundColor: '#DBEAFE',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  badgeTextMeal: {
    color: '#065F46',
  },
  badgeTextParking: {
    color: '#1E40AF',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyStateText: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 12,
  },
  mealAllowanceSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  mealAllowanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  mealAllowanceIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  mealAllowanceInfo: {
    flex: 1,
  },
  mealAllowanceTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  mealAllowanceSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  mealAllowanceAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10B981',
  },
});

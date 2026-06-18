import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ReportsScreen() {
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    if (!startDate || !endDate) {
      Alert.alert('Error', 'Please select both From and To dates');
      return;
    }

    if (startDate > endDate) {
      Alert.alert('Error', 'Start date must be before end date');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `${BACKEND_URL}/api/store-visits?start_date=${startDate.toISOString()}&end_date=${endDate.toISOString()}`
      );
      const visits = await response.json();

      const statsResponse = await fetch(
        `${BACKEND_URL}/api/statistics?start_date=${startDate.toISOString()}&end_date=${endDate.toISOString()}`
      );
      const stats = await statsResponse.json();

      setReportData({ visits, stats });
    } catch (error) {
      console.error('Error generating report:', error);
      Alert.alert('Error', 'Failed to generate report');
    }
    setLoading(false);
  };

  const clearFilters = () => {
    setStartDate(null);
    setEndDate(null);
    setReportData(null);
  };

  const exportToPDF = async () => {
    // TODO: Implement PDF export
    Alert.alert('Info', 'PDF export will be implemented in the next phase');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Reports</Text>
      </View>

      <ScrollView style={styles.content}>
        {/* Filter Section */}
        <View style={styles.filterSection}>
          <View style={styles.filterHeader}>
            <MaterialCommunityIcons name="filter-variant" size={24} color="#F59E0B" />
            <Text style={styles.filterTitle}>Filter by Date</Text>
          </View>

          <View style={styles.dateRow}>
            <View style={styles.dateInputContainer}>
              <Text style={styles.dateLabel}>From</Text>
              <TouchableOpacity
                style={styles.dateInput}
                onPress={() => setShowStartPicker(true)}
              >
                <Text style={styles.dateInputText}>
                  {startDate ? format(startDate, 'MM/dd/yyyy') : 'mm/dd/yyyy'}
                </Text>
                <MaterialCommunityIcons name="calendar" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.dateInputContainer}>
              <Text style={styles.dateLabel}>To</Text>
              <TouchableOpacity
                style={styles.dateInput}
                onPress={() => setShowEndPicker(true)}
              >
                <Text style={styles.dateInputText}>
                  {endDate ? format(endDate, 'MM/dd/yyyy') : 'mm/dd/yyyy'}
                </Text>
                <MaterialCommunityIcons name="calendar" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
          </View>

          {(startDate || endDate) && (
            <TouchableOpacity onPress={clearFilters}>
              <Text style={styles.clearFiltersText}>Clear filters</Text>
            </TouchableOpacity>
          )}
        </View>

        {showStartPicker && (
          <DateTimePicker
            value={startDate || new Date()}
            mode="date"
            display="default"
            onChange={(event, selectedDate) => {
              setShowStartPicker(false);
              if (selectedDate) setStartDate(selectedDate);
            }}
          />
        )}

        {showEndPicker && (
          <DateTimePicker
            value={endDate || new Date()}
            mode="date"
            display="default"
            onChange={(event, selectedDate) => {
              setShowEndPicker(false);
              if (selectedDate) setEndDate(selectedDate);
            }}
          />
        )}

        {!reportData && (
          <View style={styles.placeholderContainer}>
            <Text style={styles.placeholderText}>
              Select both From and To dates above to generate a report.
            </Text>
            <TouchableOpacity
              style={[styles.generateButton, (!startDate || !endDate) && styles.generateButtonDisabled]}
              onPress={generateReport}
              disabled={!startDate || !endDate || loading}
            >
              <Text style={styles.generateButtonText}>
                {loading ? 'Generating...' : 'Generate Report'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {reportData && (
          <View style={styles.reportContainer}>
            {/* Grand Total Card */}
            <View style={styles.grandTotalCard}>
              <Text style={styles.grandTotalLabel}>GRAND TOTAL</Text>
              <Text style={styles.grandTotalAmount}>
                ₱{reportData.stats.total_expenses.toFixed(2)}
              </Text>
              <Text style={styles.grandTotalSubtext}>
                {reportData.visits.length} store visit{reportData.visits.length !== 1 ? 's' : ''}
              </Text>
            </View>

            {/* Export Button */}
            <TouchableOpacity style={styles.exportButton} onPress={exportToPDF}>
              <MaterialCommunityIcons name="download" size={20} color="#FFFFFF" />
              <Text style={styles.exportButtonText}>Export Report</Text>
            </TouchableOpacity>

            {/* Report Preview */}
            <View style={styles.reportPreview}>
              <Text style={styles.reportPreviewTitle}>REPORT PREVIEW</Text>

              <View style={styles.reportHeader}>
                <Text style={styles.reportTitle}>Roving Expense Report</Text>
                <Text style={styles.reportSubtitle}>Prepared by: User Name</Text>
                <Text style={styles.reportDateRange}>
                  {startDate && format(startDate, 'MMMM d, yyyy')} -{' '}
                  {endDate && format(endDate, 'MMMM d, yyyy')}
                </Text>
                <Text style={styles.reportGenerated}>
                  Generated: {format(new Date(), 'MMMM d, yyyy h:mm a')}
                </Text>
              </View>

              {/* Visits grouped by date */}
              {reportData.visits.map((visit: any) => (
                <View key={visit.id} style={styles.visitSection}>
                  <Text style={styles.visitDateHeader}>
                    {format(new Date(visit.visit_date), 'MMMM dd, yyyy (EEEE)')}{' '}
                    {format(new Date(visit.visit_date), 'h:mm a')}
                  </Text>

                  <View style={styles.reportTable}>
                    <View style={styles.reportTableHeader}>
                      <Text style={[styles.reportTableHeaderText, { flex: 1 }]}>Store</Text>
                      <Text style={[styles.reportTableHeaderText, { flex: 1.5 }]}>From → To</Text>
                      <Text style={[styles.reportTableHeaderText, { flex: 1 }]}>Vehicle</Text>
                      <Text style={[styles.reportTableHeaderText, { flex: 0.8 }]}>Fare</Text>
                    </View>

                    {visit.expenses.map((expense: any) => (
                      <View key={expense.id} style={styles.reportTableRow}>
                        <Text style={[styles.reportTableCell, { flex: 1 }]}>
                          {visit.store_destination}
                        </Text>
                        <Text style={[styles.reportTableCell, { flex: 1.5 }]}>
                          {expense.from_location} → {expense.to_location}
                        </Text>
                        <Text style={[styles.reportTableCell, { flex: 1 }]}>
                          {expense.vehicle_type}
                        </Text>
                        <Text style={[styles.reportTableCell, { flex: 0.8 }]}>
                          ₱{expense.fare?.toFixed(2) || '0.00'}
                        </Text>
                      </View>
                    ))}

                    {visit.meal_allowance && visit.meal_allowance > 0 && (
                      <View style={styles.reportTableRow}>
                        <Text style={[styles.reportTableCell, { flex: 3.5 }]}>Meal Allowance</Text>
                        <Text style={[styles.reportTableCell, { flex: 0.8 }]}>
                          ₱{visit.meal_allowance.toFixed(2)}
                        </Text>
                      </View>
                    )}

                    {visit.parking_fee && visit.parking_fee > 0 && (
                      <View style={styles.reportTableRow}>
                        <Text style={[styles.reportTableCell, { flex: 3.5 }]}>Parking Fee</Text>
                        <Text style={[styles.reportTableCell, { flex: 0.8 }]}>
                          ₱{visit.parking_fee.toFixed(2)}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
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
  filterSection: {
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
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  filterTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dateInputContainer: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FFFFFF',
  },
  dateInputText: {
    fontSize: 14,
    color: '#6B7280',
  },
  clearFiltersText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F59E0B',
    marginTop: 12,
  },
  placeholderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 32,
  },
  placeholderText: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 24,
  },
  generateButton: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
  },
  generateButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  reportContainer: {
    padding: 16,
  },
  grandTotalCard: {
    backgroundColor: '#111827',
    padding: 24,
    borderRadius: 12,
    marginBottom: 16,
  },
  grandTotalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
    letterSpacing: 1,
  },
  grandTotalAmount: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 8,
  },
  grandTotalSubtext: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 8,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  exportButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  reportPreview: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
  },
  reportPreviewTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
    letterSpacing: 1,
    marginBottom: 16,
  },
  reportHeader: {
    borderBottomWidth: 2,
    borderBottomColor: '#111827',
    paddingBottom: 16,
    marginBottom: 16,
  },
  reportTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  reportSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 4,
  },
  reportDateRange: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 4,
  },
  reportGenerated: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  visitSection: {
    marginBottom: 24,
  },
  visitDateHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  reportTable: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    overflow: 'hidden',
  },
  reportTableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F59E0B',
    padding: 8,
  },
  reportTableHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  reportTableRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    padding: 8,
  },
  reportTableCell: {
    fontSize: 12,
    color: '#374151',
  },
});

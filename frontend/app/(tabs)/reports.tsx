import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { getStoreVisits, getSettings, getStatistics } from '@/src/services/database';
import Header from '@/src/components/Header';

// Burlington logo as base64 (placeholder - you can replace with actual logo)
// Clean Burlington Industries logo (no yellow artifact)
const BURLINGTON_LOGO = 'data:image/png;base64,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';';

export default function ReportsScreen() {
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const data = await getSettings();
      setSettings(data);
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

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
      // Set start date to beginning of day (00:00:00)
      const startOfDay = new Date(startDate);
      startOfDay.setHours(0, 0, 0, 0);
      
      // Set end date to end of day (23:59:59.999) to include all records on that day
      const endOfDay = new Date(endDate);
      endOfDay.setHours(23, 59, 59, 999);

      const allVisits = await getStoreVisits({
        startDate: startOfDay.toISOString(),
        endDate: endOfDay.toISOString(),
      });
      
      // Filter to only show ENDED (is_active: false) store visits
      const visits = allVisits.filter((visit: any) => visit.is_active === false);

      const statsData = await getStatistics({
        startDate: startOfDay.toISOString(),
        endDate: endOfDay.toISOString(),
      });
      
      // Recalculate stats for ended visits only
      let totalExpenses = 0;
      visits.forEach((visit: any) => {
        if (visit.meal_allowance) totalExpenses += visit.meal_allowance;
        if (visit.parking_fee) totalExpenses += visit.parking_fee;
        visit.expenses?.forEach((expense: any) => {
          if (expense.fare) totalExpenses += expense.fare;
        });
      });
      
      const stats = {
        total_expenses: totalExpenses,
        total_visits: visits.length
      };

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

  const groupVisitsByDate = (visits: any[]) => {
    const grouped: { [key: string]: any[] } = {};
    visits.forEach((visit) => {
      const dateKey = format(new Date(visit.visit_date), 'yyyy-MM-dd');
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(visit);
    });
    return grouped;
  };

  const calculateDayTotal = (visits: any[]) => {
    let total = 0;
    visits.forEach((visit) => {
      if (visit.meal_allowance) total += visit.meal_allowance;
      if (visit.parking_fee) total += visit.parking_fee;
      visit.expenses?.forEach((expense: any) => {
        if (expense.fare) total += expense.fare;
      });
    });
    return total;
  };

  const generatePDFHTML = () => {
    if (!reportData || !startDate || !endDate) return '';

    const groupedVisits = groupVisitsByDate(reportData.visits);
    const userName = settings?.full_name || 'User Name';
    const totalDays = Object.keys(groupedVisits).length;
    
    // Burlington logo base64
    const burlingtonLogo = 'data:image/png;base64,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';

    let daysHTML = '';

    Object.keys(groupedVisits)
      .sort()
      .forEach((dateKey) => {
        const visits = groupedVisits[dateKey];
        const dayTotal = calculateDayTotal(visits);
        const firstVisit = visits[0];
        const dateFormatted = format(new Date(dateKey), 'MMMM d, yyyy (EEEE)');
        const timeFormatted = format(new Date(firstVisit.visit_date), 'h:mm a');

        let rowsHTML = '';

        visits.forEach((visit: any, visitIndex: number) => {
          // Store IN/OUT cell content - photos side by side, labels below each photo
          let storeInOutCell = '-';
          if (visit.check_in_photo || visit.check_out_photo) {
            storeInOutCell = `
              <div class="store-inout-container">
                ${visit.check_in_photo ? `
                  <div class="inout-item">
                    <img src="${visit.check_in_photo}" class="cell-photo" />
                    <div class="inout-label label-in">IN</div>
                    <div class="time-label">${visit.check_in_time ? format(new Date(visit.check_in_time), 'h:mm:ss a') : ''}</div>
                  </div>
                ` : ''}
                ${visit.check_out_photo ? `
                  <div class="inout-item">
                    <img src="${visit.check_out_photo}" class="cell-photo" />
                    <div class="inout-label label-out">OUT</div>
                    <div class="time-label">${visit.check_out_time ? format(new Date(visit.check_out_time), 'h:mm:ss a') : ''}</div>
                  </div>
                ` : ''}
              </div>
            `;
          }

          // Process each expense
          if (visit.expenses && visit.expenses.length > 0) {
            visit.expenses.forEach((expense: any, expIndex: number) => {
              const vehicleDisplay = expense.vehicle_type === 'Others' && expense.vehicle_other_specify
                ? `Others: ${expense.vehicle_other_specify}`
                : expense.vehicle_type;
              
              const expenseTime = format(new Date(expense.created_at), 'MMM d, yyyy h:mm a');
              
              let photoCell = '-';
              if (expense.vehicle_type === 'Personal Vehicle') {
                const totalKm = expense.odo_end && expense.odo_start 
                  ? (expense.odo_end - expense.odo_start).toFixed(0) 
                  : '0';
                photoCell = `
                  <div class="odo-container">
                    ${expense.odo_start_photo ? `
                      <div class="odo-row">
                        <img src="${expense.odo_start_photo}" class="cell-photo" />
                        <div class="odo-info">
                          <div class="odo-label">ODO Start:</div>
                          <div class="odo-value">${expense.odo_start || '—'} km</div>
                        </div>
                      </div>
                    ` : ''}
                    ${expense.odo_end_photo ? `
                      <div class="odo-row">
                        <img src="${expense.odo_end_photo}" class="cell-photo" />
                        <div class="odo-info">
                          <div class="odo-label">ODO End:</div>
                          <div class="odo-value">${expense.odo_end || '—'} km</div>
                        </div>
                      </div>
                    ` : ''}
                    <div class="odo-total">Total: ${totalKm} km</div>
                  </div>
                `;
              } else if (expense.photo_base64) {
                photoCell = `<img src="${expense.photo_base64}" class="cell-photo" />`;
              }

              rowsHTML += `
                <tr>
                  ${expIndex === 0 ? `<td rowspan="${visit.expenses.length}" class="store-cell">${visit.store_destination}</td>` : ''}
                  ${expIndex === 0 ? `<td rowspan="${visit.expenses.length}" class="store-inout-cell">${storeInOutCell}</td>` : ''}
                  <td class="from-to-cell">
                    <div>${expense.from_location} -> ${expense.to_location}</div>
                    <div class="expense-time">${expenseTime}</div>
                  </td>
                  <td class="vehicle-cell">${vehicleDisplay}</td>
                  <td class="photo-cell">${photoCell}</td>
                  <td class="fare-cell">${expense.odo_pending ? 'TBD' : 'P' + (expense.fare?.toFixed(2) || '0.00')}</td>
                </tr>
              `;
            });
          } else {
            rowsHTML += `
              <tr>
                <td class="store-cell">${visit.store_destination}</td>
                <td class="store-inout-cell">${storeInOutCell}</td>
                <td class="from-to-cell">-</td>
                <td class="vehicle-cell">-</td>
                <td class="photo-cell">-</td>
                <td class="fare-cell">P0.00</td>
              </tr>
            `;
          }

          // Add Meal Allowance row if exists
          if (visit.meal_allowance && visit.meal_allowance > 0) {
            rowsHTML += `
              <tr class="allowance-row">
                <td class="allowance-label">Meal Allowance</td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td class="fare-cell">P${visit.meal_allowance.toFixed(2)}</td>
              </tr>
            `;
          }

          // Add Parking Fee row if exists
          if (visit.parking_fee && visit.parking_fee > 0) {
            rowsHTML += `
              <tr class="allowance-row">
                <td class="allowance-label">Parking Fee</td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td class="fare-cell">P${visit.parking_fee.toFixed(2)}</td>
              </tr>
            `;
          }
        });

        // Day Total row
        rowsHTML += `
          <tr class="day-total-row">
            <td></td>
            <td></td>
            <td></td>
            <td></td>
            <td class="day-total-label">Day Total:</td>
            <td class="day-total-value">P${dayTotal.toFixed(2)}</td>
          </tr>
        `;

        daysHTML += `
          <div class="day-section">
            <h2 class="day-header">${dateFormatted} &nbsp; ${timeFormatted}</h2>
            <table class="expense-table">
              <thead>
                <tr>
                  <th class="col-store">Store</th>
                  <th class="col-inout">Store IN / OUT</th>
                  <th class="col-fromto">From -> To</th>
                  <th class="col-vehicle">Vehicle</th>
                  <th class="col-photo">Photo(s)</th>
                  <th class="col-fare">Fare</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHTML}
              </tbody>
            </table>
          </div>
        `;
      });

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, sans-serif; padding: 30px; color: #333; font-size: 12px; }
          
          .header { margin-bottom: 25px; padding-bottom: 20px; border-bottom: 3px solid #333; position: relative; }
          .logo { max-width: 180px; height: auto; position: absolute; left: 0; top: 0; }
          .header-text { text-align: center; padding-top: 10px; }
          .report-title { font-size: 22px; font-weight: bold; color: #333; margin-bottom: 10px; }
          .report-meta { font-size: 12px; color: #666; line-height: 1.8; }
          
          .day-section { margin-bottom: 30px; }
          .day-header { font-size: 16px; font-weight: bold; color: #333; margin-bottom: 10px; }
          
          .expense-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .expense-table th { background: #F59E0B; color: white; padding: 10px 8px; text-align: left; font-size: 11px; font-weight: 600; }
          .expense-table td { padding: 10px 8px; border: 1px solid #ddd; vertical-align: top; }
          
          .col-store { width: 16%; }
          .col-inout { width: 18%; }
          .col-fromto { width: 16%; }
          .col-vehicle { width: 12%; }
          .col-photo { width: 24%; }
          .col-fare { width: 14%; text-align: right; }
          
          .store-cell { font-weight: 600; }
          .fare-cell { text-align: right; font-weight: 600; }
          
          .store-inout-container { display: flex; gap: 10px; }
          .inout-item { display: flex; flex-direction: column; align-items: center; }
          .inout-label { font-size: 11px; font-weight: bold; margin-top: 4px; }
          .label-in { color: #10B981; }
          .label-out { color: #EF4444; }
          .time-label { font-size: 9px; color: #666; text-align: center; }
          
          .cell-photo { width: 55px; height: 45px; object-fit: cover; border: 1px solid #ddd; border-radius: 4px; }
          
          .from-to-cell { }
          .expense-time { font-size: 10px; color: #666; margin-top: 3px; }
          
          .odo-container { }
          .odo-row { display: flex; align-items: flex-start; margin-bottom: 8px; gap: 8px; }
          .odo-info { display: flex; flex-direction: column; }
          .odo-label { font-size: 10px; color: #666; }
          .odo-value { font-size: 11px; font-weight: 600; }
          .odo-total { font-size: 11px; color: #10B981; font-weight: bold; margin-top: 5px; }
          
          .allowance-row td { background: #f9f9f9; }
          .allowance-label { font-weight: 600; white-space: nowrap; }
          
          .day-total-row td { border-top: 2px solid #333; }
          .day-total-label { text-align: right; font-weight: bold; }
          .day-total-value { text-align: right; font-weight: bold; font-size: 14px; }
          
          .grand-total-section { margin-top: 40px; padding-top: 20px; border-top: 3px solid #F59E0B; text-align: center; }
          .grand-total-title { font-size: 20px; font-weight: bold; margin-bottom: 5px; }
          .grand-total-amount { font-size: 28px; font-weight: bold; color: #333; }
          .grand-total-meta { font-size: 12px; color: #666; margin-top: 10px; }
          
          @media print {
            body { padding: 15px; }
            .day-section { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="${burlingtonLogo}" class="logo" alt="Burlington Logo" />
          <div class="header-text">
            <div class="report-title">Roving Expense Report</div>
            <div class="report-meta">
              <div>Prepared by: ${userName}</div>
              <div>Date Range: ${format(startDate, 'MMMM d, yyyy')} - ${format(endDate, 'MMMM d, yyyy')}</div>
              <div>Generated: ${format(new Date(), 'MMMM d, yyyy h:mm a')}</div>
            </div>
          </div>
        </div>
        
        ${daysHTML}
        
        <div class="grand-total-section">
          <div class="grand-total-title">Grand Total: P${reportData.stats.total_expenses.toFixed(2)}</div>
          <div class="grand-total-meta">
            ${reportData.visits.length} store visit(s) | ${totalDays} day(s)
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const exportToPDF = async () => {
    if (!reportData || !startDate || !endDate) return;

    setExporting(true);
    try {
      const html = generatePDFHTML();
      const userName = settings?.full_name || 'User';
      const startDateFormatted = format(startDate, 'MMM d, yyyy');
      const endDateFormatted = format(endDate, 'MMM d, yyyy');
      const fileName = `${userName} (${startDateFormatted} - ${endDateFormatted})`;
      
      const { uri } = await Print.printToFileAsync({
        html,
        base64: false,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: fileName,
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('Success', `PDF saved to: ${uri}`);
      }
    } catch (error) {
      console.error('Error exporting PDF:', error);
      Alert.alert('Error', 'Failed to export PDF');
    }
    setExporting(false);
  };

  const groupedVisits = reportData ? groupVisitsByDate(reportData.visits) : {};

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Burlington Logo Header */}
      <Header />
      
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
            <MaterialCommunityIcons name="file-document-outline" size={64} color="#D1D5DB" />
            <Text style={styles.placeholderText}>
              Select both From and To dates above to generate a report.
            </Text>
            <TouchableOpacity
              style={[styles.generateButton, (!startDate || !endDate) && styles.generateButtonDisabled]}
              onPress={generateReport}
              disabled={!startDate || !endDate || loading}
            >
              <MaterialCommunityIcons name="file-search" size={20} color="#FFFFFF" />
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
            <TouchableOpacity
              style={[styles.exportButton, exporting && styles.exportButtonDisabled]}
              onPress={exportToPDF}
              disabled={exporting}
            >
              <MaterialCommunityIcons name="file-pdf-box" size={24} color="#FFFFFF" />
              <Text style={styles.exportButtonText}>
                {exporting ? 'Exporting...' : 'Export as PDF'}
              </Text>
            </TouchableOpacity>

            {/* Report Preview */}
            <View style={styles.reportPreview}>
              <View style={styles.reportPreviewHeader}>
                <MaterialCommunityIcons name="eye" size={16} color="#9CA3AF" />
                <Text style={styles.reportPreviewTitle}>REPORT PREVIEW</Text>
              </View>

              {/* Burlington Header */}
              <View style={styles.burlingtonHeader}>
                <Text style={styles.burlingtonName}>BURLINGTON</Text>
                <Text style={styles.reportTitle}>Roving Expense Report</Text>
                <Text style={styles.reportMeta}>Prepared by: {settings?.full_name || 'User Name'}</Text>
                <Text style={styles.reportMeta}>
                  {startDate && format(startDate, 'MMM d, yyyy')} - {endDate && format(endDate, 'MMM d, yyyy')}
                </Text>
              </View>

              {/* Visits grouped by date */}
              {Object.keys(groupedVisits)
                .sort()
                .map((dateKey) => {
                  const visits = groupedVisits[dateKey];
                  const dayTotal = calculateDayTotal(visits);

                  return (
                    <View key={dateKey} style={styles.daySection}>
                      <View style={styles.dayHeader}>
                        <Text style={styles.dayDate}>
                          {format(new Date(dateKey), 'MMMM dd, yyyy (EEEE)')}
                        </Text>
                        <Text style={styles.dayTotal}>₱{dayTotal.toFixed(2)}</Text>
                      </View>

                      {visits.map((visit: any) => (
                        <View key={visit.id} style={styles.visitCard}>
                          <View style={styles.visitHeader}>
                            <Text style={styles.storeName}>{visit.store_destination}</Text>
                            <Text style={styles.visitTime}>
                              {format(new Date(visit.visit_date), 'h:mm a')}
                            </Text>
                          </View>

                          {/* Store IN/OUT Photos */}
                          {(visit.check_in_photo || visit.check_out_photo) && (
                            <View style={styles.storePhotos}>
                              {visit.check_in_photo && (
                                <View style={styles.photoItem}>
                                  <Image source={{ uri: visit.check_in_photo }} style={styles.storePhoto} />
                                  <Text style={styles.photoLabel}>Store IN</Text>
                                </View>
                              )}
                              {visit.check_out_photo && (
                                <View style={styles.photoItem}>
                                  <Image source={{ uri: visit.check_out_photo }} style={styles.storePhoto} />
                                  <Text style={styles.photoLabel}>Store OUT</Text>
                                </View>
                              )}
                            </View>
                          )}

                          {/* Expenses */}
                          {visit.expenses?.map((expense: any) => (
                            <View key={expense.id} style={styles.expenseRow}>
                              <View style={styles.expensePhotos}>
                                {expense.vehicle_type === 'Personal Vehicle' ? (
                                  <>
                                    {expense.odo_start_photo && (
                                      <Image source={{ uri: expense.odo_start_photo }} style={styles.expensePhoto} />
                                    )}
                                    {expense.odo_end_photo && (
                                      <Image source={{ uri: expense.odo_end_photo }} style={styles.expensePhoto} />
                                    )}
                                  </>
                                ) : (
                                  expense.photo_base64 && (
                                    <Image source={{ uri: expense.photo_base64 }} style={styles.expensePhoto} />
                                  )
                                )}
                              </View>
                              <View style={styles.expenseDetails}>
                                <Text style={styles.expenseRoute}>
                                  {expense.from_location} → {expense.to_location}
                                </Text>
                                <Text style={styles.expenseVehicle}>
                                  {expense.vehicle_type}
                                  {expense.vehicle_type === 'Others' && expense.vehicle_other_specify && (
                                    `: ${expense.vehicle_other_specify}`
                                  )}
                                </Text>
                                {expense.vehicle_type === 'Personal Vehicle' && (
                                  <Text style={styles.expenseOdo}>
                                    ODO: {expense.odo_start || '—'} → {expense.odo_end || '—'}
                                  </Text>
                                )}
                              </View>
                              <Text style={styles.expenseFare}>
                                {expense.odo_pending ? 'TBD' : `₱${expense.fare?.toFixed(2) || '0.00'}`}
                              </Text>
                            </View>
                          ))}

                          {/* Meal & Parking */}
                          {visit.meal_allowance > 0 && (
                            <View style={styles.allowanceRow}>
                              <Text style={styles.allowanceLabel}>Meal Allowance</Text>
                              <Text style={styles.allowanceAmount}>₱{visit.meal_allowance.toFixed(2)}</Text>
                            </View>
                          )}
                          {visit.parking_fee > 0 && (
                            <View style={styles.allowanceRow}>
                              <Text style={styles.allowanceLabel}>Parking Fee</Text>
                              <Text style={styles.allowanceAmount}>₱{visit.parking_fee.toFixed(2)}</Text>
                            </View>
                          )}
                        </View>
                      ))}
                    </View>
                  );
                })}
            </View>

            {/* New Report Button */}
            <TouchableOpacity style={styles.newReportButton} onPress={clearFilters}>
              <MaterialCommunityIcons name="refresh" size={20} color="#F59E0B" />
              <Text style={styles.newReportButtonText}>Generate New Report</Text>
            </TouchableOpacity>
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
    marginVertical: 16,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F59E0B',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 10,
    gap: 8,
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
    backgroundColor: '#EF4444',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  exportButtonDisabled: {
    backgroundColor: '#F87171',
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
    marginBottom: 16,
  },
  reportPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  reportPreviewTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
    letterSpacing: 1,
  },
  burlingtonHeader: {
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#F59E0B',
    paddingBottom: 16,
    marginBottom: 16,
  },
  burlingtonName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#F59E0B',
    marginBottom: 4,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  reportMeta: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  daySection: {
    marginBottom: 20,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F59E0B',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  dayDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  dayTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  visitCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  visitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  storeName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  visitTime: {
    fontSize: 12,
    color: '#6B7280',
  },
  storePhotos: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  photoItem: {
    alignItems: 'center',
  },
  storePhoto: {
    width: 80,
    height: 60,
    borderRadius: 6,
    backgroundColor: '#E5E7EB',
  },
  photoLabel: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 4,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 6,
    marginBottom: 6,
    gap: 8,
  },
  expensePhotos: {
    flexDirection: 'row',
    gap: 4,
  },
  expensePhoto: {
    width: 40,
    height: 40,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
  },
  expenseDetails: {
    flex: 1,
  },
  expenseRoute: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
  },
  expenseVehicle: {
    fontSize: 10,
    color: '#6B7280',
  },
  expenseOdo: {
    fontSize: 10,
    color: '#374151',
  },
  expenseFare: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10B981',
  },
  allowanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: '#ECFDF5',
    borderRadius: 6,
    marginTop: 4,
  },
  allowanceLabel: {
    fontSize: 12,
    color: '#065F46',
  },
  allowanceAmount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },
  newReportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#F59E0B',
    borderStyle: 'dashed',
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  newReportButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F59E0B',
  },
});

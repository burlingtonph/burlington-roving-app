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

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

// Burlington logo as base64 (placeholder - you can replace with actual logo)
const BURLINGTON_LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAABkCAYAAADDhn8LAAAACXBIWXMAAAsTAAALEwEAmpwYAAAF0WlUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgNS42LWMxNDUgNzkuMTYzNDk5LCAyMDE4LzA4LzEzLTE2OjQwOjIyICAgICAgICAiPiA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPiA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIiB4bWxuczp4bXA9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8iIHhtbG5zOmRjPSJodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLyIgeG1sbnM6cGhvdG9zaG9wPSJodHRwOi8vbnMuYWRvYmUuY29tL3Bob3Rvc2hvcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyIgeG1sbnM6c3RFdnQ9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9zVHlwZS9SZXNvdXJjZUV2ZW50IyIgeG1wOkNyZWF0b3JUb29sPSJBZG9iZSBQaG90b3Nob3AgQ0MgMjAxOSAoV2luZG93cykiIHhtcDpDcmVhdGVEYXRlPSIyMDIzLTAxLTAxVDEyOjAwOjAwKzA4OjAwIiB4bXA6TW9kaWZ5RGF0ZT0iMjAyMy0wMS0wMVQxMjowMDowMCswODowMCIgeG1wOk1ldGFkYXRhRGF0ZT0iMjAyMy0wMS0wMVQxMjowMDowMCswODowMCIgZGM6Zm9ybWF0PSJpbWFnZS9wbmciIHBob3Rvc2hvcDpDb2xvck1vZGU9IjMiIHBob3Rvc2hvcDpJQ0NQcm9maWxlPSJzUkdCIElFQzYxOTY2LTIuMSIgeG1wTU06SW5zdGFuY2VJRD0ieG1wLmlpZDo4YjM5ZjM5YS0wMDAwLTAwMDAtMDAwMC0wMDAwMDAwMDAwMDAiIHhtcE1NOkRvY3VtZW50SUQ9InhtcC5kaWQ6OGIzOWYzOWEtMDAwMC0wMDAwLTAwMDAtMDAwMDAwMDAwMDAwIiB4bXBNTTpPcmlnaW5hbERvY3VtZW50SUQ9InhtcC5kaWQ6OGIzOWYzOWEtMDAwMC0wMDAwLTAwMDAtMDAwMDAwMDAwMDAwIj4gPHhtcE1NOkhpc3Rvcnk+IDxyZGY6U2VxPiA8cmRmOmxpIHN0RXZ0OmFjdGlvbj0iY3JlYXRlZCIgc3RFdnQ6aW5zdGFuY2VJRD0ieG1wLmlpZDo4YjM5ZjM5YS0wMDAwLTAwMDAtMDAwMC0wMDAwMDAwMDAwMDAiIHN0RXZ0OndoZW49IjIwMjMtMDEtMDFUMTI6MDA6MDArMDg6MDAiIHN0RXZ0OnNvZnR3YXJlQWdlbnQ9IkFkb2JlIFBob3Rvc2hvcCBDQyAyMDE5IChXaW5kb3dzKSIvPiA8L3JkZjpTZXE+IDwveG1wTU06SGlzdG9yeT4gPC9yZGY6RGVzY3JpcHRpb24+IDwvcmRmOlJERj4gPC94OnhtcG1ldGE+IDw/eHBhY2tldCBlbmQ9InIiPz4B//79/Pv6+fj39vX08/Lx8O/u7ezr6uno5+bl5OPi4eDf3t3c29rZ2NfW1dTT0tHQz87NzMvKycjHxsXEw8LBwL++vby7urm4t7a1tLOysbCvrq2sq6qpqKempaSjoqGgn56dnJuamZiXlpWUk5KRkI+OjYyLiomIh4aFhIOCgYB/fn18e3p5eHd2dXRzcnFwb25tbGtqaWhnZmVkY2JhYF9eXVxbWllYV1ZVVFNSUVBPTk1MS0pJSEdGRURDQkFAPz49PDs6OTg3NjU0MzIxMC8uLSwrKikoJyYlJCMiISAfHh0cGxoZGBcWFRQTEhEQDw4NDAsKCQgHBgUEAwIBAAAh+QQAAAAAACwAAAAAyABkAAAC/4SPqcvtD6OctNqLs968+w+G4kiW5omm6sq27gvH8kzX9o3n+s73/g8MCofEovGITCqXzKbzCY1Kp9Sq9YrNarfcrvcLDovH5LL5jE6r1+y2+w2Py+f0uv2Oz+v3/L7/DxgoOEhYaHiImKi4yNjo+AgZKTlJWWl5iZmpucnZ6fkJGio6SlsKOoqZqrrK2ur6ChsrO0tba3uLm6u7y9vr+wscLDxMXGx8jJysvMzc7PwMHS09TV1tfY2drb3N3e39DR4uPk5ebn6Onq6+zt7u/g4fLz9PX29/j5+vv8/f7/8PMKDAgQQLGjyIMKHChQwbOnwIMaLEiRQrWryIMaPG/o0cO3r8CDKkyJEkS5o8iTKlypUsW7p8CTOmzJk0a9q8iTOnzp08e/r8CTSo0KFEixo9ijSp0qVMmzp9CjWq1KlUq1q9ijWr1q1cu3r9Cjas2LFky5o9izat2rVs27p9Czeu3Ll069q9izev3r18+/r9Cziw4MGECxs+jDix4sWMGzt+DDmy5MmUK1u+jDmz5s2cO3v+DDq06NGkS5s+jTq16tWsW7t+DTu27Nm0a9u+jTu37t28e/v+DTy48OHEixs/jjy58uXMmzt/Dj269OnUq1u/jj279u3cu3v/Dj68+PHky5s/jz69+vXs27t/Dz++/Pn069u/jz+//v38+/v/DyA=';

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
      const response = await fetch(`${BACKEND_URL}/api/settings`);
      const data = await response.json();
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

    let visitsHTML = '';

    Object.keys(groupedVisits)
      .sort()
      .forEach((dateKey) => {
        const visits = groupedVisits[dateKey];
        const dayTotal = calculateDayTotal(visits);
        const dateFormatted = format(new Date(dateKey), 'MMMM dd, yyyy (EEEE)');

        visitsHTML += `
          <div class="day-section">
            <div class="day-header">
              <span class="day-date">${dateFormatted}</span>
              <span class="day-total">Day Total: ₱${dayTotal.toFixed(2)}</span>
            </div>
        `;

        visits.forEach((visit: any) => {
          const visitTime = format(new Date(visit.visit_date), 'h:mm a');

          visitsHTML += `
            <div class="visit-card">
              <div class="visit-header">
                <span class="store-name">${visit.store_destination}</span>
                <span class="visit-time">${visitTime}</span>
              </div>
          `;

          // Store IN/OUT photos
          if (visit.check_in_photo || visit.check_out_photo) {
            visitsHTML += `<div class="store-photos">`;
            if (visit.check_in_photo) {
              visitsHTML += `
                <div class="photo-item">
                  <img src="${visit.check_in_photo}" class="store-photo" />
                  <span class="photo-label">Store IN${visit.check_in_time ? ' - ' + format(new Date(visit.check_in_time), 'h:mm:ss a') : ''}</span>
                </div>
              `;
            }
            if (visit.check_out_photo) {
              visitsHTML += `
                <div class="photo-item">
                  <img src="${visit.check_out_photo}" class="store-photo" />
                  <span class="photo-label">Store OUT${visit.check_out_time ? ' - ' + format(new Date(visit.check_out_time), 'h:mm:ss a') : ''}</span>
                </div>
              `;
            }
            visitsHTML += `</div>`;
          }

          // Expenses
          if (visit.expenses && visit.expenses.length > 0) {
            visitsHTML += `<div class="expenses-section"><h4>Expenses</h4>`;
            visit.expenses.forEach((expense: any) => {
              const vehicleDisplay = expense.vehicle_type === 'Others' && expense.vehicle_other_specify
                ? `Others: ${expense.vehicle_other_specify}`
                : expense.vehicle_type;

              visitsHTML += `
                <div class="expense-item">
                  <div class="expense-photos">
              `;

              if (expense.vehicle_type === 'Personal Vehicle') {
                if (expense.odo_start_photo) {
                  visitsHTML += `<img src="${expense.odo_start_photo}" class="expense-photo" />`;
                }
                if (expense.odo_end_photo) {
                  visitsHTML += `<img src="${expense.odo_end_photo}" class="expense-photo" />`;
                }
              } else if (expense.photo_base64) {
                visitsHTML += `<img src="${expense.photo_base64}" class="expense-photo" />`;
              }

              visitsHTML += `
                  </div>
                  <div class="expense-details">
                    <div class="expense-route">${expense.from_location} → ${expense.to_location}</div>
                    <div class="expense-vehicle">${vehicleDisplay}</div>
              `;

              if (expense.vehicle_type === 'Personal Vehicle') {
                visitsHTML += `<div class="expense-odo">ODO: ${expense.odo_start || '—'} → ${expense.odo_end || '—'}</div>`;
              }

              visitsHTML += `
                    <div class="expense-fare">${expense.odo_pending ? 'Fare TBD' : '₱' + (expense.fare?.toFixed(2) || '0.00')}</div>
                  </div>
                </div>
              `;
            });
            visitsHTML += `</div>`;
          }

          // Meal Allowance & Parking Fee
          if ((visit.meal_allowance && visit.meal_allowance > 0) || (visit.parking_fee && visit.parking_fee > 0)) {
            visitsHTML += `<div class="allowances">`;
            if (visit.meal_allowance && visit.meal_allowance > 0) {
              visitsHTML += `<div class="allowance-item"><span>Meal Allowance</span><span>₱${visit.meal_allowance.toFixed(2)}</span></div>`;
            }
            if (visit.parking_fee && visit.parking_fee > 0) {
              visitsHTML += `<div class="allowance-item"><span>Parking Fee</span><span>₱${visit.parking_fee.toFixed(2)}</span></div>`;
            }
            visitsHTML += `</div>`;
          }

          visitsHTML += `</div>`;
        });

        visitsHTML += `</div>`;
      });

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; color: #111827; }
          
          .header { text-align: center; margin-bottom: 30px; border-bottom: 3px solid #F59E0B; padding-bottom: 20px; }
          .logo { width: 120px; height: auto; margin-bottom: 10px; }
          .company-name { font-size: 28px; font-weight: bold; color: #F59E0B; margin-bottom: 5px; }
          .report-title { font-size: 20px; font-weight: 600; color: #374151; margin-bottom: 10px; }
          .report-meta { font-size: 14px; color: #6B7280; }
          .report-meta div { margin: 3px 0; }
          
          .grand-total { background: #111827; color: white; padding: 20px; border-radius: 12px; margin-bottom: 30px; text-align: center; }
          .grand-total-label { font-size: 14px; color: #9CA3AF; letter-spacing: 1px; }
          .grand-total-amount { font-size: 36px; font-weight: bold; margin: 10px 0; }
          .grand-total-subtext { font-size: 14px; color: #9CA3AF; }
          
          .day-section { margin-bottom: 30px; page-break-inside: avoid; }
          .day-header { display: flex; justify-content: space-between; align-items: center; background: #F59E0B; color: white; padding: 12px 16px; border-radius: 8px 8px 0 0; }
          .day-date { font-weight: 600; font-size: 16px; }
          .day-total { font-weight: 700; font-size: 18px; }
          
          .visit-card { background: #F9FAFB; border: 1px solid #E5E7EB; border-top: none; padding: 16px; margin-bottom: 2px; }
          .visit-card:last-child { border-radius: 0 0 8px 8px; }
          .visit-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid #E5E7EB; padding-bottom: 8px; }
          .store-name { font-size: 18px; font-weight: 700; color: #111827; }
          .visit-time { font-size: 14px; color: #6B7280; }
          
          .store-photos { display: flex; gap: 12px; margin-bottom: 16px; }
          .photo-item { text-align: center; }
          .store-photo { width: 120px; height: 90px; object-fit: cover; border-radius: 8px; border: 2px solid #E5E7EB; }
          .photo-label { display: block; font-size: 11px; color: #6B7280; margin-top: 4px; }
          
          .expenses-section h4 { font-size: 14px; color: #374151; margin-bottom: 10px; border-bottom: 1px dashed #D1D5DB; padding-bottom: 5px; }
          .expense-item { display: flex; gap: 12px; padding: 10px; background: white; border-radius: 8px; margin-bottom: 8px; border: 1px solid #E5E7EB; }
          .expense-photos { display: flex; gap: 4px; }
          .expense-photo { width: 60px; height: 60px; object-fit: cover; border-radius: 6px; }
          .expense-details { flex: 1; }
          .expense-route { font-weight: 600; font-size: 14px; color: #111827; margin-bottom: 4px; }
          .expense-vehicle { font-size: 12px; color: #6B7280; margin-bottom: 2px; }
          .expense-odo { font-size: 12px; color: #374151; margin-bottom: 2px; }
          .expense-fare { font-size: 14px; font-weight: 700; color: #10B981; }
          
          .allowances { background: #ECFDF5; padding: 10px; border-radius: 8px; margin-top: 10px; }
          .allowance-item { display: flex; justify-content: space-between; padding: 4px 0; font-size: 14px; }
          .allowance-item span:last-child { font-weight: 600; color: #10B981; }
          
          .footer { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 2px solid #E5E7EB; font-size: 12px; color: #9CA3AF; }
          
          @media print {
            body { padding: 10px; }
            .day-section { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="company-name">BURLINGTON</div>
          <div class="report-title">Roving Expense Report</div>
          <div class="report-meta">
            <div><strong>Prepared by:</strong> ${userName}</div>
            <div><strong>Period:</strong> ${format(startDate, 'MMMM d, yyyy')} - ${format(endDate, 'MMMM d, yyyy')}</div>
            <div><strong>Generated:</strong> ${format(new Date(), 'MMMM d, yyyy h:mm a')}</div>
          </div>
        </div>
        
        <div class="grand-total">
          <div class="grand-total-label">GRAND TOTAL</div>
          <div class="grand-total-amount">₱${reportData.stats.total_expenses.toFixed(2)}</div>
          <div class="grand-total-subtext">${reportData.visits.length} store visit${reportData.visits.length !== 1 ? 's' : ''}</div>
        </div>
        
        ${visitsHTML}
        
        <div class="footer">
          <p>This report was generated by Roving Expenses App</p>
          <p>© ${new Date().getFullYear()} Burlington</p>
        </div>
      </body>
      </html>
    `;
  };

  const exportToPDF = async () => {
    if (!reportData) return;

    setExporting(true);
    try {
      const html = generatePDFHTML();
      const { uri } = await Print.printToFileAsync({
        html,
        base64: false,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Share Expense Report',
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

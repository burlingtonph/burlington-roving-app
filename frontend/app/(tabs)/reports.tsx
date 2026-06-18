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
      // Set start date to beginning of day (00:00:00)
      const startOfDay = new Date(startDate);
      startOfDay.setHours(0, 0, 0, 0);
      
      // Set end date to end of day (23:59:59.999) to include all records on that day
      const endOfDay = new Date(endDate);
      endOfDay.setHours(23, 59, 59, 999);

      const response = await fetch(
        `${BACKEND_URL}/api/store-visits?start_date=${startOfDay.toISOString()}&end_date=${endOfDay.toISOString()}`
      );
      const allVisits = await response.json();
      
      // Filter to only show ENDED (is_active: false) store visits
      const visits = allVisits.filter((visit: any) => visit.is_active === false);

      const statsResponse = await fetch(
        `${BACKEND_URL}/api/statistics?start_date=${startOfDay.toISOString()}&end_date=${endOfDay.toISOString()}`
      );
      const statsData = await statsResponse.json();
      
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
                photoCell = `<img src="${expense.photo_base64}" class="cell-photo single" />`;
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
          
          .header { margin-bottom: 25px; padding-bottom: 20px; border-bottom: 3px solid #333; }
          .header-content { display: flex; align-items: flex-start; gap: 20px; }
          .logo { max-width: 180px; height: auto; }
          .header-text { text-align: center; flex: 1; }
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
          .cell-photo.single { width: 65px; height: 50px; }
          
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
          <div class="header-content">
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

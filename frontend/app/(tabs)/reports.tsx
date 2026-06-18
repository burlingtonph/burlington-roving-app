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
    const totalDays = Object.keys(groupedVisits).length;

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
          // Store IN/OUT cell content
          let storeInOutCell = '-';
          if (visit.check_in_photo || visit.check_out_photo) {
            storeInOutCell = `
              <div class="store-photos-cell">
                ${visit.check_in_photo ? `
                  <div class="photo-with-label">
                    <img src="${visit.check_in_photo}" class="cell-photo" />
                    <span class="label-in">IN</span>
                  </div>
                ` : ''}
                ${visit.check_out_photo ? `
                  <div class="photo-with-label">
                    <img src="${visit.check_out_photo}" class="cell-photo" />
                    <span class="label-out">OUT</span>
                  </div>
                ` : ''}
              </div>
              <div class="photo-times">
                ${visit.check_in_time ? format(new Date(visit.check_in_time), 'h:mm:ss a') : ''} 
                ${visit.check_out_time ? format(new Date(visit.check_out_time), 'h:mm:ss a') : ''}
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
              
              let photoCell = '';
              if (expense.vehicle_type === 'Personal Vehicle') {
                const totalKm = expense.odo_end && expense.odo_start 
                  ? (expense.odo_end - expense.odo_start).toFixed(0) 
                  : '0';
                photoCell = `
                  <div class="odo-photos">
                    ${expense.odo_start_photo ? `
                      <div class="odo-item">
                        <img src="${expense.odo_start_photo}" class="cell-photo" />
                        <div class="odo-label">ODO Start:</div>
                        <div class="odo-value">${expense.odo_start || '—'} km</div>
                      </div>
                    ` : ''}
                    ${expense.odo_end_photo ? `
                      <div class="odo-item">
                        <img src="${expense.odo_end_photo}" class="cell-photo" />
                        <div class="odo-label">ODO End:</div>
                        <div class="odo-value">${expense.odo_end || '—'} km</div>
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
          
          .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 3px solid #333; }
          .logo-section { display: flex; align-items: center; gap: 10px; }
          .logo-icon { width: 50px; height: 50px; }
          .company-name { font-size: 28px; font-weight: bold; color: #1E90FF; }
          .company-subtitle { font-size: 12px; color: #666; }
          
          .report-info { text-align: right; }
          .report-title { font-size: 24px; font-weight: bold; color: #333; margin-bottom: 10px; }
          .report-meta { font-size: 12px; color: #666; line-height: 1.6; }
          
          .day-section { margin-bottom: 30px; }
          .day-header { font-size: 16px; font-weight: bold; color: #333; margin-bottom: 10px; }
          
          .expense-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .expense-table th { background: #F59E0B; color: white; padding: 10px 8px; text-align: left; font-size: 12px; font-weight: 600; }
          .expense-table td { padding: 10px 8px; border: 1px solid #ddd; vertical-align: top; }
          
          .col-store { width: 12%; }
          .col-inout { width: 18%; }
          .col-fromto { width: 20%; }
          .col-vehicle { width: 14%; }
          .col-photo { width: 22%; }
          .col-fare { width: 14%; text-align: right; }
          
          .store-cell { font-weight: 600; }
          .fare-cell { text-align: right; font-weight: 600; }
          
          .store-photos-cell { display: flex; gap: 5px; }
          .photo-with-label { text-align: center; }
          .cell-photo { width: 60px; height: 45px; object-fit: cover; border: 1px solid #ddd; }
          .cell-photo.single { width: 70px; height: 55px; }
          .label-in { display: block; font-size: 10px; color: #10B981; font-weight: bold; }
          .label-out { display: block; font-size: 10px; color: #EF4444; font-weight: bold; }
          .photo-times { font-size: 9px; color: #666; margin-top: 3px; }
          
          .from-to-cell { }
          .expense-time { font-size: 10px; color: #666; margin-top: 3px; }
          
          .odo-photos { }
          .odo-item { margin-bottom: 8px; }
          .odo-label { font-size: 10px; color: #666; }
          .odo-value { font-size: 11px; font-weight: 600; }
          .odo-total { font-size: 11px; color: #10B981; font-weight: bold; margin-top: 5px; }
          
          .allowance-row td { background: #f9f9f9; }
          .allowance-label { font-weight: 600; }
          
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
          <div class="logo-section">
            <svg class="logo-icon" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="50" height="50" fill="#1E90FF"/>
              <rect x="5" y="10" width="8" height="30" fill="white"/>
              <rect x="18" y="10" width="8" height="30" fill="white"/>
              <rect x="31" y="10" width="8" height="30" fill="white"/>
              <rect x="5" y="22" width="34" height="6" fill="white"/>
            </svg>
            <div>
              <div class="company-name">Burlington</div>
              <div class="company-subtitle">Industries Philippines, Inc.</div>
            </div>
          </div>
          <div class="report-info">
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

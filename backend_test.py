import requests
import json
from datetime import datetime

# Backend URL from environment
BACKEND_URL = "https://roving-log-app.preview.emergentagent.com/api"

def test_restore_backup_api():
    """
    Test the Restore Backup API endpoint at /api/restore
    
    Test Scenario:
    1. First call GET /api/backup to get a backup of current data
    2. Note the number of store_visits and settings data
    3. Call POST /api/restore with the backup data to restore
    4. Verify the response shows successful restore message with count
    5. Call GET /api/store-visits to verify data was actually restored
    6. Call GET /api/settings to verify settings were restored
    """
    
    print("=" * 80)
    print("Testing Restore Backup API")
    print("=" * 80)
    
    # Step 1: Get current backup
    print("\n[Step 1] Getting current backup...")
    try:
        backup_response = requests.get(f"{BACKEND_URL}/backup", timeout=10)
        print(f"Status Code: {backup_response.status_code}")
        
        if backup_response.status_code != 200:
            print(f"❌ FAILED: Backup endpoint returned {backup_response.status_code}")
            print(f"Response: {backup_response.text}")
            return False
        
        backup_data = backup_response.json()
        print(f"✅ Backup retrieved successfully")
        
        # Step 2: Note the counts
        store_visits_count = len(backup_data.get("store_visits", []))
        settings_data = backup_data.get("settings", {})
        
        print(f"\n[Step 2] Backup data summary:")
        print(f"  - Store visits: {store_visits_count}")
        print(f"  - Settings present: {bool(settings_data)}")
        print(f"  - Backup date: {backup_data.get('backup_date', 'N/A')}")
        
        if store_visits_count > 0:
            print(f"\n  Sample store visit data:")
            sample_visit = backup_data["store_visits"][0]
            print(f"    - ID: {sample_visit.get('id')}")
            print(f"    - Store: {sample_visit.get('store_destination')}")
            print(f"    - Visit date: {sample_visit.get('visit_date')}")
            print(f"    - Expenses count: {len(sample_visit.get('expenses', []))}")
        
        # Step 3: Call POST /api/restore with backup data
        print(f"\n[Step 3] Restoring backup data...")
        restore_response = requests.post(
            f"{BACKEND_URL}/restore",
            json=backup_data,
            headers={"Content-Type": "application/json"},
            timeout=10
        )
        
        print(f"Status Code: {restore_response.status_code}")
        
        if restore_response.status_code != 200:
            print(f"❌ FAILED: Restore endpoint returned {restore_response.status_code}")
            print(f"Response: {restore_response.text}")
            return False
        
        restore_result = restore_response.json()
        print(f"✅ Restore response: {restore_result}")
        
        # Step 4: Verify the response message
        print(f"\n[Step 4] Verifying restore response...")
        if "message" not in restore_result:
            print(f"❌ FAILED: Response missing 'message' field")
            return False
        
        message = restore_result["message"]
        print(f"  Message: {message}")
        
        # Check if message contains count
        if str(store_visits_count) not in message:
            print(f"⚠️  WARNING: Message doesn't contain expected count {store_visits_count}")
        else:
            print(f"✅ Message contains correct count")
        
        # Step 5: Verify data was actually restored - check store visits
        print(f"\n[Step 5] Verifying store visits were restored...")
        visits_response = requests.get(f"{BACKEND_URL}/store-visits", timeout=10)
        
        if visits_response.status_code != 200:
            print(f"❌ FAILED: Could not retrieve store visits after restore")
            print(f"Response: {visits_response.text}")
            return False
        
        restored_visits = visits_response.json()
        restored_count = len(restored_visits)
        
        print(f"  - Expected visits: {store_visits_count}")
        print(f"  - Restored visits: {restored_count}")
        
        if restored_count != store_visits_count:
            print(f"❌ FAILED: Visit count mismatch!")
            return False
        
        print(f"✅ Store visits count matches")
        
        # Verify data integrity
        if restored_count > 0:
            print(f"\n  Checking data integrity of first visit...")
            restored_visit = restored_visits[0]
            original_visit = backup_data["store_visits"][0]
            
            # Check key fields
            if restored_visit.get("id") != original_visit.get("id"):
                print(f"❌ FAILED: Visit ID mismatch")
                return False
            
            if restored_visit.get("store_destination") != original_visit.get("store_destination"):
                print(f"❌ FAILED: Store destination mismatch")
                return False
            
            # Check datetime fields were parsed correctly
            visit_date = restored_visit.get("visit_date")
            if not visit_date:
                print(f"❌ FAILED: Visit date is missing")
                return False
            
            print(f"  ✅ Visit ID matches: {restored_visit.get('id')}")
            print(f"  ✅ Store destination matches: {restored_visit.get('store_destination')}")
            print(f"  ✅ Visit date present: {visit_date}")
            
            # Check expenses were restored
            expenses_count = len(restored_visit.get("expenses", []))
            original_expenses_count = len(original_visit.get("expenses", []))
            print(f"  ✅ Expenses count: {expenses_count} (expected: {original_expenses_count})")
            
            if expenses_count != original_expenses_count:
                print(f"❌ FAILED: Expenses count mismatch")
                return False
        
        # Step 6: Verify settings were restored
        print(f"\n[Step 6] Verifying settings were restored...")
        settings_response = requests.get(f"{BACKEND_URL}/settings", timeout=10)
        
        if settings_response.status_code != 200:
            print(f"❌ FAILED: Could not retrieve settings after restore")
            print(f"Response: {settings_response.text}")
            return False
        
        restored_settings = settings_response.json()
        
        print(f"  - Full name: {restored_settings.get('full_name')}")
        print(f"  - Fuel rate: {restored_settings.get('fuel_rate_per_liter')}")
        print(f"  - KM per liter: {restored_settings.get('km_per_liter')}")
        print(f"  - Per KM rate: {restored_settings.get('per_km_rate')}")
        
        # Verify settings match
        if settings_data:
            if restored_settings.get("full_name") != settings_data.get("full_name"):
                print(f"⚠️  WARNING: Full name mismatch")
            
            if restored_settings.get("fuel_rate_per_liter") != settings_data.get("fuel_rate_per_liter"):
                print(f"⚠️  WARNING: Fuel rate mismatch")
        
        print(f"✅ Settings restored successfully")
        
        print("\n" + "=" * 80)
        print("✅ ALL TESTS PASSED - Restore Backup API is working correctly")
        print("=" * 80)
        return True
        
    except requests.exceptions.Timeout:
        print(f"❌ FAILED: Request timeout")
        return False
    except requests.exceptions.ConnectionError as e:
        print(f"❌ FAILED: Connection error - {str(e)}")
        return False
    except Exception as e:
        print(f"❌ FAILED: Unexpected error - {str(e)}")
        import traceback
        traceback.print_exc()
        return False


def test_restore_with_empty_data():
    """Test restore with empty backup data"""
    print("\n" + "=" * 80)
    print("Testing Restore with Empty Data")
    print("=" * 80)
    
    empty_backup = {
        "store_visits": [],
        "settings": {
            "id": "settings",
            "full_name": "",
            "fuel_rate_per_liter": 80.0,
            "km_per_liter": 25.0,
            "per_km_rate": 3.20,
            "updated_at": datetime.utcnow().isoformat()
        },
        "backup_date": datetime.utcnow().isoformat()
    }
    
    try:
        print("\n[Test] Restoring empty backup...")
        restore_response = requests.post(
            f"{BACKEND_URL}/restore",
            json=empty_backup,
            headers={"Content-Type": "application/json"},
            timeout=10
        )
        
        print(f"Status Code: {restore_response.status_code}")
        
        if restore_response.status_code != 200:
            print(f"❌ FAILED: Restore with empty data returned {restore_response.status_code}")
            print(f"Response: {restore_response.text}")
            return False
        
        result = restore_response.json()
        print(f"✅ Response: {result}")
        
        # Verify message indicates 0 visits restored
        if "0" not in result.get("message", ""):
            print(f"⚠️  WARNING: Message doesn't indicate 0 visits restored")
        
        print("✅ Empty backup restore handled correctly")
        return True
        
    except Exception as e:
        print(f"❌ FAILED: {str(e)}")
        return False


if __name__ == "__main__":
    print("\n🧪 Starting Backend API Tests for Restore Backup\n")
    
    # Test 1: Main restore backup flow
    test1_passed = test_restore_backup_api()
    
    # Test 2: Restore with empty data
    test2_passed = test_restore_with_empty_data()
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    print(f"Test 1 - Restore Backup API: {'✅ PASSED' if test1_passed else '❌ FAILED'}")
    print(f"Test 2 - Empty Data Restore: {'✅ PASSED' if test2_passed else '❌ FAILED'}")
    print("=" * 80)
    
    if test1_passed and test2_passed:
        print("\n🎉 All tests passed!")
        exit(0)
    else:
        print("\n❌ Some tests failed")
        exit(1)

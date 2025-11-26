import requests
import json

def check_parent_api_routes():
    """Check if parent API routes are working"""
    
    base_url = "http://localhost:8000"
    
    # Test login first
    login_data = {
        "username": "parent001",
        "password": "password123"
    }
    
    try:
        print("🔐 Testing parent login...")
        login_response = requests.post(f"{base_url}/api/v1/parent/auth/login", json=login_data)
        print(f"Login status: {login_response.status_code}")
        
        if login_response.status_code == 200:
            token_data = login_response.json()
            token = token_data.get("access_token")
            print(f"✅ Login successful, token: {token[:20]}...")
            
            # Test students endpoint
            headers = {"Authorization": f"Bearer {token}"}
            
            print("\n📚 Testing students endpoint...")
            students_response = requests.get(f"{base_url}/api/v1/parent/students/P00001", headers=headers)
            print(f"Students endpoint status: {students_response.status_code}")
            
            if students_response.status_code == 200:
                students = students_response.json()
                print(f"✅ Found {len(students)} students")
                for student in students:
                    print(f"   - {student['name']} ({student['studentid']})")
            else:
                print(f"❌ Students endpoint failed: {students_response.text}")
                
        else:
            print(f"❌ Login failed: {login_response.text}")
            
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    check_parent_api_routes()

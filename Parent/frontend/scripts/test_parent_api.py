import requests
import json

def test_backend_endpoints():
    """Test if the parent API endpoints are working"""
    base_url = "http://localhost:8000"
    
    print("Testing Backend Endpoints...")
    print("=" * 50)
    
    # Test 1: Health check
    try:
        response = requests.get(f"{base_url}/health")
        print(f"✅ Health Check: {response.status_code} - {response.json()}")
    except Exception as e:
        print(f"❌ Health Check Failed: {e}")
        return
    
    # Test 2: Root endpoint
    try:
        response = requests.get(f"{base_url}/")
        print(f"✅ Root Endpoint: {response.status_code} - {response.json()}")
    except Exception as e:
        print(f"❌ Root Endpoint Failed: {e}")
    
    # Test 3: Check if parent login endpoint exists
    try:
        response = requests.post(
            f"{base_url}/api/v1/parent/auth/login",
            headers={"Content-Type": "application/json"},
            json={"username": "test", "password": "test"}
        )
        print(f"✅ Parent Login Endpoint: {response.status_code}")
        if response.status_code != 404:
            print(f"   Response: {response.text[:200]}...")
        else:
            print("   ❌ Endpoint not found - parent API not registered")
    except Exception as e:
        print(f"❌ Parent Login Test Failed: {e}")
    
    # Test 4: List all available endpoints
    try:
        response = requests.get(f"{base_url}/openapi.json")
        if response.status_code == 200:
            openapi_data = response.json()
            paths = openapi_data.get("paths", {})
            parent_endpoints = [path for path in paths.keys() if "/parent/" in path]
            
            print(f"\n📋 Available Parent Endpoints:")
            if parent_endpoints:
                for endpoint in parent_endpoints:
                    print(f"   - {endpoint}")
            else:
                print("   ❌ No parent endpoints found!")
                print("   Available endpoints:")
                for endpoint in list(paths.keys())[:10]:  # Show first 10
                    print(f"   - {endpoint}")
    except Exception as e:
        print(f"❌ OpenAPI Check Failed: {e}")

if __name__ == "__main__":
    test_backend_endpoints()

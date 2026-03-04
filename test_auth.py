import requests

session = requests.Session()
# Login as mathii
res1 = session.post('http://127.0.0.1:5000/auth/login', json={'username': 'mathii', 'password': '123'})
print("Login:", res1.json())

# Check auth
res2 = session.get('http://127.0.0.1:5000/auth/check')
print("Auth Check:", res2.json())

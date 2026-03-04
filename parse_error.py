import subprocess

try:
    result = subprocess.run(["node", "-c", "farmer-auth/script.js"], capture_output=True, text=True, encoding='utf-8')
    print("STDOUT:", result.stdout)
    print("STDERR:", result.stderr)
except Exception as e:
    print(str(e))

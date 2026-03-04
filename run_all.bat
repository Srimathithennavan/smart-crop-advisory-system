@echo off
echo ==========================================
echo   CROP SMART - AI PLANT DOCTOR STARTUP
echo ==========================================
echo.
echo [1] Checking Dependencies...
python --version
pip install tensorflow opencv-python flask numpy werkzeug

echo.
echo [2] Starting Flask Backend...
echo The app will be available at http://127.0.0.1:5000
echo.
start http://127.0.0.1:5000
python app.py

pause

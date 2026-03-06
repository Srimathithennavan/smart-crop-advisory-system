# CropSmart AI - Plant Disease Detection System

Welcome to the **CropSmart AI Plant Doctor**! This project is a complete, real-time plant leaf disease detection system built for the Dream Builders dashboard.

## 🚀 Quick Start
1. **Double-click `run_all.bat`**.
   - This script will check your dependencies and start the Flask server.
   - The dashboard will open automatically in your browser.
2. Navigate to **"4. Plant Health AI"** in the sidebar.
3. Use the **Live Camera** or **Upload** a leaf photo to get a diagnosis.

## 🧠 AI Model (MobileNetV2)
The system is trained on 15 classes from the PlantVillage dataset, including:
- **Potato**: Early Blight, Late Blight, Healthy.
- **Tomato**: Bacterial Spot, Early Blight, Late Blight, Leaf Mold, Septoria Spot, Spider Mites, Target Spot, Yellow Leaf Curl, Mosaic Virus, Healthy.
- **Pepper Bell**: Bacterial Spot, Healthy.

### 🛡️ 85% Confidence Threshold
To prevent false diagnoses, the system only shows results if the AI's confidence is **85% or higher**. If you show a non-plant object (like a hand or a cup), the system will display:
> **"Unknown Leaf - Not in Dataset"**

## 📂 Project Structure
- `app.py`: The main Flask server handles image processing and provides treatment plans.
- `train_leaf_detector.py`: Run this script if you want to re-train the model on your local dataset.
- `camera_detector.py`: A standalone Python window for real-time camera detection.
- `farmer-auth/`: Contains the frontend HTML, CSS, and JS (Dashboard).
- `leaf_detector.h5`: The brain of the AI (Model file).
- `labels.txt`: List of recognizable categories.

## 🛠️ Requirements
- Python 3.8+
- TensorFlow
- OpenCV
- Flask
- NumPy

## 🌍 Share with Others

### 1. Local Network (Same WiFi)
If you want to open the dashboard on **another laptop or mobile phone** in the same room:
1. Connect both devices to the same WiFi.
2. On the other device, open this link:
   - **`http://172.16.194.77:5000`**

### 2. Global Hosting (Anywhere in the world)
To make this a real website that anyone can access, use **Render.com** (Free):
1. **Push your code to GitHub**:
   - `git add .`
   - `git commit -m "Deployment ready"`
   - `git push origin main`
2. **Connect to Render**:
   - Login to [Render.com](https://render.com) with GitHub.
   - Create a **New Web Service**.
   - Select your repo: `smart-crop-advisory-system`.
   - Use these settings:
     - **Build Command**: `pip install -r requirements.txt`
     - **Start Command**: `gunicorn app:app`

*Built by Antigravity for Dream Builders.*

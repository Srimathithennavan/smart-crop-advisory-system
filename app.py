import os
import numpy as np
import tensorflow as tf
from flask import Flask, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
from tensorflow.keras.preprocessing import image

app = Flask(__name__, static_folder='farmer-auth', static_url_path='')

# Configuration
UPLOAD_FOLDER = os.path.join('farmer-auth', 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Load the trained model
MODEL_PATH = "plant_health_model.h5"
try:
    model = tf.keras.models.load_model(MODEL_PATH)
    print("✅ Model loaded successfully!")
except Exception as e:
    print(f"⚠️ Warning: Model not found or failed to load. Please train it first. Error: {e}")
    model = None

# Class names corresponding to the dataset folders (alphabetical order as per Keras flow_from_directory)
CLASS_NAMES = [
    'Apple Scab', 'Apple Black Rot', 'Apple Cedar Rust', 'Apple Healthy',
    'Blueberry Healthy', 'Cherry Powdery Mildew', 'Cherry Healthy',
    'Corn Cercospora Leaf Spot', 'Corn Common Rust', 'Corn Northern Leaf Blight', 'Corn Healthy',
    'Grape Black Rot', 'Grape Esca (Black Measles)', 'Grape Leaf Blight', 'Grape Healthy',
    'Orange Haunglongbing (Citrus Greening)',
    'Peach Bacterial Spot', 'Peach Healthy',
    'Pepper Bell Bacterial Spot', 'Pepper Bell Healthy',
    'Potato Early Blight', 'Potato Late Blight', 'Potato Healthy',
    'Raspberry Healthy', 'Soybean Healthy',
    'Squash Powdery Mildew', 'Strawberry Leaf Scorch', 'Strawberry Healthy',
    'Tomato Bacterial Spot', 'Tomato Early Blight', 'Tomato Late Blight',
    'Tomato Leaf Mold', 'Tomato Septoria Leaf Spot', 'Tomato Spider Mites'
]

# Generate a mock response mapping for treatment
TREATMENTS = {
    'Apple Scab': 'Apply fungicide containing captan or myclobutanil. Remove fallen leaves.',
    'Apple Black Rot': 'Prune out dead or diseased branches. Apply a copper-based fungicide.',
    'Apple Cedar Rust': 'Remove cedar galls from nearby trees. Apply protective fungicides.',
    'Cherry Powdery Mildew': 'Apply sulfur or potassium bicarbonate sprays.',
    'Corn Common Rust': 'Plant resistant hybrids. Apply foliar fungicides if severe.',
    'Corn Northern Leaf Blight': 'Rotate crops. Apply foliar fungicides early.',
    'Grape Black Rot': 'Remove infected mummies from vines. Apply protective fungicides.',
    'Potato Early Blight': 'Practice crop rotation. Apply chlorothalonil or copper fungicides.',
    'Potato Late Blight': 'Apply fungicides every 7-10 days. Ensure good foliage ventilation.',
    'Tomato Bacterial Spot': 'Use copper spray. Avoid overhead watering.',
    'Tomato Early Blight': 'Remove lower infected leaves. Apply protective fungicides.',
    'Tomato Late Blight': 'Apply copper-based fungicides. Keep foliage dry.',
    'Tomato Leaf Mold': 'Improve greenhouse ventilation. Avoid watering late in the day.',
    'Tomato Septoria Leaf Spot': 'Remove infected leaves. Apply copper spray.',
    'Tomato Spider Mites': 'Spray water to dislodge. Use insecticidal soap or neem oil.'
}

def analyze_plant_disease(disease_name):
    # Determine if healthy or diseased based on the name
    if 'healthy' in disease_name.lower():
        return {
            "status": "Healthy",
            "message": "Your plant looks completely healthy! Keep up the good work.",
            "cure": "No action needed. Maintain regular watering and fertilization."
        }
    else:
        # Provide a generic or specific cure
        cure = TREATMENTS.get(disease_name, "Consult a local agricultural expert for deep analysis and targeted pesticide recommendations.")
        return {
            "status": "Diseased",
            "message": f"Detected: {disease_name}.",
            "cure": cure
        }

@app.route('/')
def index():
    # Serve the main dashboard
    return app.send_static_file('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    if model is None:
        return jsonify({"error": "Model not loaded. Train the model first."}), 500

    if 'image' not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files['image']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400

    if file:
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)

        # Preprocess the image for MobileNetV2
        img = image.load_img(filepath, target_size=(224, 224))
        img_array = image.img_to_array(img)
        img_array = np.expand_dims(img_array, axis=0)
        img_array /= 255.0  # Rescale to [0,1] as done in training

        # Predict
        predictions = model.predict(img_array)
        predicted_class_idx = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class_idx]) * 100

        # Sometimes the model's output layer might not exactly match our hardcoded LIST if we got the classes wrong, 
        # so we ensure it doesn't crash
        if predicted_class_idx < len(CLASS_NAMES):
            disease_name = CLASS_NAMES[predicted_class_idx]
        else:
            disease_name = f"Unknown Class #{predicted_class_idx}"

        # Get Analysis
        analysis = analyze_plant_disease(disease_name)

        return jsonify({
            "success": True,
            "disease": disease_name,
            "confidence": f"{confidence:.2f}%",
            "status": analysis["status"],
            "message": analysis["message"],
            "cure": analysis["cure"]
        })

if __name__ == '__main__':
    print("Starting CropSmart Dashboard Server on http://localhost:5000")
    app.run(debug=False, port=5000)

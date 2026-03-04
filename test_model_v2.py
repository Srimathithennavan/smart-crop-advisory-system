import tensorflow as tf
from tensorflow.keras.preprocessing import image
import numpy as np
import os
import sys

# Class names corresponding to the dataset folders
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

MODEL_PATH = "plant_health_model.h5"
try:
    model = tf.keras.models.load_model(MODEL_PATH)
except Exception as e:
    print(f"Error loading model: {e}")
    sys.exit(1)

def predict(img_path):
    try:
        img = image.load_img(img_path, target_size=(224, 224))
        img_array = image.img_to_array(img)
        img_array = np.expand_dims(img_array, axis=0)
        img_array /= 255.0

        predictions = model.predict(img_array, verbose=0)
        predicted_class_idx = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class_idx]) * 100
        disease_name = CLASS_NAMES[predicted_class_idx] if predicted_class_idx < len(CLASS_NAMES) else "Unknown"
        
        return disease_name, confidence
    except Exception as e:
        return f"Error: {e}", 0.0

test_dir = r"C:\Users\SRIMATHI\.gemini\antigravity\brain\4eb38029-c20a-4e43-94e2-7b311557ab6f"
test_images = [
    "test_face_1772595134279.png",
    "test_laptop_1772595156948.png",
    "test_leaf_healthy_1772595470421.png"
]

print("-" * 100)
print(f"{'Image Source':<50} | {'Prediction':<30} | {'Confidence':<10}")
print("-" * 100)

for img_name in test_images:
    path = os.path.join(test_dir, img_name)
    if os.path.exists(path):
        disease, conf = predict(path)
        print(f"{img_name: <50} | {disease: <30} | {conf: .2f}%")
    else:
        print(f"{img_name: <50} | {'FILE NOT FOUND': <30} | 0.00%")
print("-" * 100)

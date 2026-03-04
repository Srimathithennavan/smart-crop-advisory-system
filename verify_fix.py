import cv2
import numpy as np
import tensorflow as tf
from tensorflow.keras.preprocessing import image
import os

# Mocking the flask jsonify/app behavior for testing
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
model = tf.keras.models.load_model(MODEL_PATH)

def verify_image(filepath):
    # OpenCV Heuristic
    cv_img = cv2.imread(filepath)
    if cv_img is None:
        return "ERROR: Could not read image"

    hsv = cv2.cvtColor(cv_img, cv2.COLOR_BGR2HSV)
    lower_plant = np.array([10, 20, 20])
    upper_plant = np.array([100, 255, 255])
    mask = cv2.inRange(hsv, lower_plant, upper_plant)
    
    total_pixels = cv_img.shape[0] * cv_img.shape[1]
    plant_pixel_count = cv2.countNonZero(mask)
    plant_ratio = plant_pixel_count / total_pixels
    
    gray = cv2.cvtColor(cv_img, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 100, 200)
    edge_ratio = cv2.countNonZero(edges) / total_pixels

    if plant_ratio < 0.02 or edge_ratio < 0.01:
        return f"REJECTED: Heuristic (Plant Ratio: {plant_ratio:.3f}, Edge Ratio: {edge_ratio:.3f})"

    # AI Model Prediction
    img = image.load_img(filepath, target_size=(224, 224))
    img_array = image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0)
    img_array /= 255.0

    predictions = model.predict(img_array, verbose=0)
    predicted_class_idx = np.argmax(predictions[0])
    confidence = float(predictions[0][predicted_class_idx]) * 100
    
    if confidence < 70.0:
        return f"REJECTED: Low Confidence ({confidence:.2f}%) - Predicted: {CLASS_NAMES[predicted_class_idx]}"

    return f"ACCEPTED: {CLASS_NAMES[predicted_class_idx]} ({confidence:.2f}%)"

test_dir = r"C:\Users\SRIMATHI\.gemini\antigravity\brain\4eb38029-c20a-4e43-94e2-7b311557ab6f"
test_images = [
    "test_face_1772595134279.png",
    "test_laptop_1772595156948.png",
    "test_leaf_healthy_1772595470421.png"
]

print("-" * 100)
print(f"{'Image':<40} | {'Result'}")
print("-" * 100)

for img_name in test_images:
    path = os.path.join(test_dir, img_name)
    if os.path.exists(path):
        result = verify_image(path)
        print(f"{img_name:<40} | {result}")
    else:
        print(f"{img_name:<40} | FILE NOT FOUND")
print("-" * 100)

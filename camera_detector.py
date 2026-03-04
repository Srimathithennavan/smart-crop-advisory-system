import cv2
import numpy as np
import tensorflow as tf
from tensorflow.keras.models import load_model

# 1. Configuration
MODEL_PATH = "leaf_detector.h5"
LABELS_PATH = "labels.txt"
CONFIDENCE_THRESHOLD = 0.85
IMG_SIZE = (224, 224)

# 2. Load Model and Labels
print("--- Loading Model and Labels ---")
try:
    model = load_model(MODEL_PATH)
    with open(LABELS_PATH, "r") as f:
        labels = [line.strip() for line in f.readlines()]
    print(f"Model loaded successfully with {len(labels)} classes.")
except Exception as e:
    print(f"Error loading model/labels: {e}")
    print("Ensure you have run 'train_leaf_detector.py' first.")
    exit()

def normalize_name(name):
    """Converts 'Tomato___Early_blight' into 'Tomato Early Blight'"""
    import re
    cleaned = name.replace('_', ' ')
    cleaned = re.sub(' +', ' ', cleaned)
    return cleaned.title()

# 3. Initialize Camera
cap = cv2.VideoCapture(0)  # Use 0 for default system camera

if not cap.isOpened():
    print("Error: Could not access the camera.")
    exit()

print("--- Starting Real-Time Detection (Press 'q' to quit) ---")

while True:
    ret, frame = cap.read()
    if not ret:
        break

    # 4. Preprocess Frame for Prediction
    # Resize and normalize just like during training
    roi = cv2.resize(frame, IMG_SIZE)
    roi = roi.astype("float") / 255.0
    roi = np.expand_dims(roi, axis=0)

    # 5. Make Prediction
    predictions = model.predict(roi, verbose=0)
    max_idx = np.argmax(predictions[0])
    confidence = predictions[0][max_idx]

    # 6. Display Logic with Threshold
    if confidence >= CONFIDENCE_THRESHOLD:
        label = normalize_name(labels[max_idx])
        display_text = f"{label}: {confidence*100:.2f}%"
        color = (0, 255, 0) # Green for known
    else:
        display_text = "It is not a leaf"
        color = (0, 0, 255) # Red for unknown

    # 7. Rendering Overlay
    cv2.putText(frame, display_text, (10, 30), 
                cv2.FONT_HERSHEY_SIMPLEX, 0.8, color, 2)
    
    cv2.imshow("Leaf Disease Detector", frame)

    # Exit on 'q'
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

# Cleanup
cap.release()
cv2.destroyAllWindows()
print("--- Session Ended ---")

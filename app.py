import os
import sqlite3
import numpy as np
import tensorflow as tf
from flask import Flask, request, jsonify, send_from_directory, session, redirect
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash
from tensorflow.keras.preprocessing import image
import re
import cv2

app = Flask(__name__, static_folder='farmer-auth', static_url_path='')
app.secret_key = os.urandom(24) # Required for Flask sessions
app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 0 # Force Chrome to bypass aggressive 12-hour cache

# Add globally applied cache-busting headers
@app.after_request
def add_header(response):
    response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '-1'
    return response

# Configuration
UPLOAD_FOLDER = os.path.join('farmer-auth', 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

DB_PATH = 'farmer.db'

# Initialize SQLite DB
def init_db():
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                phone TEXT NOT NULL,
                location TEXT NOT NULL,
                password_hash TEXT NOT NULL
            )
        ''')
        
        # Schema Evolution for Profile Module
        cursor.execute("PRAGMA table_info(users)")
        columns = [info[1] for info in cursor.fetchall()]
        
        new_columns = [
            ("land_area", "TEXT DEFAULT ''"),
            ("soil_type", "TEXT DEFAULT ''"),
            ("crop_type", "TEXT DEFAULT ''"),
            ("irrigation_method", "TEXT DEFAULT ''"),
            ("alerts_enabled", "BOOLEAN DEFAULT 1")
        ]
        
        for col_name, col_type in new_columns:
            if col_name not in columns:
                try:
                    cursor.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_type}")
                except sqlite3.OperationalError as e:
                    print(f"Migration error for {col_name}: {e}")
                    
        conn.commit()

init_db()

# Load the trained model
MODEL_PATH = "leaf_detector.h5"
try:
    model = tf.keras.models.load_model(MODEL_PATH)
    print("✅ Leaf Detector Model loaded successfully!")
except Exception as e:
    print(f"⚠️ Warning: leaf_detector.h5 not found or failed to load. Please run train_leaf_detector.py first. Error: {e}")
    model = None

# Class names matching the exact directory structure of the PlantVillage dataset
# Note: Keras sorts directories alphabetically (ASCII order)
CLASS_NAMES = [
    'Pepper__bell___Bacterial_spot', 
    'Pepper__bell___healthy',
    'Potato___Early_blight', 
    'Potato___Late_blight', 
    'Potato___healthy',
    'Tomato_Bacterial_spot', 
    'Tomato_Early_blight', 
    'Tomato_Late_blight', 
    'Tomato_Leaf_Mold', 
    'Tomato_Septoria_leaf_spot',
    'Tomato_Spider_mites_Two_spotted_spider_mite',
    'Tomato__Target_Spot', 
    'Tomato__Tomato_YellowLeaf__Curl_Virus', 
    'Tomato__Tomato_mosaic_virus',
    'Tomato_healthy'
]

def normalize_name(name):
    """Converts 'Tomato___Early_blight' into 'Tomato Early Blight'"""
    cleaned = name.replace('_', ' ')
    cleaned = re.sub(' +', ' ', cleaned) # Collapse multiple spaces
    return cleaned.title()

# Detailed treatment dictionary per disease (normalized keys)
TREATMENTS = {
    'Potato Late Blight': {
        'causes': 'Oomycete Phytophthora infestans. Spreads rapidly in high humidity (above 90%) and cool temperatures.',
        'stage': 'Rapid Spore Spreading / Tuber Rot',
        'organic': 'Apply copper-based fungicides immediately. Destroy heavily infected foliage by burning.',
        'chemical': 'Chlorothalonil or Mancozeb preventative sprays every 7-10 days.',
        'prevention': 'Use certified disease-free seed potatoes. Practice 3-year crop rotation.',
        'watering': 'Irrigate early in the morning so leaves dry quickly. Strictly avoid evening watering.',
        'fertilizer': 'Ensure adequate potassium levels to improve cell wall rigidness.'
    },
    'Potato Early Blight': {
        'causes': 'Alternaria solani fungus. Survives in soil and plant debris. Spreads in warm, moist weather.',
        'stage': 'Bullseye Spots / Yellowing',
        'organic': 'Prune lower leaves to prevent splash. Use organic sprays containing Bacillus subtilis.',
        'chemical': 'Chlorothalonil, Mancozeb, or Copper Oxychloride sprays.',
        'prevention': 'Maximize distance between potato rows. Rotate crops every 3 years.',
        'watering': 'Irrigate early so foliage dries fast. Use mulch to prevent soil-to-leaf contact.',
        'fertilizer': 'Ensure sufficient Nitrogen early on, but avoid late-season spikes.'
    },
    'Tomato Early Blight': {
        'causes': 'Alternaria solani fungus. Survives in infected plant debris in the soil.',
        'stage': 'Lower Leaf Spotting / Defoliation',
        'organic': 'Trim lower diseased leaves. Apply Bacillus subtilis bio-fungicide.',
        'chemical': 'Copper octanoate or Chlorothalonil sprays starting early in the season.',
        'prevention': 'Stake or cage plants to keep foliage off the ground. Mulch the base heavily.',
        'watering': 'Use drip tape to completely prevent soil splashing onto bottom leaves.',
        'fertilizer': 'Provide adequate phosphorus for strong root systems to resist stress.'
    },
    'Tomato Bacterial Spot': {
        'causes': 'Xanthomonas bacteria. Spreads through rain splashes, wind, and contaminated tools.',
        'stage': 'Leaf Spotting / Stem Cankers',
        'organic': 'Spray fixed copper fungicides. Use compost tea to boost plant immunity.',
        'chemical': 'Copper-based bactericides or Streptomycin in severe cases.',
        'prevention': 'Only use certified disease-free seeds. Prune to improve airflow.',
        'watering': 'Drip irrigation only. Avoid working in the field when plants are wet.',
        'fertilizer': 'Maintain high Calcium levels to strengthen plant tissue.'
    },
    'Tomato Late Blight': {
        'causes': 'Phytophthora infestans (Oomycete). Similar to potato late blight, loves wet/humid weather.',
        'stage': 'Rapid Defoliation / Fruit Rot',
        'organic': 'Destroy infected fruit/leaves. Apply copper oxychloride bio-sprays.',
        'chemical': 'Chlorothalonil or Mancozeb sprays every 5-7 days.',
        'prevention': 'Avoid planting tomatoes near potatoes. Use mulch to prevent soil splashing.',
        'watering': 'Strictly root-zone watering. Keep foliage 100% dry.',
        'fertilizer': 'Use balanced bloom-booster NPK with micro-nutrients.'
    },
    'Tomato Leaf Mold': {
        'causes': 'Passalora fulva fungus. Thrives in high humidity (>85%) and poor airflow.',
        'stage': 'Yellow Leaf Spots / Fuzzy Growth',
        'organic': 'Increase spacing and prune for max airflow. Use horsetail extract spray.',
        'chemical': 'Chlorothalonil or Difenoconazole based fungicides.',
        'prevention': 'Grow resistant varieties. Maintain greenhouse humidity below 70%.',
        'watering': 'Water early morning. Never late evening.',
        'fertilizer': 'Reduce nitrogen; excess N makes foliage too soft and prone to mold.'
    },
    'Tomato Septoria Leaf Spot': {
        'causes': 'Septoria lycopersici fungus. Overwinters on tomato debris and nightshade weeds.',
        'stage': 'Circular Spots / Bottom-up Yellowing',
        'organic': 'Remove infected bottom leaves. Apply Bacillus subtilis bio-fungicide.',
        'chemical': 'Copper-based or chlorothalonil sprays.',
        'prevention': 'Stake plants. Clean all tools. Control horse-nettle weeds.',
        'watering': 'Avoid overhead irrigation. Mulch reduces spore splash from soil.',
        'fertilizer': 'Support with Phosphorus (P) for stronger leaf structure.'
    },
    'Tomato Spider Mites Two Spotted Spider Mite': {
        'causes': 'Tetranychus urticae (Tiny Arachnids). High populations in hot, dry weather.',
        'stage': 'Leaf Stippling / Webbing',
        'organic': 'Spray with Neem oil or insecticidal soap. Release predatory mites.',
        'chemical': 'Abamectin or Spiromesifen based miticides.',
        'prevention': 'Keep plants well-hydrated. High humidity discourages mite growth.',
        'watering': 'Misting leaves occasionally (only in hot sun) can help deter mites.',
        'fertilizer': 'Avoid over-fertilizing with Nitrogen, which attracts mites.'
    },
    'Tomato Target Spot': {
        'causes': 'Corynespora cassiicola fungus. Favored by high humidity and free moisture on leaves.',
        'stage': 'Concentric Ring Lesions',
        'organic': 'Limit nitrogen fertilization. Remove diseased debris.',
        'chemical': 'Boscalid or Fluxapyroxad based fungicides.',
        'prevention': 'Maximize plant spacing. Use disease-free transplants.',
        'watering': 'Drip irrigation. Avoid wetting the canopy.',
        'fertilizer': 'Consistent Potassium (K) reduces plant stress.'
    },
    'Tomato Tomato Yellowleaf Curl Virus': {
        'causes': 'Geminivirus transmitted by Silverleaf Whiteflies (Bemisia tabaci).',
        'stage': 'Stunted Growth / Upward Leaf Curling',
        'organic': 'Use reflective mulches to repel whiteflies. Spray Yellow Sticky traps with oil.',
        'chemical': 'Systemic insecticides to control whitefly vectors (Imidacloprid).',
        'prevention': 'Use virus-resistant varieties. Install fine-mesh insect screening.',
        'watering': 'Standard watering. Virus is within the plant; watering doesn\'t spread it.',
        'fertilizer': 'Fertilizer cannot cure viruses. Maintain health to maximize remaining yield.'
    },
    'Tomato Tomato Mosaic Virus': {
        'causes': 'Tobamovirus. Extremely stable; spreads through contact (hands, tools, tobacco).',
        'stage': 'Mottled "Mosaic" Patterns / Fern-like leaves',
        'organic': 'Immediately uproot and burn infected plants. Wash hands with soap/milk.',
        'chemical': 'No chemical treatment. Control involves strict sanitation.',
        'prevention': 'Prohibit smoking near plants. Purchase certified seeds.',
        'watering': 'Be careful not to touch diseased then healthy plants during irrigation.',
        'fertilizer': 'Avoid excessive handling during side-dressing.'
    },
    'Pepper Bell Bacterial Spot': {
        'causes': 'Xanthomonas species. Spreads through rain and infected seeds.',
        'stage': 'Small Scab-like spots on leaves and fruit',
        'organic': 'Spray fixed copper fungicides. Use 1% hydrogen peroxide solution as a wash.',
        'chemical': 'Copper Oxychloride or Streptomycin sprays.',
        'prevention': 'Crop rotation (2 years). Only buy certified disease-free transplants.',
        'watering': 'Avoid overhead irrigation. Spreads via splashing water.',
        'fertilizer': 'Balanced NPK; avoid surplus Nitrogen.'
    }
}

def analyze_plant_disease(disease_name):
    # Normalize the name for display and lookup
    display_name = normalize_name(disease_name)
    
    # Determine if healthy or diseased based on the name
    if 'healthy' in disease_name.lower():
        return {
            "status": "Healthy",
            "message": "Your plant looks completely healthy! Keep up the good work.",
            "disease": display_name,
            "causes": "Optimal environmental conditions and good care.",
            "stage": "Healthy / Vigorous Growth",
            "organic": "No intervention needed. Continue regular monitoring.",
            "chemical": "None required.",
            "prevention": "Maintain your excellent hygiene and preventative care routine.",
            "watering": "Continue watering deeply and infrequently based on soil moisture.",
            "fertilizer": "Follow standard growth-stage appropriate NPK application."
        }
    else:
        # Fetch specific details or fallback to smart generics
        data = TREATMENTS.get(display_name, {})
        
        return {
            "status": "Diseased",
            "message": f"Detected: {display_name}.",
            "disease": display_name,
            "causes": data.get("causes", "Fungal or bacterial pathogen likely thriving due to excess ambient moisture, poor airflow, or compromised plant immunity."),
            "stage": data.get("stage", "Unspecified / Progressive Infection"),
            "organic": data.get("organic", "Remove heavily infected foliage. Apply Neem oil spray (5ml/L) or a generic bio-fungicide strictly during early mornings."),
            "chemical": data.get("chemical", "Consult a local agricultural extension for a registered broad-spectrum fungicide (e.g., Copper Oxychloride)."),
            "prevention": data.get("prevention", "Improve field aeration. Ensure minimum plant-to-plant spacing and perform regular weed management."),
            "watering": data.get("watering", "Switch to root-zone drip irrigation only. Eliminate all overhead sprinkling to keep leaf surfaces bone-dry."),
            "fertilizer": data.get("fertilizer", "Pause heavy Nitrogen applications while the plant is stressed. Favor Potassium to assist recovery.")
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

        # OpenCV Heuristic: Quickly check if the image has ANY plant-like contours/colors
        # Convert to HSV and look for green, yellow, brown, or typical plant hues
        import cv2
        cv_img = cv2.imread(filepath)
        if cv_img is not None:
            hsv = cv2.cvtColor(cv_img, cv2.COLOR_BGR2HSV)
            # Define a broad range for plant colors: Green (35-85), Yellow/Light Green (20-35), Brownish/Dead (10-20)
            # We use a broad mask combining these
            lower_plant = np.array([10, 20, 20])
            upper_plant = np.array([100, 255, 255])
            mask = cv2.inRange(hsv, lower_plant, upper_plant)
            
            # Calculate what percentage of the image is 'plant colored'
            total_pixels = cv_img.shape[0] * cv_img.shape[1]
            plant_pixel_count = cv2.countNonZero(mask)
            plant_ratio = plant_pixel_count / total_pixels
            
            # Additional Heuristic: Check for texture/edges (leaves have distinct edge patterns)
            gray = cv2.cvtColor(cv_img, cv2.COLOR_BGR2GRAY)
            edges = cv2.Canny(gray, 100, 200)
            edge_ratio = cv2.countNonZero(edges) / total_pixels

            # If less than 2% of the image has plant-like colors OR the texture is too low (not a leaf)
            if plant_ratio < 0.02 or edge_ratio < 0.01:
                # Cleanup
                try: os.remove(filepath) 
                except: pass
                
                return jsonify({
                    "success": False,
                    "status": "Invalid Image",
                    "disease": "Not a Plant Leaf",
                    "confidence": "N/A",
                    "message": "Please upload a clear image of a plant leaf.",
                    "cure": "",
                    "causes": "", "stage": "", "chemical": "", "prevention": "", "watering": "", "fertilizer": ""
                }), 400

        # Preprocess the image for MobileNetV2
        img = image.load_img(filepath, target_size=(224, 224))
        img_array = image.img_to_array(img)
        img_array = np.expand_dims(img_array, axis=0)
        img_array /= 255.0  # Rescale to [0,1] as done in training

        # Predict
        predictions = model.predict(img_array)
        predicted_class_idx = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class_idx]) * 100
        disease_name = CLASS_NAMES[predicted_class_idx]

        # Enforce 85% Confidence Threshold (per User Requirements)
        if confidence < 85.0:
            # Cleanup
            try: os.remove(filepath) 
            except: pass

            return jsonify({
                "success": False,
                "status": "Unknown",
                "disease": "It is not a leaf",
                "confidence": f"{confidence:.2f}%",
                "message": "It is not a leaf. This image is either not a recognizable plant or is not part of the trained dataset.",
                "cure": "",
                "causes": "", "stage": "", "chemical": "", "prevention": "", "watering": "", "fertilizer": ""
            }), 400

        # Get Analysis
        analysis = analyze_plant_disease(disease_name)

        return jsonify({
            "success": True,
            "disease": disease_name,
            "confidence": f"{confidence:.2f}%",
            "status": analysis["status"],
            "message": analysis["message"],
            "causes": analysis.get("causes", ""),
            "stage": analysis.get("stage", ""),
            "cure": analysis.get("organic", ""),
            "chemical": analysis.get("chemical", ""),
            "prevention": analysis.get("prevention", ""),
            "watering": analysis.get("watering", ""),
            "fertilizer": analysis.get("fertilizer", "")
        })

# --- AUTHENTICATION ENDPOINTS ---

@app.route('/auth/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    phone = data.get('phone')
    location = data.get('location')
    password = data.get('password')

    if not all([username, phone, location, password]):
        return jsonify({"success": False, "message": "All fields are required"}), 400

    hashed_pw = generate_password_hash(password)

    try:
        with sqlite3.connect(DB_PATH) as conn:
            cursor = conn.cursor()
            cursor.execute('INSERT INTO users (username, phone, location, password_hash) VALUES (?, ?, ?, ?)',
                           (username, phone, location, hashed_pw))
            conn.commit()
        return jsonify({"success": True, "message": "User registered successfully"})
    except sqlite3.IntegrityError:
        return jsonify({"success": False, "message": "Username already exists"}), 409

@app.route('/auth/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')

    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT id, password_hash, username FROM users WHERE username = ?', (username,))
        user = cursor.fetchone()

    if user and check_password_hash(user[1], password):
        session['user_id'] = user[0]
        session['username'] = user[2]
        return jsonify({"success": True, "message": "Login successful", "username": user[2]})
    else:
        return jsonify({"success": False, "message": "Invalid Username or Password"}), 401

@app.route('/auth/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({"success": True, "message": "Logged out successfully"})

@app.route('/auth/check', methods=['GET'])
def check_auth():
    if 'user_id' in session:
        with sqlite3.connect(DB_PATH) as conn:
            cursor = conn.cursor()
            cursor.execute('SELECT username, phone, location, land_area, soil_type, crop_type, irrigation_method, alerts_enabled FROM users WHERE id = ?', (session['user_id'],))
            user = cursor.fetchone()
            
        if user:
            return jsonify({
                "authenticated": True, 
                "username": user[0],
                "phone": user[1],
                "location": user[2],
                "land_area": user[3],
                "soil_type": user[4],
                "crop_type": user[5],
                "irrigation_method": user[6],
                "alerts_enabled": bool(user[7])
            })
    return jsonify({"authenticated": False}), 401

@app.route('/api/profile/update', methods=['POST'])
def update_profile():
    if 'user_id' not in session:
        return jsonify({"success": False, "message": "Unauthorized"}), 401
        
    data = request.json
    try:
        with sqlite3.connect(DB_PATH) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                UPDATE users SET 
                phone = ?, location = ?, land_area = ?, soil_type = ?, crop_type = ?, irrigation_method = ?, alerts_enabled = ? 
                WHERE id = ?
            ''', (
                data.get('phone', ''), data.get('location', ''), data.get('land_area', ''),
                data.get('soil_type', ''), data.get('crop_type', ''), data.get('irrigation_method', ''),
                1 if data.get('alerts_enabled') else 0, session['user_id']
            ))
            conn.commit()
        return jsonify({"success": True, "message": "Profile updated successfully"})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

if __name__ == '__main__':
    # Use environment port for production hosting (Render/Heroku)
    port = int(os.environ.get("PORT", 5000))
    print(f"Starting CropSmart Dashboard Server on port {port}")
    app.run(host='0.0.0.0', port=port, debug=False)
import os

if __name__ == "__main__":
    # Render dynamic port-ai 'PORT' environment variable moolama tharum
    port = int(os.environ.get("PORT", 5000))
    app.run(host='0.0.0.0', port=port)

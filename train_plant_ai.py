import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.layers import Dense, GlobalAveragePooling2D, Dropout
from tensorflow.keras.models import Model

# ==========================================
# Phase 1: Data Preparation
# ==========================================

# NOTE: Update this path to where you extracted your dataset
# Example: Dataset contains folders inside 'train' for each plant disease
DATASET_DIR = r"C:\Users\SRIMATHI\Downloads\archive (1)\New Plant Diseases Dataset(Augmented)\New Plant Diseases Dataset(Augmented)\train"
IMG_SIZE = (224, 224)
BATCH_SIZE = 32

print("Loading and preparing the dataset...")

# Create Data Generators with Augmentation for training
train_datagen = ImageDataGenerator(
    rescale=1./255,          # Normalize pixel values
    rotation_range=30,       # Randomly rotate images
    width_shift_range=0.2,   # Randomly shift images horizontally
    height_shift_range=0.2,  # Randomly shift images vertically
    shear_range=0.2,         # Randomly shear images
    zoom_range=0.2,          # Randomly zoom in on images
    horizontal_flip=True,    # Randomly flip images
    validation_split=0.2     # Split 80% for training, 20% for validation
)

# Load Training Data
train_generator = train_datagen.flow_from_directory(
    DATASET_DIR,
    target_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    class_mode='categorical',
    subset='training'
)

# Load Validation Data
val_generator = train_datagen.flow_from_directory(
    DATASET_DIR,
    target_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    class_mode='categorical',
    subset='validation'
)

NUM_CLASSES = train_generator.num_classes
print(f"Found {NUM_CLASSES} different plant/disease classes.")

# ==========================================
# Phase 2: Building the AI Model
# ==========================================
print("Building the MobileNetV2 architecture...")

# We use MobileNetV2 because it's fast and lightweight enough for mobile/web apps
base_model = MobileNetV2(
    input_shape=(224, 224, 3), 
    include_top=False, 
    weights='imagenet' # Use pre-trained generic knowledge
)

# Freeze the base model so we don't destroy its pre-trained knowledge
base_model.trainable = False

# Add our custom classification layers on top of the base model
x = base_model.output
x = GlobalAveragePooling2D()(x)
x = Dense(256, activation='relu')(x)
x = Dropout(0.5)(x) # Prevent overfitting
predictions = Dense(NUM_CLASSES, activation='softmax')(x)

# Combine them into our final Plant Health AI model
model = Model(inputs=base_model.input, outputs=predictions)

# Compile the model
model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
    loss='categorical_crossentropy',
    metrics=['accuracy']
)

# ==========================================
# Phase 3: Train the Model! 🚀
# ==========================================
print("Starting training process...")

# Train the custom layers for a few epochs
EPOCHS = 10 

history = model.fit(
    train_generator,
    epochs=EPOCHS,
    validation_data=val_generator
)

# ==========================================
# Phase 4: Save for the App
# ==========================================
# Save the model so we can use it in the web dashboard or a backend server later
model.save("plant_health_model.h5")
print("✅ Training complete! Model saved as 'plant_health_model.h5'")

import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.layers import Dense, GlobalAveragePooling2D, Dropout
from tensorflow.keras.models import Model
from tensorflow.keras.optimizers import Adam
import os

# 1. Dataset Configuration
DATASET_PATH = r"C:\Users\SRIMATHI\Downloads\archive (1)\PlantVillage\PlantVillage"
IMAGE_SIZE = (224, 224)
BATCH_SIZE = 32
EPOCHS = 10
MODEL_NAME = "leaf_detector.h5"

print("--- Initializing Training Pipeline ---")

# 2. Data Augmentation and Generators
# Split dataset 80% training, 20% validation
datagen = ImageDataGenerator(
    rescale=1./255,
    rotation_range=40,
    width_shift_range=0.2,
    height_shift_range=0.2,
    shear_range=0.2,
    zoom_range=0.2,
    horizontal_flip=True,
    fill_mode='nearest',
    validation_split=0.2
)

train_generator = datagen.flow_from_directory(
    DATASET_PATH,
    target_size=IMAGE_SIZE,
    batch_size=BATCH_SIZE,
    class_mode='categorical',
    subset='training'
)

validation_generator = datagen.flow_from_directory(
    DATASET_PATH,
    target_size=IMAGE_SIZE,
    batch_size=BATCH_SIZE,
    class_mode='categorical',
    subset='validation'
)

# 3. Model Architecture (Transfer Learning)
base_model = MobileNetV2(weights='imagenet', include_top=False, input_shape=(224, 224, 3))

# Freeze the base model
base_model.trainable = False

# Add custom top layers
x = base_model.output
x = GlobalAveragePooling2D()(x)
x = Dense(1024, activation='relu')(x)
x = Dropout(0.5)(x)
predictions = Dense(train_generator.num_classes, activation='softmax')(x)

model = Model(inputs=base_model.input, outputs=predictions)

# 4. Compile the Model
model.compile(optimizer=Adam(learning_rate=0.0001), 
              loss='categorical_crossentropy', 
              metrics=['accuracy'])

# 5. Training
print(f"Training on {train_generator.num_classes} classes...")

# Added callback to save model after each epoch so we can use it sooner!
checkpoint = tf.keras.callbacks.ModelCheckpoint(
    MODEL_NAME, 
    save_best_only=False, 
    monitor='val_accuracy', 
    mode='max'
)

model.fit(
    train_generator,
    epochs=EPOCHS,
    validation_data=validation_generator,
    callbacks=[checkpoint],
    verbose=1
)

# 6. Save the Model
model.save(MODEL_NAME)
print(f"\n--- Training Complete. Model saved as {MODEL_NAME} ---")

# Save labels for real-time detection
labels = '\n'.join(sorted(train_generator.class_indices.keys()))
with open("labels.txt", "w") as f:
    f.write(labels)
print("--- Class labels saved to labels.txt ---")

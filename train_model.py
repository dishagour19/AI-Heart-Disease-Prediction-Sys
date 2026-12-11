import pickle

import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split

FEATURE_ORDER = [
    "age",
    "sex",
    "cp",
    "trestbps",
    "chol",
    "fbs",
    "restecg",
    "thalach",
    "exang",
    "oldpeak",
    "slope",
    "ca",
    "thal",
]

TARGET_COLUMN = "target"
DISEASE_CLASS = 0

df = pd.read_csv("dataset.csv")
X = df[FEATURE_ORDER]
y = df[TARGET_COLUMN]

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42,
    stratify=y,
)

# RandomForest does not need feature scaling, so we train on the original values.
model = RandomForestClassifier(
    n_estimators=300,
    random_state=42,
    max_depth=8,
    min_samples_split=4,
    min_samples_leaf=2,
)
model.fit(X_train, y_train)

y_pred = model.predict(X_test)
accuracy = accuracy_score(y_test, y_pred)
print("Model Accuracy:", round(accuracy, 4))
print("Model classes:", model.classes_)

artifacts = {
    "model": model,
    "scaler": None,
    "feature_order": FEATURE_ORDER,
    "disease_class": DISEASE_CLASS,
}

with open("heart_disease_model.pkl", "wb") as model_file:
    pickle.dump(artifacts, model_file)

print("Model trained and saved successfully")

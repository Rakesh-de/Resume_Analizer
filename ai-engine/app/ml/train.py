import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import pandas as pd

from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline


# ==========================================
# PATHS
# ==========================================

PROJECT_ROOT = Path(__file__).resolve().parents[2]

DATA_PATH = (
    PROJECT_ROOT
    / "data"
    / "placement_training.csv"
)

MODEL_DIRECTORY = PROJECT_ROOT / "models"

MODEL_PATH = (
    MODEL_DIRECTORY
    / "placement_model.joblib"
)

METRICS_PATH = (
    MODEL_DIRECTORY
    / "training_metrics.json"
)


# ==========================================
# FEATURES
# ==========================================

FEATURE_COLUMNS = [
    "cgpa",
    "resume_score",
    "interview_score",
    "dsa_solved",
    "projects_completed",
    "internships_count",
    "skills_count"
]

TARGET_COLUMN = "placed"

MINIMUM_ROWS = 50
MINIMUM_PER_CLASS = 10


# ==========================================
# LOAD AND VALIDATE DATA
# ==========================================

def load_dataset():

    if not DATA_PATH.exists():

        raise FileNotFoundError(
            f"Training dataset not found: {DATA_PATH}"
        )

    df = pd.read_csv(DATA_PATH)

    required_columns = (
        FEATURE_COLUMNS + [TARGET_COLUMN]
    )

    missing_columns = [
        column
        for column in required_columns
        if column not in df.columns
    ]

    if missing_columns:

        raise ValueError(
            f"Missing columns: {missing_columns}"
        )

    # Use only the defined features and actual outcome.
    df = df[required_columns].copy()

    # Convert features to numbers.
    for column in FEATURE_COLUMNS:

        df[column] = pd.to_numeric(
            df[column],
            errors="coerce"
        )

    df[TARGET_COLUMN] = pd.to_numeric(
        df[TARGET_COLUMN],
        errors="coerce"
    )

    # Outcome must be known.
    df = df.dropna(
        subset=[TARGET_COLUMN]
    )

    if not df[TARGET_COLUMN].isin([0, 1]).all():

        raise ValueError(
            "'placed' must contain only 0 or 1."
        )

    # Validate feature ranges.
    range_limits = {
        "cgpa": (0, 10),
        "resume_score": (0, 100),
        "interview_score": (0, 100),
        "dsa_solved": (0, 50000),
        "projects_completed": (0, 1000),
        "internships_count": (0, 100),
        "skills_count": (0, 500)
    }

    for column, (minimum, maximum) in range_limits.items():

        invalid = (
            df[column].notna()
            & (
                (df[column] < minimum)
                | (df[column] > maximum)
            )
        )

        if invalid.any():

            raise ValueError(
                f"Invalid values detected in {column}."
            )

    # Duplicate full records may indicate accidental
    # duplicate exports. Review them instead of training
    # on repeated copies.
    if df.duplicated().any():

        raise ValueError(
            "Duplicate rows detected. Review the dataset first."
        )

    if len(df) < MINIMUM_ROWS:

        raise ValueError(
            f"At least {MINIMUM_ROWS} records are required. "
            f"Found {len(df)}."
        )

    class_counts = (
        df[TARGET_COLUMN]
        .value_counts()
        .to_dict()
    )

    if (
        class_counts.get(0, 0) < MINIMUM_PER_CLASS
        or class_counts.get(1, 0) < MINIMUM_PER_CLASS
    ):

        raise ValueError(
            "Need at least 10 examples of both placed=0 "
            "and placed=1."
        )

    return df


# ==========================================
# TRAIN RANDOM FOREST
# ==========================================

def train_model():

    print("Loading placement dataset...")

    df = load_dataset()

    X = df[FEATURE_COLUMNS]

    y = df[TARGET_COLUMN].astype(int)


    # Train/test split
    X_train, X_test, y_train, y_test = train_test_split(

        X,

        y,

        test_size=0.20,

        random_state=42,

        stratify=y

    )


    # Pipeline:
    # 1. Missing-value imputation
    # 2. Random Forest classification

    pipeline = Pipeline([

        (
            "imputer",

            SimpleImputer(
                strategy="median"
            )

        ),

        (
            "classifier",

            RandomForestClassifier(

                n_estimators=300,

                max_depth=8,

                min_samples_split=4,

                min_samples_leaf=2,

                class_weight="balanced",

                random_state=42,

                n_jobs=-1

            )

        )

    ])


    print("Training Random Forest...")

    pipeline.fit(
        X_train,
        y_train
    )


    # ======================================
    # EVALUATION
    # ======================================

    predictions = pipeline.predict(X_test)

    probabilities = pipeline.predict_proba(X_test)

    class_labels = list(
        pipeline.named_steps["classifier"].classes_
    )

    positive_index = class_labels.index(1)

    positive_probabilities = probabilities[:, positive_index]


    accuracy = accuracy_score(
        y_test,
        predictions
    )

    precision = precision_score(
        y_test,
        predictions,
        zero_division=0
    )

    recall = recall_score(
        y_test,
        predictions,
        zero_division=0
    )

    f1 = f1_score(
        y_test,
        predictions,
        zero_division=0
    )

    auc = roc_auc_score(
        y_test,
        positive_probabilities
    )


    report = classification_report(
        y_test,
        predictions,
        zero_division=0,
        output_dict=True
    )

    matrix = confusion_matrix(
        y_test,
        predictions,
        labels=[0, 1]
    ).tolist()


    metrics = {

        "accuracy": round(float(accuracy), 4),

        "precision": round(float(precision), 4),

        "recall": round(float(recall), 4),

        "f1_score": round(float(f1), 4),

        "roc_auc": round(float(auc), 4),

        "confusion_matrix_labels": [
            "not_placed",
            "placed"
        ],

        "confusion_matrix": matrix,

        "classification_report": report,

        "training_rows": int(len(X_train)),

        "test_rows": int(len(X_test)),

        "total_rows": int(len(df)),

        "class_counts": {
            str(key): int(value)
            for key, value in y.value_counts().items()
        }

    }


    # ======================================
    # SAVE TRAINED MODEL
    # ======================================

    MODEL_DIRECTORY.mkdir(
        parents=True,
        exist_ok=True
    )

    classifier = (
        pipeline
        .named_steps["classifier"]
    )

    feature_importance = {

        feature: round(float(importance), 6)

        for feature, importance in zip(

            FEATURE_COLUMNS,

            classifier.feature_importances_

        )

    }


    artifact = {

        "model": pipeline,

        "feature_columns": FEATURE_COLUMNS,

        "trained_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "metrics": metrics,

        "feature_importance": feature_importance,

        "dataset_rows": len(df)

    }


    joblib.dump(
        artifact,
        MODEL_PATH
    )


    with open(
        METRICS_PATH,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            metrics,
            file,
            indent=4
        )


    # ======================================
    # PRINT RESULTS
    # ======================================

    print("\nTraining completed.")

    print("\nModel evaluation:")

    print(
        json.dumps(
            metrics,
            indent=4
        )
    )

    print("\nFeature importance:")

    print(
        json.dumps(
            feature_importance,
            indent=4
        )
    )

    print("\nModel saved at:")

    print(MODEL_PATH)


if __name__ == "__main__":

    train_model()
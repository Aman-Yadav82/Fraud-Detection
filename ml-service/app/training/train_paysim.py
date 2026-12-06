"""Train and evaluate a separate offline model on the PaySim dataset.

The resulting artifact is for experimentation only and is not loaded by the
live prediction service.
"""

from __future__ import annotations

import argparse
import logging
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    precision_score,
    recall_score,
    roc_auc_score,
)

logger = logging.getLogger(__name__)
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)

TRANSACTION_TYPES = ("CASH_IN", "CASH_OUT", "DEBIT", "PAYMENT", "TRANSFER")
NUMERIC_FEATURES = ("amount", "oldbalanceOrg", "oldbalanceDest")
FEATURE_NAMES = (*NUMERIC_FEATURES, *(f"type_{kind}" for kind in TRANSACTION_TYPES))
REQUIRED_COLUMNS = {
    "step",
    "type",
    "amount",
    "oldbalanceOrg",
    "oldbalanceDest",
    "isFraud",
}


def build_features(df: pd.DataFrame) -> tuple[np.ndarray, np.ndarray]:
    """Build pre-transaction features, excluding IDs and post-transaction fields."""
    missing = REQUIRED_COLUMNS - set(df.columns)
    if missing:
        raise ValueError(f"Dataset is missing required columns: {', '.join(sorted(missing))}")

    numeric = df.loc[:, list(NUMERIC_FEATURES)].to_numpy(dtype=np.float64)
    transaction_type = df["type"].astype(str)
    type_features = np.column_stack(
        [transaction_type.eq(kind).to_numpy(dtype=np.float64) for kind in TRANSACTION_TYPES]
    )
    features = np.column_stack((numeric, type_features))
    labels = df["isFraud"].to_numpy(dtype=np.int8)

    if not np.isfinite(features).all():
        raise ValueError("Dataset features contain missing or non-finite values")
    if not np.isin(labels, (0, 1)).all():
        raise ValueError("Dataset labels must contain only 0 and 1")
    return features, labels


def chronological_split(
    df: pd.DataFrame,
    holdout_fraction: float = 0.2,
) -> tuple[pd.DataFrame, pd.DataFrame, int]:
    """Split by PaySim's hourly step, reserving the latest steps for testing."""
    if not 0.0 < holdout_fraction < 1.0:
        raise ValueError("holdout_fraction must be between 0 and 1")
    if "step" not in df:
        raise ValueError("Dataset is missing required column: step")

    cutoff_step = int(df["step"].max() * (1.0 - holdout_fraction))
    train_df = df.loc[df["step"] <= cutoff_step]
    test_df = df.loc[df["step"] > cutoff_step]
    if train_df.empty or test_df.empty:
        raise ValueError("Chronological split produced an empty train or test set")
    return train_df, test_df, cutoff_step


def evaluate(model: Any, features: np.ndarray, labels: np.ndarray) -> dict[str, Any]:
    """Report ranking and threshold metrics on the untouched chronological holdout."""
    probabilities = model.predict_proba(features)[:, 1]
    predictions = probabilities >= 0.5
    return {
        "average_precision": round(float(average_precision_score(labels, probabilities)), 6),
        "roc_auc": round(float(roc_auc_score(labels, probabilities)), 6),
        "precision_at_0_5": round(float(precision_score(labels, predictions, zero_division=0)), 6),
        "recall_at_0_5": round(float(recall_score(labels, predictions, zero_division=0)), 6),
        "confusion_matrix_at_0_5": confusion_matrix(
            labels, predictions, labels=[0, 1]
        ).tolist(),
    }


def main(data_path: str, output_path: str) -> None:
    """Train a PaySim-specific candidate without replacing the live model."""
    dtypes = {
        "step": "int16",
        "type": "category",
        "amount": "float64",
        "oldbalanceOrg": "float64",
        "oldbalanceDest": "float64",
        "isFraud": "int8",
    }
    df = pd.read_csv(data_path, usecols=sorted(REQUIRED_COLUMNS), dtype=dtypes)
    logger.info("Loaded %s rows from %s", f"{len(df):,}", data_path)

    train_df, test_df, cutoff_step = chronological_split(df)
    logger.info(
        "Chronological split at step %d — train: %s rows (steps <= %d), "
        "test: %s rows (later steps)",
        cutoff_step,
        f"{len(train_df):,}",
        cutoff_step,
        f"{len(test_df):,}",
    )

    train_features, train_labels = build_features(train_df)
    test_features, test_labels = build_features(test_df)
    del df, train_df, test_df

    model = HistGradientBoostingClassifier(
        class_weight="balanced",
        early_stopping=False,
        l2_regularization=1.0,
        max_iter=100,
        max_leaf_nodes=15,
        min_samples_leaf=100,
        random_state=42,
    )
    logger.info("Training PaySim offline candidate on %s rows", f"{len(train_labels):,}")
    model.fit(train_features, train_labels)

    metrics = evaluate(model, test_features, test_labels)
    logger.info(
        "Test label prevalence: %.5f%%; evaluation: %s",
        float(test_labels.mean() * 100),
        metrics,
    )

    destination = Path(output_path)
    destination.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "model": model,
            "feature_names": FEATURE_NAMES,
            "transaction_types": TRANSACTION_TYPES,
            "training_cutoff_step": cutoff_step,
            "note": "PaySim offline experiment; not compatible with live inference API.",
        },
        destination,
    )
    logger.info("Saved separate offline artifact to %s", destination)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run an offline PaySim fraud experiment.")
    parser.add_argument("--data", required=True, help="Path to the PaySim CSV file.")
    parser.add_argument(
        "--output",
        default="app/models/paysim_experiment.joblib",
        help="Separate output artifact; does not replace app/models/model.joblib.",
    )
    args = parser.parse_args()
    main(data_path=args.data, output_path=args.output)

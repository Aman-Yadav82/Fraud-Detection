"""Tests for the ML training feature pipeline."""

import pandas as pd
import pytest

from app.preprocessing.features import build_feature_vector
from app.training.train import FEATURE_COLUMNS, preprocess


def test_preprocess_matches_prediction_feature_vector() -> None:
    row = {
        "amount": 249.99,
        "transaction_type": "purchase",
        "merchant_category": "electronics",
        "is_foreign": False,
        "hour_of_day": 14,
        "day_of_week": 2,
        "device_is_new": False,
        "velocity_last_hour": 2,
        "amount_deviation": 0.5,
        "is_fraud": 0,
    }

    features, labels = preprocess(pd.DataFrame([row]))
    expected = build_feature_vector(**{
        key: row[key] for key in FEATURE_COLUMNS
    })

    assert features.shape == (1, len(expected))
    assert features[0].tolist() == expected
    assert labels.tolist() == [0]


def test_preprocess_rejects_missing_features() -> None:
    with pytest.raises(ValueError, match="missing required columns"):
        preprocess(pd.DataFrame({"amount": [100.0], "is_fraud": [0]}))

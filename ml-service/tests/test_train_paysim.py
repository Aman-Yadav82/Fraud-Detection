"""Focused tests for the separate PaySim offline training pipeline."""

import pandas as pd
import pytest

from app.training.train_paysim import (
    FEATURE_NAMES,
    build_features,
    chronological_split,
)


def test_build_features_uses_pre_transaction_fields_only() -> None:
    row = {
        "step": 1,
        "type": "TRANSFER",
        "amount": 125.0,
        "oldbalanceOrg": 250.0,
        "oldbalanceDest": 20.0,
        "newbalanceOrig": 125.0,
        "newbalanceDest": 145.0,
        "isFlaggedFraud": 0,
        "nameOrig": "C123",
        "nameDest": "M456",
        "isFraud": 1,
    }

    features, labels = build_features(pd.DataFrame([row]))

    assert features.shape == (1, len(FEATURE_NAMES))
    assert features[0, :3].tolist() == [125.0, 250.0, 20.0]
    assert features[0, 3:].tolist() == [0.0, 0.0, 0.0, 0.0, 1.0]
    assert labels.tolist() == [1]


def test_build_features_rejects_missing_required_columns() -> None:
    with pytest.raises(ValueError, match="missing required columns"):
        build_features(pd.DataFrame({"step": [1], "isFraud": [0]}))


def test_chronological_split_reserves_later_steps() -> None:
    df = pd.DataFrame({"step": range(1, 11), "isFraud": [0] * 10})

    train, test, cutoff = chronological_split(df, holdout_fraction=0.2)

    assert cutoff == 8
    assert train["step"].max() == 8
    assert test["step"].min() == 9


def test_chronological_split_rejects_invalid_fraction() -> None:
    df = pd.DataFrame({"step": [1, 2], "isFraud": [0, 1]})

    with pytest.raises(ValueError, match="holdout_fraction"):
        chronological_split(df, holdout_fraction=1.0)

import numpy as np

from app.features import build_features, robust_z_scores, rolling_mean_std


def test_rolling_mean_uses_available_history_at_start():
    means, stds = rolling_mean_std(np.array([2.0, 4.0, 6.0, 8.0]), window=2)
    assert means.tolist() == [2.0, 3.0, 5.0, 7.0]
    assert stds[0] == 0.0


def test_robust_z_score_is_not_dragged_by_outlier():
    values = np.array([10.0, 10.2, 9.8, 10.1, 9.9, 50.0])
    z = robust_z_scores(values)
    assert abs(z[0]) < 1
    assert z[-1] > 10


def test_constant_signal_has_zero_z_scores():
    assert not robust_z_scores(np.full(10, 5.0)).any()


def test_feature_matrix_has_one_row_per_point():
    features = build_features(np.linspace(0, 1, 50), window=5)
    assert features.shape == (50, 4)
    assert np.isfinite(features).all()

"""Feature extraction for a single sensor channel.

A raw value alone is a weak feature: 860 °C is normal for an oven and alarming for a cooler. Each point
is therefore described relative to its neighbourhood, which makes the detector work for any channel
without per-channel training.
"""

import numpy as np
from numpy.typing import NDArray

Series = NDArray[np.float64]


def rolling_mean_std(values: Series, window: int) -> tuple[Series, Series]:
    """Trailing mean and std; the first points use the shorter history that is available."""
    n = len(values)
    means = np.empty(n)
    stds = np.empty(n)
    for i in range(n):
        chunk = values[max(0, i - window + 1) : i + 1]
        means[i] = chunk.mean()
        stds[i] = chunk.std()
    return means, stds


def robust_z_scores(values: Series) -> Series:
    """Distance from the median in units of MAD: unlike the mean, the median is not dragged by outliers."""
    median = np.median(values)
    mad = np.median(np.abs(values - median))
    if mad == 0:
        return np.zeros_like(values)
    return 0.6745 * (values - median) / mad


def build_features(values: Series, window: int) -> Series:
    """Columns: robust z-score, step from the previous point, deviation from the trailing mean
    and local spread."""
    z = robust_z_scores(values)
    step = np.diff(values, prepend=values[0])
    means, stds = rolling_mean_std(values, window)
    scale = np.std(values) or 1.0
    return np.column_stack([z, step / scale, (values - means) / scale, stds / scale])

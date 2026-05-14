import numpy as np

from models import OperatorFeedback, RawAlarm

FEEDBACK_REWARDS = {
    "acknowledged": 1.0,
    "escalated": 1.5,
    "snoozed": -0.5,
    "ignored": -1.0,
}

SEVERITY_ENCODING = {"INFO": 0.0, "WARNING": 0.5, "CRITICAL": 1.0}
SENSOR_TYPE_ENCODING = {
    "temperature": 0,
    "motor": 1,
    "flow": 2,
    "pressure": 3,
    "level": 4,
    "vibration": 5,
    "voltage": 6,
}
SENSOR_PREFIX_TO_TYPE = {
    "temp": "temperature",
    "current": "motor",
    "flow": "flow",
    "pressure": "pressure",
    "level": "level",
    "vibration": "vibration",
    "voltage": "voltage",
}
N_SENSOR_TYPES = len(SENSOR_TYPE_ENCODING)
N_FEATURES = 4 + N_SENSOR_TYPES


class RLRanker:
    def __init__(self):
        self.weights = np.zeros(N_FEATURES, dtype=float)
        self.learning_rate = 0.05
        self._alarm_features: dict[str, np.ndarray] = {}

    def _extract_features(self, alarm: RawAlarm, is_correlated: bool, hour: int) -> np.ndarray:
        one_hot = np.zeros(N_SENSOR_TYPES, dtype=float)
        sensor_prefix = alarm.sensor_id.split("_")[0]
        sensor_type = SENSOR_PREFIX_TO_TYPE.get(sensor_prefix, "temperature")
        one_hot[SENSOR_TYPE_ENCODING[sensor_type]] = 1.0

        time_norm = hour / 23.0
        severity_score = SEVERITY_ENCODING.get(alarm.raw_severity, 0.0)
        correlated = 1.0 if is_correlated else 0.0
        threshold = alarm.threshold or 1.0
        deviation = min(1.0, abs(alarm.value - threshold) / max(abs(threshold), 1.0))

        return np.array([severity_score, correlated, time_norm, deviation, *one_hot], dtype=float)

    def score(self, alarm: RawAlarm, is_correlated: bool) -> float:
        features = self._extract_features(alarm, is_correlated, alarm.timestamp.hour)
        self._alarm_features[alarm.alarm_id] = features
        raw_score = float(np.dot(self.weights, features))
        return 1.0 / (1.0 + np.exp(-raw_score))

    def update(self, feedback: OperatorFeedback):
        features = self._alarm_features.get(feedback.alarm_id)
        if features is None:
            return

        reward = FEEDBACK_REWARDS.get(feedback.action, 0.0)
        prediction = float(np.dot(self.weights, features))
        error = reward - prediction
        self.weights += self.learning_rate * error * features

    def get_weights(self) -> list[float]:
        return self.weights.tolist()

    def set_weights(self, weights: list[float]):
        if len(weights) == N_FEATURES:
            self.weights = np.array(weights, dtype=float)


rl_ranker = RLRanker()

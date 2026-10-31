import pytest
import math
from backend.services.geometry import (
    calculate_angle_2d,
    calculate_joint_angles_from_landmarks,
    compute_summary_statistics,
    compute_symmetry_score,
    PoseLandmarkIndex
)


class TestGeometryAngles:
    def test_right_angle_90_degrees(self):
        # A=(0, 1), B=(0, 0), C=(1, 0) -> 90.0 degrees
        angle = calculate_angle_2d((0.0, 1.0), (0.0, 0.0), (1.0, 0.0))
        assert angle is not None
        assert pytest.approx(angle, 0.1) == 90.0

    def test_straight_line_180_degrees(self):
        # A=(-1, 0), B=(0, 0), C=(1, 0) -> 180.0 degrees
        angle = calculate_angle_2d((-1.0, 0.0), (0.0, 0.0), (1.0, 0.0))
        assert angle is not None
        assert pytest.approx(angle, 0.1) == 180.0

    def test_acute_45_degrees(self):
        # A=(1, 1), B=(0, 0), C=(1, 0) -> 45.0 degrees
        angle = calculate_angle_2d((1.0, 1.0), (0.0, 0.0), (1.0, 0.0))
        assert angle is not None
        assert pytest.approx(angle, 0.1) == 45.0

    def test_folded_back_0_degrees(self):
        # A=(1, 0), B=(0, 0), C=(1, 0) -> 0.0 degrees
        angle = calculate_angle_2d((1.0, 0.0), (0.0, 0.0), (1.0, 0.0))
        assert angle is not None
        assert pytest.approx(angle, 0.1) == 0.0

    def test_degenerate_zero_length_vector(self):
        # A=(0, 0), B=(0, 0), C=(1, 0) -> Coincident vertex and point A
        angle = calculate_angle_2d((0.0, 0.0), (0.0, 0.0), (1.0, 0.0))
        assert angle is None

    def test_invalid_and_infinite_values(self):
        assert calculate_angle_2d((float('nan'), 1.0), (0.0, 0.0), (1.0, 0.0)) is None
        assert calculate_angle_2d((float('inf'), 1.0), (0.0, 0.0), (1.0, 0.0)) is None
        assert calculate_angle_2d(None, (0.0, 0.0), (1.0, 0.0)) is None


class TestJointAngleExtraction:
    def test_joint_triplets_confidence_gating(self):
        # Create a synthetic landmark dictionary with 90 deg left elbow
        # Left shoulder = 11, Left elbow = 13, Left wrist = 15
        landmarks = {
            PoseLandmarkIndex.LEFT_SHOULDER: {"x": 0.5, "y": 0.2, "visibility": 0.9, "presence": 0.9},
            PoseLandmarkIndex.LEFT_ELBOW: {"x": 0.5, "y": 0.5, "visibility": 0.9, "presence": 0.9},
            PoseLandmarkIndex.LEFT_WRIST: {"x": 0.8, "y": 0.5, "visibility": 0.9, "presence": 0.9},
        }

        angles = calculate_joint_angles_from_landmarks(landmarks, confidence_threshold=0.5)
        assert angles["left_elbow"] is not None
        assert pytest.approx(angles["left_elbow"], 0.1) == 90.0
        # Right elbow has no landmarks -> None
        assert angles["right_elbow"] is None

    def test_rejection_of_low_confidence_landmark(self):
        # Wrist has low confidence 0.3 < threshold 0.5
        landmarks = {
            PoseLandmarkIndex.LEFT_SHOULDER: {"x": 0.5, "y": 0.2, "visibility": 0.9},
            PoseLandmarkIndex.LEFT_ELBOW: {"x": 0.5, "y": 0.5, "visibility": 0.8},
            PoseLandmarkIndex.LEFT_WRIST: {"x": 0.8, "y": 0.5, "visibility": 0.3},
        }
        angles = calculate_joint_angles_from_landmarks(landmarks, confidence_threshold=0.5)
        assert angles["left_elbow"] is None


class TestSummaryMetrics:
    def test_compute_summary_stats(self):
        data = [90.0, 100.0, 110.0]
        stats = compute_summary_statistics(data)
        assert stats["mean"] == 100.0
        assert stats["min"] == 90.0
        assert stats["max"] == 110.0
        assert stats["range_of_motion"] == 20.0
        assert stats["valid_frames_count"] == 3

    def test_compute_symmetry_score(self):
        # Equal -> 100%
        assert compute_symmetry_score(90.0, 90.0) == 100.0
        # 10% difference
        sym = compute_symmetry_score(90.0, 100.0)
        assert sym == 90.0
        # Missing
        assert compute_symmetry_score(None, 90.0) is None


import math
from typing import Optional, Tuple, Dict, Any
import numpy as np


class PoseLandmarkIndex:
    """Standard MediaPipe 33-landmark indices."""
    NOSE = 0
    LEFT_EYE_INNER = 1
    LEFT_EYE = 2
    LEFT_EYE_OUTER = 3
    RIGHT_EYE_INNER = 4
    RIGHT_EYE = 5
    RIGHT_EYE_OUTER = 6
    LEFT_EAR = 7
    RIGHT_EAR = 8
    MOUTH_LEFT = 9
    MOUTH_RIGHT = 10
    LEFT_SHOULDER = 11
    RIGHT_SHOULDER = 12
    LEFT_ELBOW = 13
    RIGHT_ELBOW = 14
    LEFT_WRIST = 15
    RIGHT_WRIST = 16
    LEFT_PINKY = 17
    RIGHT_PINKY = 18
    LEFT_INDEX = 19
    RIGHT_INDEX = 20
    LEFT_THUMB = 21
    RIGHT_THUMB = 22
    LEFT_HIP = 23
    RIGHT_HIP = 24
    LEFT_KNEE = 25
    RIGHT_KNEE = 26
    LEFT_ANKLE = 27
    RIGHT_ANKLE = 28
    LEFT_HEEL = 29
    RIGHT_HEEL = 30
    LEFT_FOOT_INDEX = 31
    RIGHT_FOOT_INDEX = 32


# Standard skeletal limb connections for visualization
POSE_CONNECTIONS = [
    # Torso
    (PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.RIGHT_SHOULDER),
    (PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.LEFT_HIP),
    (PoseLandmarkIndex.RIGHT_SHOULDER, PoseLandmarkIndex.RIGHT_HIP),
    (PoseLandmarkIndex.LEFT_HIP, PoseLandmarkIndex.RIGHT_HIP),
    # Left Arm
    (PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.LEFT_ELBOW),
    (PoseLandmarkIndex.LEFT_ELBOW, PoseLandmarkIndex.LEFT_WRIST),
    # Right Arm
    (PoseLandmarkIndex.RIGHT_SHOULDER, PoseLandmarkIndex.RIGHT_ELBOW),
    (PoseLandmarkIndex.RIGHT_ELBOW, PoseLandmarkIndex.RIGHT_WRIST),
    # Left Leg
    (PoseLandmarkIndex.LEFT_HIP, PoseLandmarkIndex.LEFT_KNEE),
    (PoseLandmarkIndex.LEFT_KNEE, PoseLandmarkIndex.LEFT_ANKLE),
    (PoseLandmarkIndex.LEFT_ANKLE, PoseLandmarkIndex.LEFT_HEEL),
    (PoseLandmarkIndex.LEFT_HEEL, PoseLandmarkIndex.LEFT_FOOT_INDEX),
    (PoseLandmarkIndex.LEFT_ANKLE, PoseLandmarkIndex.LEFT_FOOT_INDEX),
    # Right Leg
    (PoseLandmarkIndex.RIGHT_HIP, PoseLandmarkIndex.RIGHT_KNEE),
    (PoseLandmarkIndex.RIGHT_KNEE, PoseLandmarkIndex.RIGHT_ANKLE),
    (PoseLandmarkIndex.RIGHT_ANKLE, PoseLandmarkIndex.RIGHT_HEEL),
    (PoseLandmarkIndex.RIGHT_HEEL, PoseLandmarkIndex.RIGHT_FOOT_INDEX),
    (PoseLandmarkIndex.RIGHT_ANKLE, PoseLandmarkIndex.RIGHT_FOOT_INDEX),
]


def calculate_angle_2d(
    a: Tuple[float, float],
    b: Tuple[float, float],
    c: Tuple[float, float],
    min_vector_length: float = 1e-6
) -> Optional[float]:
    """
    Calculate the interior planar angle at vertex B formed by segments BA and BC.
    
    Formula:
        u = A - B
        v = C - B
        cos(theta) = (u . v) / (||u|| * ||v||)
        theta = arccos(clamp(cos(theta), -1.0, 1.0)) * (180 / pi)
        
    Args:
        a: (x, y) coordinates of first endpoint
        b: (x, y) coordinates of vertex
        c: (x, y) coordinates of second endpoint
        min_vector_length: threshold below which vectors are considered degenerate
        
    Returns:
        Angle in degrees [0.0, 180.0], or None if inputs are invalid or degenerate.
    """
    if None in (a, b, c):
        return None

    try:
        ax, ay = float(a[0]), float(a[1])
        bx, by = float(b[0]), float(b[1])
        cx, cy = float(c[0]), float(c[1])
    except (ValueError, TypeError, IndexError):
        return None

    # Check for NaN or infinite values
    if not (math.isfinite(ax) and math.isfinite(ay) and
            math.isfinite(bx) and math.isfinite(by) and
            math.isfinite(cx) and math.isfinite(cy)):
        return None

    # Vector u = A - B
    ux = ax - bx
    uy = ay - by

    # Vector v = C - B
    vx = cx - bx
    vy = cy - by

    # Compute Euclidean norms
    norm_u = math.hypot(ux, uy)
    norm_v = math.hypot(vx, vy)

    if norm_u < min_vector_length or norm_v < min_vector_length:
        return None

    # Dot product
    dot = ux * vx + uy * vy

    # Cosine of angle with strict numerical clamping to [-1.0, 1.0]
    cos_theta = dot / (norm_u * norm_v)
    cos_theta = max(-1.0, min(1.0, cos_theta))

    # Convert radians to degrees and round to 1 decimal place
    angle_rad = math.acos(cos_theta)
    angle_deg = math.degrees(angle_rad)
    return round(angle_deg, 1)


def calculate_joint_angles_from_landmarks(
    landmarks_dict: Dict[int, Dict[str, float]],
    confidence_threshold: float = 0.35
) -> Dict[str, Optional[float]]:
    """
    Calculates primary biomechanical joint angles from a map of detected landmark objects.
    
    Joints calculated:
    - left_elbow: Shoulder (11) - Elbow (13) - Wrist (15)
    - right_elbow: Shoulder (12) - Elbow (14) - Wrist (16)
    - left_knee: Hip (23) - Knee (25) - Ankle (27)
    - right_knee: Hip (24) - Knee (26) - Ankle (28)
    - left_shoulder: Hip (23) - Shoulder (11) - Elbow (13) (or vertical torso axis if hips are out of frame)
    - right_shoulder: Hip (24) - Shoulder (12) - Elbow (14) (or vertical torso axis if hips are out of frame)
    - left_hip: Shoulder (11) - Hip (23) - Knee (25)
    - right_hip: Shoulder (12) - Hip (24) - Knee (26)
    
    Safely rejects any joint where any required landmark is off-screen or has confidence < confidence_threshold.
    """
    def get_point_if_confident(idx: int) -> Optional[Tuple[float, float]]:
        lm = landmarks_dict.get(idx)
        if not lm:
            return None

        vis = lm.get("visibility")
        pres = lm.get("presence")
        # Combined confidence: must be present in the frame and unoccluded
        if vis is not None and pres is not None:
            score = min(vis, pres)
        elif vis is not None:
            score = vis
        elif pres is not None:
            score = pres
        else:
            score = 1.0

        if score < confidence_threshold:
            return None

        x, y = lm.get("x", 0.0), lm.get("y", 0.0)
        # Coordinate bounds verification (must not be off-screen)
        if x < -0.15 or x > 1.15 or y < -0.15 or y > 1.15:
            return None

        return (x, y)

    # Standard joint triplets
    triplets = [
        ("left_elbow", PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.LEFT_ELBOW, PoseLandmarkIndex.LEFT_WRIST),
        ("right_elbow", PoseLandmarkIndex.RIGHT_SHOULDER, PoseLandmarkIndex.RIGHT_ELBOW, PoseLandmarkIndex.RIGHT_WRIST),
        ("left_knee", PoseLandmarkIndex.LEFT_HIP, PoseLandmarkIndex.LEFT_KNEE, PoseLandmarkIndex.LEFT_ANKLE),
        ("right_knee", PoseLandmarkIndex.RIGHT_HIP, PoseLandmarkIndex.RIGHT_KNEE, PoseLandmarkIndex.RIGHT_ANKLE),
        ("left_hip", PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.LEFT_HIP, PoseLandmarkIndex.LEFT_KNEE),
        ("right_hip", PoseLandmarkIndex.RIGHT_SHOULDER, PoseLandmarkIndex.RIGHT_HIP, PoseLandmarkIndex.RIGHT_KNEE),
    ]

    angles: Dict[str, Optional[float]] = {}
    for name, idx_a, idx_b, idx_c in triplets:
        pt_a = get_point_if_confident(idx_a)
        pt_b = get_point_if_confident(idx_b)
        pt_c = get_point_if_confident(idx_c)
        if pt_a and pt_b and pt_c:
            angles[name] = calculate_angle_2d(pt_a, pt_b, pt_c)
        else:
            angles[name] = None

    # Shoulder angles with anatomical thorax fallback for upper-body framing
    pt_l_sh = get_point_if_confident(PoseLandmarkIndex.LEFT_SHOULDER)
    pt_r_sh = get_point_if_confident(PoseLandmarkIndex.RIGHT_SHOULDER)
    pt_l_el = get_point_if_confident(PoseLandmarkIndex.LEFT_ELBOW)
    pt_r_el = get_point_if_confident(PoseLandmarkIndex.RIGHT_ELBOW)
    pt_l_hip = get_point_if_confident(PoseLandmarkIndex.LEFT_HIP)
    pt_r_hip = get_point_if_confident(PoseLandmarkIndex.RIGHT_HIP)

    # Left Shoulder
    if pt_l_sh and pt_l_el:
        if pt_l_hip:
            angles["left_shoulder"] = calculate_angle_2d(pt_l_hip, pt_l_sh, pt_l_el)
        elif pt_r_sh:
            # Construct downward torso vector perpendicular to inter-shoulder axis
            wx, wy = pt_l_sh[0] - pt_r_sh[0], pt_l_sh[1] - pt_r_sh[1]
            mag = math.hypot(-wy, wx)
            if mag > 1e-6:
                dx, dy = -wy / mag, wx / mag
                pt_ref = (pt_l_sh[0] + dx * 0.3, pt_l_sh[1] + dy * 0.3)
                angles["left_shoulder"] = calculate_angle_2d(pt_ref, pt_l_sh, pt_l_el)
            else:
                angles["left_shoulder"] = None
        else:
            angles["left_shoulder"] = None
    else:
        angles["left_shoulder"] = None

    # Right Shoulder
    if pt_r_sh and pt_r_el:
        if pt_r_hip:
            angles["right_shoulder"] = calculate_angle_2d(pt_r_hip, pt_r_sh, pt_r_el)
        elif pt_l_sh:
            # Construct downward torso vector perpendicular to inter-shoulder axis
            wx, wy = pt_l_sh[0] - pt_r_sh[0], pt_l_sh[1] - pt_r_sh[1]
            mag = math.hypot(-wy, wx)
            if mag > 1e-6:
                dx, dy = -wy / mag, wx / mag
                pt_ref = (pt_r_sh[0] + dx * 0.3, pt_r_sh[1] + dy * 0.3)
                angles["right_shoulder"] = calculate_angle_2d(pt_ref, pt_r_sh, pt_r_el)
            else:
                angles["right_shoulder"] = None
        else:
            angles["right_shoulder"] = None
    else:
        angles["right_shoulder"] = None

    return angles


def compute_summary_statistics(values: list[float]) -> Dict[str, Any]:
    """Compute mean, min, max, std, range of motion (ROM) for a sequence of valid values."""
    valid = [v for v in values if v is not None and math.isfinite(v)]
    if not valid:
        return {
            "mean": None,
            "min": None,
            "max": None,
            "std": None,
            "range_of_motion": None,
            "valid_frames_count": 0
        }
    arr = np.array(valid, dtype=float)
    min_val = float(np.min(arr))
    max_val = float(np.max(arr))
    return {
        "mean": round(float(np.mean(arr)), 1),
        "min": round(min_val, 1),
        "max": round(max_val, 1),
        "std": round(float(np.std(arr)), 1),
        "range_of_motion": round(max_val - min_val, 1),
        "valid_frames_count": len(valid)
    }


def compute_symmetry_score(left_mean: Optional[float], right_mean: Optional[float]) -> Optional[float]:
    """
    Computes bilateral symmetry index between left and right limb kinematics.
    Symmetry Score (%) = 100 * (1.0 - |left - right| / max(left, right, 1.0))
    100% indicates perfect bilateral symmetry; lower numbers indicate asymmetric movement.
    """
    if left_mean is None or right_mean is None:
        return None
    denom = max(left_mean, right_mean, 1.0)
    diff = abs(left_mean - right_mean)
    symmetry = max(0.0, 100.0 * (1.0 - diff / denom))
    return round(symmetry, 1)


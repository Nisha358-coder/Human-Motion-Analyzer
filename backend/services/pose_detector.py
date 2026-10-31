import logging
import os
import urllib.request
from typing import Dict, Any, Optional, Tuple
import cv2
import numpy as np

import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision

from backend.config import MODELS_DIR, MODEL_URLS, DEFAULT_MODEL_NAME

logger = logging.getLogger(__name__)


class PoseDetectorService:
    """
    High-performance MediaPipe Pose Landmarker service.
    Encapsulates model lifecycle, automatic model downloading,
    frame conversion, and landmark extraction.
    """

    def __init__(self, model_name: str = DEFAULT_MODEL_NAME):
        self.model_name = model_name
        self.model_path = MODELS_DIR / f"pose_landmarker_{model_name}.task"
        self._detector: Optional[vision.PoseLandmarker] = None
        self._ensure_model_file()
        self._initialize_detector()

    def _ensure_model_file(self) -> None:
        """Download model bundle if not already cached locally."""
        if self.model_path.exists() and self.model_path.stat().st_size > 1000000:
            return

        url = MODEL_URLS.get(self.model_name, MODEL_URLS["lite"])
        logger.info(f"Downloading MediaPipe pose model from {url} to {self.model_path}...")
        MODELS_DIR.mkdir(parents=True, exist_ok=True)
        try:
            urllib.request.urlretrieve(url, str(self.model_path))
            logger.info("Pose model downloaded successfully.")
        except Exception as e:
            logger.error(f"Failed to download pose model: {e}")
            raise RuntimeError(f"Could not download pose model: {e}")

    def _initialize_detector(self) -> None:
        """Initialize the MediaPipe PoseLandmarker instance."""
        if not self.model_path.exists():
            raise FileNotFoundError(f"Pose model bundle not found at {self.model_path}")

        try:
            base_options = python.BaseOptions(model_asset_path=str(self.model_path))
            options = vision.PoseLandmarkerOptions(
                base_options=base_options,
                running_mode=vision.RunningMode.IMAGE,
                num_poses=1,
                min_pose_detection_confidence=0.5,
                min_pose_presence_confidence=0.5,
                min_tracking_confidence=0.5,
                output_segmentation_masks=False
            )
            self._detector = vision.PoseLandmarker.create_from_options(options)
            logger.info("MediaPipe PoseLandmarker initialized successfully.")
        except Exception as e:
            logger.error(f"Failed to initialize MediaPipe PoseLandmarker: {e}")
            self._detector = None
            raise

    def is_ready(self) -> bool:
        """Returns True if detector is initialized and ready."""
        return self._detector is not None

    def detect_landmarks(
        self,
        frame_bgr: np.ndarray
    ) -> Tuple[bool, Dict[int, Dict[str, float]], float, str]:
        """
        Processes a BGR OpenCV frame and extracts 33 pose landmarks.

        Returns:
            (person_detected, landmarks_dict, confidence_score, framing_mode)
            where:
              - landmarks_dict maps landmark index -> {x, y, z, visibility, presence, confidence}
              - confidence_score is the average confidence of the captured/present keypoints
              - framing_mode is 'full_body', 'upper_body', 'lower_body', or 'partial'
        """
        if not self.is_ready() or frame_bgr is None:
            return False, {}, 0.0, "none"

        try:
            # Convert BGR to RGB
            rgb_frame = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb_frame)

            detection_result = self._detector.detect(mp_image)

            if not detection_result.pose_landmarks or len(detection_result.pose_landmarks) == 0:
                return False, {}, 0.0, "none"

            first_pose = detection_result.pose_landmarks[0]
            landmarks_dict: Dict[int, Dict[str, float]] = {}

            # Primary keypoint groupings
            upper_indices = [11, 12, 13, 14, 15, 16]  # Shoulders, Elbows, Wrists
            lower_indices = [23, 24, 25, 26, 27, 28]  # Hips, Knees, Ankles

            upper_confs = []
            lower_confs = []

            for idx, lm in enumerate(first_pose):
                vis = getattr(lm, 'visibility', None)
                pres = getattr(lm, 'presence', None)
                vis_val = float(vis) if vis is not None else 1.0
                pres_val = float(pres) if pres is not None else 1.0

                # Coordinate in-bounds verification: off-screen points have 0 effective confidence
                is_in_bounds = (-0.1 <= lm.x <= 1.1) and (-0.1 <= lm.y <= 1.1)
                point_conf = min(vis_val, pres_val) if is_in_bounds else 0.0

                landmarks_dict[idx] = {
                    "x": float(lm.x),
                    "y": float(lm.y),
                    "z": float(lm.z) if lm.z is not None else 0.0,
                    "visibility": vis_val,
                    "presence": pres_val,
                    "confidence": round(point_conf, 2)
                }

                if idx in upper_indices:
                    upper_confs.append(point_conf)
                elif idx in lower_indices:
                    lower_confs.append(point_conf)

            mean_upper = float(np.mean(upper_confs)) if upper_confs else 0.0
            mean_lower = float(np.mean(lower_confs)) if lower_confs else 0.0

            # Determine framing mode based on anatomical landmark presence
            if mean_upper >= 0.35 and mean_lower >= 0.35:
                framing_mode = "full_body"
                avg_conf = (mean_upper + mean_lower) / 2.0
            elif mean_upper >= 0.35:
                framing_mode = "upper_body"
                avg_conf = mean_upper
            elif mean_lower >= 0.35:
                framing_mode = "lower_body"
                avg_conf = mean_lower
            else:
                framing_mode = "partial"
                avg_conf = max(mean_upper, mean_lower, 0.1)

            return True, landmarks_dict, round(avg_conf, 2), framing_mode

        except Exception as e:
            logger.warning(f"Error during pose inference: {e}")
            return False, {}, 0.0, "none"

    def close(self) -> None:
        """Release detector resources."""
        if self._detector:
            try:
                self._detector.close()
            except Exception:
                pass
            self._detector = None


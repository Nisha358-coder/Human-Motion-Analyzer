"""
Utility script to generate a synthetic test video for the Human Motion Analyzer.
Generates an MP4 video with a moving kinematic stick-figure performing a squat movement.
"""

import math
from pathlib import Path
import cv2
import numpy as np

OUTPUT_DIR = Path(__file__).resolve().parent.parent / "data"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
OUTPUT_FILE = OUTPUT_DIR / "sample_movement.mp4"

WIDTH, HEIGHT = 640, 480
FPS = 30
DURATION_SEC = 4
TOTAL_FRAMES = FPS * DURATION_SEC


def generate_squat_video():
    print(f"Generating synthetic motion video at: {OUTPUT_FILE}")
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(str(OUTPUT_FILE), fourcc, float(FPS), (WIDTH, HEIGHT))

    for frame_idx in range(TOTAL_FRAMES):
        # Create dark background
        frame = np.full((HEIGHT, WIDTH, 3), (15, 12, 10), dtype=np.uint8)

        # Oscillating squat factor: 0 (standing) to 1 (full squat)
        progress = frame_idx / TOTAL_FRAMES
        squat_factor = (math.sin(progress * 2 * math.pi * 2 - math.pi / 2) + 1) / 2

        # Anatomical reference coordinates
        head_y = int(120 + squat_factor * 80)
        hip_y = int(240 + squat_factor * 80)
        knee_y = int(340 + squat_factor * 40)
        ankle_y = 420

        center_x = WIDTH // 2

        # Draw Head
        cv2.circle(frame, (center_x, head_y), 24, (230, 230, 230), -1)

        # Draw Torso
        cv2.line(frame, (center_x, head_y + 24), (center_x, hip_y), (200, 200, 200), 8)

        # Draw Arms (elbows bending)
        shoulder_y = head_y + 40
        elbow_x_left = center_x - int(50 + squat_factor * 20)
        elbow_y_left = shoulder_y + 40
        wrist_x_left = center_x - 30
        wrist_y_left = shoulder_y + int(20 - squat_factor * 20)

        cv2.line(frame, (center_x, shoulder_y), (elbow_x_left, elbow_y_left), (240, 180, 50), 5)
        cv2.line(frame, (elbow_x_left, elbow_y_left), (wrist_x_left, wrist_y_left), (240, 180, 50), 5)

        # Draw Legs (Hips -> Knees -> Ankles)
        knee_x_left = center_x - int(40 + squat_factor * 30)
        knee_x_right = center_x + int(40 + squat_factor * 30)
        ankle_x_left = center_x - 40
        ankle_x_right = center_x + 40

        # Left Leg
        cv2.line(frame, (center_x, hip_y), (knee_x_left, knee_y), (80, 160, 240), 6)
        cv2.line(frame, (knee_x_left, knee_y), (ankle_x_left, ankle_y), (80, 160, 240), 6)

        # Right Leg
        cv2.line(frame, (center_x, hip_y), (knee_x_right, knee_y), (180, 100, 240), 6)
        cv2.line(frame, (knee_x_right, knee_y), (ankle_x_right, ankle_y), (180, 100, 240), 6)

        # Draw floor
        cv2.line(frame, (50, 425), (WIDTH - 50, 425), (60, 70, 80), 2)

        # HUD overlay
        cv2.putText(
            frame,
            f"SYNTHETIC SQUAT CADENCE | Frame {frame_idx + 1}/{TOTAL_FRAMES}",
            (25, 40),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5,
            (160, 175, 190),
            1,
            cv2.LINE_AA
        )

        out.write(frame)

    out.release()
    print(f"Generated sample video successfully: {OUTPUT_FILE} ({OUTPUT_FILE.stat().st_size} bytes)")


if __name__ == "__main__":
    generate_squat_video()


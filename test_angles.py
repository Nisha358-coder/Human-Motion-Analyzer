import cv2
import numpy as np
from backend.services.pose_detector import PoseDetectorService
from backend.services.geometry import calculate_joint_angles_from_landmarks

detector = PoseDetectorService()

cap = cv2.VideoCapture('data/uploads/bddc2bba-8bd_WIN_20261026_11_52_14_Pro.mp4')
print('Testing frame 60...')
cap.set(cv2.CAP_PROP_POS_FRAMES, 60)
ret, frame = cap.read()
if ret:
    has_person, lms, conf = detector.detect_landmarks(frame)
    angles = calculate_joint_angles_from_landmarks(lms, confidence_threshold=0.4)
    print('Current angles computed on frame 60:')
    for k, v in angles.items():
        print(f'  {k}: {v}')
cap.release()


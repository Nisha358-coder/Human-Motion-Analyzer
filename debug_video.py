import cv2
from backend.services.pose_detector import PoseDetectorService

video_path = 'data/uploads/bddc2bba-8bd_WIN_20261026_11_52_14_Pro.mp4'
cap = cv2.VideoCapture(video_path)
width = cap.get(cv2.CAP_PROP_FRAME_WIDTH)
height = cap.get(cv2.CAP_PROP_FRAME_HEIGHT)
fps = cap.get(cv2.CAP_PROP_FPS)
count = cap.get(cv2.CAP_PROP_FRAME_COUNT)
print(f"Video info: {width}x{height}, fps={fps}, count={count}")

detector = PoseDetectorService()

# Check frames 10, 30, 60, 100
for fnum in [10, 30, 60, 100]:
    cap.set(cv2.CAP_PROP_POS_FRAMES, fnum)
    ret, frame = cap.read()
    if ret:
        has_person, lms, conf = detector.detect_landmarks(frame)
        print(f"\n--- Frame {fnum}: has_person={has_person}, avg_conf={conf} ---")
        for idx in range(33):
            if idx in lms:
                lm = lms[idx]
                vis = lm.get('visibility')
                pres = lm.get('presence')
                print(f"  Landmark {idx:02d}: x={lm['x']:.3f}, y={lm['y']:.3f}, vis={vis}, pres={pres}")

cap.release()


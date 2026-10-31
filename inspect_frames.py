import cv2
from backend.services.pose_detector import PoseDetectorService

detector = PoseDetectorService()

for f in [0, 30, 60, 90, 120, 150, 180, 210, 240]:
    img = cv2.imread(f'debug_frame_{f}.jpg')
    has_person, lms, conf = detector.detect_landmarks(img)
    print(f"=== Frame {f} (has_person={has_person}, overall_conf={conf}) ===")
    if has_person:
        face_vis = [lms[i]['visibility'] for i in range(11)]
        upper_vis = [lms[i]['visibility'] for i in [11, 12, 13, 14, 15, 16]]
        lower_vis = [lms[i]['visibility'] for i in [23, 24, 25, 26, 27, 28]]
        print(f"  Face vis avg: {sum(face_vis)/len(face_vis):.2f}")
        print(f"  Upper limb vis avg: {sum(upper_vis)/len(upper_vis):.2f}")
        print(f"  Lower body vis avg: {sum(lower_vis)/len(lower_vis):.2f}")
        for i in [11, 12, 13, 14, 15, 16, 23, 24, 25, 26]:
            lm = lms[i]
            print(f"    [{i:02d}] y={lm['y']:.2f}, vis={lm['visibility']:.2f}, pres={lm['presence']:.2f}")


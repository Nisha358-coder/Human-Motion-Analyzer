import urllib.request
import os
import cv2
from backend.services.pose_detector import PoseDetectorService

url = 'https://raw.githubusercontent.com/google/mediapipe/master/mediapipe/examples/desktop/demo_data/runner.jpg'
if not os.path.exists('test_runner.jpg'):
    urllib.request.urlretrieve(url, 'test_runner.jpg')

img = cv2.imread('test_runner.jpg')
print('Image shape:', img.shape)
detector = PoseDetectorService()
has_person, lms, conf = detector.detect_landmarks(img)
print('Has person:', has_person, 'Conf:', conf)
for idx in range(33):
    if idx in lms:
        lm = lms[idx]
        print(f"Landmark {idx:02d}: x={lm['x']:.3f}, y={lm['y']:.3f}, vis={lm.get('visibility')}, pres={lm.get('presence')}")


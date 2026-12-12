import cv2,numpy as np
im=cv2.imread('/tmp/ex/bgfix.png')
m=np.zeros(im.shape[:2],np.uint8)
for x0,y0,x1,y1 in [(42,58,132,126),(155,62,240,112),(696,36,756,118)]:
    cv2.rectangle(m,(x0,y0),(x1,y1),255,-1)
r=cv2.inpaint(im,m,9,cv2.INPAINT_TELEA)
cv2.imwrite('/tmp/ex/bgfix2.png',r)

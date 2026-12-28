# Делает из присланной открытки (assets-src/cards/<язык>.mp4) ролик с бесшовной петлёй для сайта:
# хвост (последние 15 кадров) плавно переходит в кадры 90..104, за которыми идёт начало петли (кадр 105 = 3,5 с,
# LOOP_AT в src/shared/card-intro.js), там же опорный кадр. Запуск из корня: python3 assets-src/cards/make-loop.py en assets-src/cards
import cv2, numpy as np, subprocess, sys
l=sys.argv[1]; src=f'{sys.argv[2]}/{l}.mp4'; dst=f'src/assets/cards/{l}.mp4'
cap=cv2.VideoCapture(src); fr=[]
while True:
    ok,f=cap.read()
    if not ok: break
    fr.append(f.astype(np.float32))
S0,K=105,15                       # петля: кадры 105..конец; хвост плавно переходит в кадры 90..104, за которыми идёт 105
out=fr[:]; n=len(fr)
for j in range(K):
    a=(j+1)/(K+1); a=a*a*(3-2*a)  # S-кривая
    t=n-K+j
    out[t]=fr[t]*(1-a)+fr[S0-K+j]*a
h,w=fr[0].shape[:2]
p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','30','-i','-',
  '-c:v','libx264','-profile:v','main','-pix_fmt','yuv420p','-crf','26','-preset','slow',
  '-force_key_frames','3.5','-movflags','+faststart',dst],stdin=subprocess.PIPE)
for f in out: p.stdin.write(np.clip(f,0,255).astype(np.uint8).tobytes())
p.stdin.close(); p.wait(); print(l,n,'ok')

# Draws the pictures for the website: an evening lake and a white cup.
import numpy as np, cv2, math
from PIL import Image
rng=np.random.default_rng(11)
W,H=2000,1150; hor=720
def mix(a,b,t): return a+(b-a)*t[...,None]
C=lambda h: np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)
y=np.linspace(0,1,hor)
stops=[(0,'16224f'),(.30,'3f3f86'),(.52,'9a5a94'),(.72,'e6796f'),(.88,'ffb067'),(1,'ffdc92')]
sky=np.zeros((hor,3),np.float32)
for k in range(3): sky[:,k]=np.interp(y,[s[0] for s in stops],[C(s[1])[k] for s in stops])
img=np.repeat(sky[:,None,:],W,1)
yy,xx=np.mgrid[0:hor,0:W].astype(np.float32)
sx,sy=1290,655
d=np.hypot((xx-sx)/1.5,yy-sy); img+=np.exp(-(d/250)**2)[...,None]*np.array([70,52,20],np.float32)
def noise(w,h,sw,sh):
    n=np.zeros((h,w),np.float32); a=1
    for o in range(5):
        n+=a*cv2.resize(rng.random((max(2,int(sh*2**o)),max(2,int(sw*2**o)))).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC); a*=.52
    return (n-n.min())/(n.max()-n.min())
cl=np.clip((noise(W,hor,4,14)-.55)*3.2,0,1)*np.interp(y,[0,.15,.5,.85,1],[0,.35,.9,.7,.1])[:,None]
img=mix(img,np.repeat(np.stack([np.interp(y,[0,.5,1],[74,226,255]),np.interp(y,[0,.5,1],[70,124,206]),np.interp(y,[0,.5,1],[132,140,150])],1)[:,None,:],W,1).astype(np.float32),cl*.62)
for _ in range(130):
    x,yy0=rng.integers(0,W),int(rng.random()**1.8*250); b=rng.random()*.8+.2; cv2.circle(img,(int(x),yy0),1 if b<.8 else 2,(255*b+30,)*3,-1,cv2.LINE_AA)
def ridge(base,amp,rough,seed,peaks=()):
    r=np.random.default_rng(seed); n=2049; h=np.zeros(n); step=n-1; a=amp
    h[0],h[-1]=r.uniform(-.3,.3,2)*amp
    while step>1:
        m=step//2; h[m::step]=(h[0:-1:step]+h[step::step])/2+r.uniform(-1,1,len(h[m::step]))*a; a*=rough; step=m
    e=np.interp(np.arange(W),np.linspace(0,W,n),h)
    for px,ph,pw in peaks: e+=ph*np.maximum(0,1-np.abs(np.arange(W)-px)/pw)**1.25
    return base-e
layers=[(ridge(600,38,.52,3,[(420,190,420),(860,120,300),(1720,210,440),(1330,40,240)]),'a0688f','d98a86'),(ridge(655,30,.50,8,[(180,210,360),(1010,70,330),(1900,170,330)]),'5b4579','93608a'),(ridge(690,16,.55,21,[(0,120,420),(640,50,260),(1560,60,280),(2000,130,300)]),'2c2a55','4d3f6d'),(ridge(712,7,.6,33,[(320,34,240),(1180,16,200),(1820,40,220)]),'14183a','22254c')]
for top,dark,light in layers:
    dep=yy-top[None,:]; mask=np.clip(dep+.5,0,1); g=np.gradient(cv2.GaussianBlur(top.astype(np.float32)[None],(0,0),2)[0]); lit=np.clip(.5+g*.55*np.sign(sx-np.arange(W)),0,1)
    tex=noise(W,hor,60,30)*.35; t=np.clip(lit[None,:]*.75+tex-.1-dep/520,0,1)
    img=mix(img,mix(np.broadcast_to(C(dark),img.shape).copy(),np.broadcast_to(C(light),img.shape),t),mask)
low=layers[3][0]
r=np.random.default_rng(5)
for i in range(46):
    x=int(r.normal(520,120) if i<26 else r.normal(1640,90)); x=max(5,min(W-6,x)); yb=int(low[x]+r.uniform(3,max(5,hor-low[x]-3))); yb=min(hor-4,yb)
    glow=np.exp(-(((xx-x)**2+(yy-yb)**2)/34)); img+=glow[...,None]*np.array([255,196,110],np.float32)*.75; img[yb-1:yb+1,x-1:x+1]=(255,232,178)
lh=H-hor; ref=cv2.resize(img[::-1][:hor],(W,lh),interpolation=cv2.INTER_AREA) if False else img[::-1][:lh].copy()
ly,lx=np.mgrid[0:lh,0:W].astype(np.float32); p=ly/lh
wave=(noise(W,lh,40,90)-.5)*(6+70*p)+(noise(W,lh,120,200)-.5)*(4+30*p)
ref=cv2.remap(ref,lx+wave*.55,np.clip(ly+wave*.8,0,lh-1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
ref=cv2.GaussianBlur(ref,(0,0),1.4); ref=ref*(.86-.34*p[...,None])+C('121a40')*(.10+.26*p[...,None])
path=np.exp(-((lx-sx)/(60+190*p))**2)*np.clip((noise(W,lh,70,190)-.5)*5,0,1); ref+=path[...,None]*np.array([200,128,60],np.float32)*(1-.55*p[...,None])
img=np.vstack([img,ref]); img[hor-1:hor+1]=img[hor-1:hor+1]*.6
img+=rng.normal(0,2.2,img.shape[:2])[...,None]
Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save('site/img/lake.webp',quality=80,method=6)
Image.fromarray(np.clip(img,0,255).astype(np.uint8)).resize((1000,575),3).save('site/img/lake-small.webp',quality=78,method=6)

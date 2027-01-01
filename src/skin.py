import numpy as np,json,cv2,base64
from scipy.interpolate import RBFInterpolator
from scipy.spatial.transform import Rotation as Ro
C=json.load(open('cams.json'))
sst=lambda x:(lambda t:t*t*(3-2*t))(np.clip((x-.2)/2.1,0,1))
class Nose:
  def __init__(s,prof,hw,r=.17,xb=2.05,wp=.19):
    s.py,s.px=np.array(prof,float).T;s.hw=hw;s.r=r;s.xb=xb;s.wp=wp
  def P(s,kind,a,y):
    hw=s.hw(y);zc=hw-s.r
    fx=lambda z:(lambda x:x-s.wp*sst(x)*(z/.95)**2)(np.interp(y,s.py,s.px))
    if kind=='f':return np.array([fx(a),y,a])
    x1=fx(zc)
    if kind=='c':t=a*np.pi/2;return np.array([x1-s.r+s.r*np.cos(t)-.0,y,zc+s.r*np.sin(t)])
    return np.array([a,y,hw])
  def row(s,y,nf=26,nc=10,ns=8):
    hw=s.hw(y);zc=hw-s.r;x0=s.P('c',1,y)[0]
    return [s.P('f',z,y) for z in np.linspace(0,zc,nf)]+[s.P('c',t,y) for t in np.linspace(0,1,nc+1)[1:]]+[s.P('s',x,y) for x in np.linspace(x0,s.xb,ns+1)[1:]]
def proj(cam,X,flip=1):
  W,H=cam['size'];f=H/2/np.tan(np.radians(cam['fov'])/2);R=Ro.from_quat(cam['q']).as_matrix();q=(np.atleast_2d(X)*[1,1,flip]-cam['pos'])@R
  return np.stack([W/2-f*q[:,0]/q[:,2],H/2+f*q[:,1]/q[:,2]],1)
def build(name,cam,nose,marks,y0,y1,ny,out,flip=1,plate=None,box=None,scale=1,off=.014,gain=1.0,q=86,pre=None):
  A=np.array([nose.P(*m[0]) for m in marks]);U=np.array([m[1] for m in marks],float);p=proj(cam,A,flip);res=U-p
  print(name,'residual px',np.hypot(*res.T).round(0))
  key=lambda X:np.c_[X[:,0]*1.0,X[:,1]*1.2,X[:,2]]
  rb=RBFInterpolator(key(A),res,kernel='linear',smoothing=.0005)
  ys=np.linspace(y0,y1,ny);V=np.array([nose.row(y) for y in ys]);nx=V.shape[1];F=V.reshape(-1,3);uv=proj(cam,F,flip)+rb(key(F))
  im=cv2.imread(cam['img'])
  if pre:im=pre(im)
  if plate:
    m=np.zeros(im.shape[:2],np.uint8);[cv2.fillPoly(m,[np.int32(pp)],255) for pp in plate];im=cv2.inpaint(im,m,9,cv2.INPAINT_TELEA)
  x0,yy0=np.floor(uv.min(0)-4).astype(int);x1,yy1=np.ceil(uv.max(0)+4).astype(int);x0,yy0=max(x0,0),max(yy0,0);x1,yy1=min(x1,im.shape[1]),min(yy1,im.shape[0])
  cr=np.clip(im[yy0:yy1,x0:x1].astype(float)*gain,0,255).astype(np.uint8);cr=cv2.resize(cr,None,fx=scale,fy=scale,interpolation=cv2.INTER_CUBIC)
  dbg=im.copy()
  for a,b in zip(U,p):cv2.circle(dbg,tuple(int(v) for v in a),5,(0,255,0),-1)
  for r in uv.reshape(ny,nx,2)[::3]:cv2.polylines(dbg,[np.int32(r)],False,(255,0,255),1)
  for r in uv.reshape(ny,nx,2).transpose(1,0,2)[::3]:cv2.polylines(dbg,[np.int32(r)],False,(255,0,255),1)
  cv2.imwrite(f'dbg_{name}.png',dbg[max(0,yy0-60):yy1+60,max(0,x0-60):x1+60])
  e,b=cv2.imencode('.jpg',cr,[cv2.IMWRITE_JPEG_QUALITY,q])
  uv=(uv-[x0,yy0])/[x1-x0,yy1-yy0];uv[:,1]=1-uv[:,1]
  out[name]=dict(nx=nx,ny=ny,v=[round(float(t),4) for t in F.ravel()],uv=[round(float(t),4) for t in uv.ravel()],img=base64.b64encode(b.tobytes()).decode());print(name,cr.shape,len(b))

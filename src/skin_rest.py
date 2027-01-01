from skin import *
out=json.load(open('skins_amb.json')) if 0 else {}
tz=lambda y:1-(y-.95)*.085
amb=Nose([(.26,2.47),(.33,2.545),(.42,2.595),(.68,2.617),(.8,2.607),(.97,2.566),(1.04,2.49),(1.09,2.42)],lambda y:.95*tz(y)+.016,r=.13,xb=2.06)
exec(open('skin_amb.py').read().split("M=[")[1].join(["M=[",""]).split("build('amb'")[0])
build('amb',C['amb'],amb,M,.275,1.03,30,out,plate=[[(1160,870),(1235,848),(1312,828),(1312,930),(1180,966),(1162,950)]],q=90)
duty=Nose([(.25,2.45),(.37,2.56),(.5,2.595),(.68,2.602),(.8,2.598),(.97,2.566),(1.04,2.49),(1.09,2.42)],lambda y:.95*tz(y)+.006,r=.15,xb=2.07)
D=[(('f',0,.875),(524,665)),(('f',0,1.0),(524,649)),(('f',.50,.985),(612,654)),(('f',.50,.80),(602,680)),(('s',2.2,1.03),(709,647)),(('c',.9,.83),(695,679)),(('c',.2,.795),(655,682)),(('c',.2,1.0),(668,651)),(('f',0,.79),(524,690)),
(('f',0,.62),(524,715)),(('c',.35,.61),(676,717)),(('f',.35,.46),(592,750)),(('c',.25,.46),(662,750)),(('f',0,.28),(524,775)),(('f',.6,.28),(645,783)),(('c',.5,.28),(684,786)),(('s',2.08,.28),(701,788)),(('s',2.08,.62),(718,716)),(('s',2.08,.45),(706,756)),(('s',2.1,.9),(716,665))]
build('duty',C['duty'],duty,D,.28,1.03,24,out,flip=1,plate=[[(478,736),(546,740),(546,780),(478,776)]],scale=3,gain=1.25,q=88) if 0 else None
# 左側的照片：把座標翻成正的來算
c=dict(C['duty']);D2=[((k[0],k[1],k[2]),u) for k,u in D]
build('duty',c,duty,D2,.28,1.03,24,out,flip=-1 if False else 1,plate=[[(478,736),(546,740),(546,780),(478,776)]],scale=3,gain=1.25,q=88) if 0 else None
class NegNose(Nose):
  def P(s,*a):v=super().P(*a);return v*[1,1,-1]
dn=NegNose(list(zip(duty.py,duty.px)),duty.hw,r=.15,xb=2.07)
build('duty',C['duty'],dn,D,.28,1.03,24,out,plate=[[(478,736),(546,740),(546,780),(478,776)]],scale=3,gain=1.25,q=88)
fire=Nose([(.36,3.38),(.42,3.41),(.6,3.41),(.64,3.36),(.72,3.335),(1.02,3.325),(1.38,3.275)],lambda y:1.035 if y<.64 else 1.012,r=.11,xb=3.14,wp=.05)
F=[(('f',0,1.035),(888,741)),(('f',0,.925),(888,762)),(('f',0,.79),(888,782)),(('f',.47,1.06),(832,736)),(('f',.47,.925),(832,762)),(('f',.70,.72),(797,790)),(('c',.45,.72),(739,789)),(('c',.45,1.22),(740,690)),(('f',.72,1.08),(795,735)),(('f',.80,1.2),(770,700)),
(('f',0,.61),(886,795)),(('c',.45,.635),(727,798)),(('c',.45,.365),(733,848)),(('f',0,.365),(886,837)),(('f',.45,.365),(810,850)),(('f',.80,.5),(769,824)),(('f',.48,.5),(833,820)),(('f',0,1.37),(868,656)),(('f',.6,1.34),(790,645)),(('c',.4,1.36),(738,628)),(('f',.50,1.15),(808,717)),
(('s',3.14,.7),(722,790)),(('s',3.14,1.22),(722,690)),(('s',3.14,.38),(722,840))]
def clean(im):
  im=im.copy();n=np.random.default_rng(1)
  def fill(x0,y0,x1,y1,col):
    p=np.zeros_like(im,float);p[:]=im;p[y0:y1,x0:x1]=col;m=np.zeros(im.shape[:2],np.float32);m[y0:y1,x0:x1]=1;m=cv2.GaussianBlur(m,(0,0),1.5)[...,None];im[:]=np.clip(im*(1-m)+p*m,0,255)
  rows=np.array([np.median(im[min(y+6,856),796:804],0) for y in range(794,849)])[:,None,:];fill(848,794,924,849,np.repeat(rows,76,1))
  top=np.median(im[657:663,820:940].reshape(-1,3),0);bot=np.median(im[733:737,800:822].reshape(-1,3),0);t=np.linspace(0,1,66)[:,None,None];fill(792,667,974,733,np.repeat(top*(1-t*.5)+bot*t*.5,182,1));return im
build('fire',C['fire'],fire,F,.37,1.355,30,out,scale=2.5,q=88,pre=clean)
# 輪框：把照片裡的橢圓拉成正圓
W={}
for k,f,c0,a,b in(('steel','/tmp/v4/14e64ead.png',(790,911),(74,-36),(0,104)),('spoke','/tmp/v4/w10.33.png',(221,546),(88,25),(0,95)),('hub','/tmp/v4/8d5cfc5d.png',(610,832),(27.5,3),(0,48))):
  im=cv2.imread(f);S=256;h=S/2;g=1.03;A=np.float32([[a[0]*g/h,b[0]*g/h,c0[0]-a[0]*g-b[0]*g],[a[1]*g/h,b[1]*g/h,c0[1]-a[1]*g-b[1]*g]])
  t=cv2.warpAffine(im,A,(S,S),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP).astype(float)
  if k=='spoke':t=t.mean(2,keepdims=True).repeat(3,2)*1.75-25
  if k=='steel':t=t*1.3;t[:,128:]=t[:,:128][:,::-1]
  t=np.clip(t,0,255).astype(np.uint8);cv2.imwrite(f'wheel_{k}.png',t);W[k]=base64.b64encode(cv2.imencode('.jpg',t,[cv2.IMWRITE_JPEG_QUALITY,88])[1].tobytes()).decode()
def quad(f,q,w,h,name,gain=1,clean=None):
  im=cv2.imread(f)
  if clean:m=np.zeros(im.shape[:2],np.uint8);cv2.fillPoly(m,[np.int32(clean)],255);im=cv2.inpaint(im,m,7,cv2.INPAINT_TELEA)
  t=cv2.warpPerspective(im,cv2.getPerspectiveTransform(np.float32(q),np.float32([[0,0],[w,0],[w,h],[0,h]])),(w,h),flags=cv2.INTER_CUBIC);t=t.astype(float)*gain;t=t*.45+t.mean(2,keepdims=True)*.55 if name in('gside','gdoor') else t;t=np.clip(t,0,255).astype(np.uint8);cv2.imwrite(f'g_{name}.png',t);W[name]=base64.b64encode(cv2.imencode('.jpg',t,[cv2.IMWRITE_JPEG_QUALITY,86])[1].tobytes()).decode()
quad('/tmp/v4/3025fe7f.png',[(556,230),(938,263),(1121,414),(616,414)],512,256,'gamb',1,[(556,226),(672,226),(672,250),(556,250)])
quad('/tmp/v4/8d5cfc5d.png',[(737,499),(942,530),(966,640),(752,622)],512,240,'gfire')
quad('/tmp/v4/29a4ac69.png',[(697,852),(1085,864),(1085,990),(694,1002)],512,140,'gside',.62)
quad('/tmp/v4/29a4ac69.png',[(1113,866),(1236,872),(1250,972),(1122,988)],256,140,'gdoor',.62)
out['wheel']=W;json.dump(out,open('skins.json','w'));import os;print(os.path.getsize('skins.json'))

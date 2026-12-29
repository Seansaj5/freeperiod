"""snap.py TAG PORT QUALITY name:road:s:clock:cam ...   cam: C chase, L left, R right, B back, H 16 m up, A 140 m up, AL/AR aerial sideways, T straight down from 900 m"""
import json,subprocess,sys,os
S=os.environ['WORK'].rstrip('/')+'/' # a folder for the work in between, see README.md
tag,port,q=sys.argv[1:4]; spots=[a.split(':') for a in sys.argv[4:]]
CAM={'C':[[-0.2,2.6,-7.5],[0,1.4,14],62],'L':[[0,2.6,0],[30,2.4,14],66],'R':[[0,2.6,0],[-30,2.4,14],66],'B':[[0,3,6],[0,2,-30],62],'H':[[14,16,-26],[-2,3,40],60],'A':[[0,140,-60],[0,20,400],62],'AL':[[0,120,0],[400,10,120],62],'AR':[[0,120,0],[-400,10,120],62],'T':[[0,900,0],[0,0,1],62]}
def job(k,part):
    js='''if(!window.__cc)return 'no start';const C=__cc,w=ms=>new Promise(r=>setTimeout(r,ms));window.__err=[];window.__log=[];addEventListener('error',e=>__err.push(e.message));const L=%s;C.save.settings.vol=0;C.setCar('r8');C.save.settings.cam=0;C.startSolo();await w(300);Object.defineProperty(C.sim,'noHit',{get:()=>true,set(){}});document.body.classList.add('clean');
(async()=>{let hs=900,hd=1.8;(function f(){C.sim.ghost=0;C.sim.v=0;C.sim.s=hs;C.sim.d=hd;C.sim.yaw=0;requestAnimationFrame(f);})();await w(2500);for(const [n,road,s,clock,[e,t,fov]] of L){hs=+s;C.at(road,+s,1,0,+clock);hd=C.sim.d;C.camMode=0;window.__cam=(cam,car,T)=>{car.updateMatrixWorld(true);cam.clearViewOffset();cam.position.set(...e).applyMatrix4(car.matrixWorld);cam.fov=fov;cam.updateProjectionMatrix();cam.lookAt(new T.Vector3(...t).applyMatrix4(car.matrixWorld));cam.updateMatrixWorld(true);};await w(3000);const c=await C.cost();__log.push(n+' '+C.info().zone+' fps'+C.info().fps+' calls'+c.calls+' tris'+c.tris);window.__p=n;await w(450);window.__p='';}window.__done=1;})();return 'go';'''%json.dumps([[n,r,s,c,CAM[v]] for n,r,s,c,v in part])
    st=[{"at":60,"until":"(window.__cc&&__cc.mode==='menu')||performance.now()>14000","js":js}]+[{"at":5,"until":"window.__p==='%s'||performance.now()>56000"%p[0],"win":p[0]} for p in part]+[{"at":5,"until":"window.__done||performance.now()>57000","js":"return JSON.stringify([[...new Set(window.__err.concat(window.__early||[]))].slice(0,5),window.__log],null,1)"}]
    f=S+'hz/.%s-%s.json'%(tag,k); json.dump(st,open(f,'w')); os.makedirs(S+'hz/'+tag,exist_ok=True)
    return subprocess.Popen([S+'wk/shot','http://127.0.0.1:%s/games/close-call/?q=%s'%(port,q),'1500x844',S+'hz/'+tag,f],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
subprocess.Popen(['caffeinate','-u','-d','-t','80'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
parts=[spots[i:i+8] for i in range(0,len(spots),8)]
for g in range(0,len(parts),3):
    for j in [job(g+i,p) for i,p in enumerate(parts[g:g+3])]: print('\n'.join(l[:1500] for l in j.communicate(timeout=100)[0].splitlines() if not l.startswith('win') and l!='js: go'))

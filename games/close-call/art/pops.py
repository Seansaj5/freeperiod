"""Exhaust pops: the crack of the recordings already in the game (all CC0), with the body, the pipe's ring and the tail they lack.

    for f in pop_a pop_b pop_c pop_d boom; do afconvert -f WAVE -d LEI16@44100 -c 1 sfx/$f.mp3 WAVS/$f.wav; done
    PYTHON art/pops.py WAVS sfx          # any Python with numpy, for example the one inside Blender
"""
import wave,numpy as np,sys
D=sys.argv[1]; SR=44100; OUT=24000; rng=np.random.default_rng(7)
def rd(n):
    w=wave.open(D+'/%s.wav'%n); return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768
def onset(x):  # cut off everything before the bang
    e=np.abs(x); i=np.argmax(e>e.max()*.18); return x[max(0,i-20):]
def speed(x,r): return np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x)
def band(x,lo,hi,soft=.25):
    X=np.fft.rfft(x,len(x)*2); f=np.fft.rfftfreq(len(x)*2,1/SR)+1e-6; g=1/(1+(lo/f)**4)/(1+(f/hi)**4); return np.fft.irfft(X*g)[:len(x)]
def put(y,x,g,at=0.0):
    i=int(at*SR); n=min(len(x),len(y)-i); y[i:i+n]+=x[:n]*g
def make(kind,seed):
    r=np.random.default_rng(seed); L={'bang':.62,'snap':.30,'crack':.13}[kind]; n=int(L*SR); y=np.zeros(n); t=np.arange(n)/SR
    pops=[onset(rd(k)) for k in('pop_a','pop_b','pop_c','pop_d')]; boom=onset(rd('boom')); p=lambda:pops[r.integers(4)]
    f0={'bang':r.uniform(62,78),'snap':r.uniform(88,118),'crack':r.uniform(150,210)}[kind]
    # the pressure wave leaving the pipe: a steep front, a longer pull behind it
    d={'bang':.0075,'snap':.0045,'crack':.0022}[kind]; pulse=np.where(t<d,1-2.0*t/d,-np.exp(-(t-d)/(d*1.6))*.9)*np.minimum(1,t/.00025); pulse*=np.exp(-t/(d*4))
    put(y,band(pulse,25,9000),{'bang':.95,'snap':.8,'crack':.6}[kind])
    put(y,speed(p(),r.uniform(.72,.9) if kind=='bang' else r.uniform(.9,1.2) if kind=='snap' else r.uniform(1.25,1.6)),{'bang':.75,'snap':.85,'crack':.8}[kind])
    if kind!='crack': put(y,speed(p(),r.uniform(1.0,1.35)),.45,r.uniform(.006,.016))      # it never burns all at once
    # body: a falling thump, and the pipe ringing
    a={'bang':.95,'snap':.45,'crack':.12}[kind]; ph=2*np.pi*np.cumsum(f0*(1+1.3*np.exp(-t/.018)))/SR; y+=a*np.sin(ph)*np.exp(-t/{'bang':.085,'snap':.04,'crack':.02}[kind])*np.minimum(1,t/.0015)
    for q,g in((2.9,.20),(5.1,.13),(8.3,.08)): y+=g*np.sin(2*np.pi*f0*q*r.uniform(.96,1.04)*t+r.uniform(0,6))*np.exp(-t/r.uniform(.018,.04))*{'bang':1,'snap':1,'crack':.7}[kind]
    if kind=='bang':
        put(y,speed(boom,r.uniform(1.15,1.45)),.55,.002)
        tail=band(rng.standard_normal(n),180,1500)*np.exp(-t/.13)*np.minimum(1,t/.02); y+=tail*.22
        for at,g in((.071,.16),(.113,.11),(.168,.07)): put(y,band(y.copy(),200,1600),g,at*r.uniform(.9,1.1))   # walls answer
    elif kind=='snap': y+=band(rng.standard_normal(n),500,4200)*np.exp(-t/.022)*.28
    y=np.tanh(y*{'bang':1.9,'snap':1.7,'crack':1.5}[kind])                                   # as loud as air and microphones get
    y*=np.minimum(1,(L-t)/.03); y-=y.mean(); y=band(y,28,11000); y=y/np.abs(y).max()*.92
    z=np.interp(np.arange(0,n,SR/OUT),np.arange(n),y); return (z*32767).astype(np.int16)
out=sys.argv[2]; tot=0
for kind,m in(('bang',4),('snap',6),('crack',5)):
    for i in range(m):
        z=make(kind,100*len(kind)+i); w=wave.open('%s/%s_%s.wav'%(out,kind,'abcdefgh'[i]),'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(OUT); w.writeframes(z.tobytes()); w.close(); tot+=len(z)*2
print('bytes',tot)

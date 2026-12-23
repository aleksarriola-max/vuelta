"""Everything you hear is made here: felt chords, plucked thread, a soft pull."""
import numpy as np, wave
SR=48000
def env(n,a,r): 
    e=np.ones(n); a=int(a*SR); r=int(r*SR); e[:a]=np.linspace(0,1,a)**2; e[-r:]*=np.linspace(1,0,r)**2; return e
class Mix:
    def __init__(s,d): s.x=np.zeros((int(d*SR)+SR,2))
    def add(s,t,y,g=1,pan=0): 
        i=int(t*SR); n=min(len(y),len(s.x)-i)
        s.x[i:i+n,0]+=y[:n]*g*(1-pan)**.5; s.x[i:i+n,1]+=y[:n]*g*(1+pan)**.5
def tone(f,d,kind="pad"):
    t=np.arange(int(d*SR))/SR
    if kind=="pad":
        y=sum(np.sin(2*np.pi*f*k*(1+dt)*t+k)*a for k,a in ((1,1),(2,.22),(3,.08)) for dt in (-.0016,.0013)); return y*env(len(t),min(1.6,d/3),min(2.2,d/2))/2.6
    y=np.sin(2*np.pi*f*t)+.45*np.sin(2*np.pi*2*f*t)*np.exp(-t*6)+.2*np.sin(2*np.pi*3.01*f*t)*np.exp(-t*11); return y*np.exp(-t*3.6)*np.minimum(1,t*300)
rng=np.random.default_rng(4)
def brush(d,lo,hi):
    n=int(d*SR); w=np.fft.rfft(rng.normal(size=n)); f=np.fft.rfftfreq(n,1/SR); w*=np.exp(-((f-(lo+hi)/2)/((hi-lo)/2))**2); y=np.fft.irfft(w,n); return y/np.abs(y).max()*np.hanning(n)
N={k:261.63*2**(v/12) for k,v in dict(C3=-12,D3=-10,E3=-8,F3=-7,G3=-5,A3=-3,C4=0,D4=2,E4=4,G4=7,A4=9,C5=12,D5=14,E5=16,G5=19).items()}
def make(starts,total,sew,path):
    m=Mix(total)
    prog=[("A3","C4","E4"),("F3","A3","C4"),("C3","G3","E4"),("G3","D4","G4")]
    t=0;i=0
    end=starts["stop"]
    while t<total-3:
        d=6.5
        quiet=sew-0.6<t<sew+3.5
        for j,n in enumerate(prog[i%4]): m.add(t,tone(N[n],d+1.5),.045 if quiet else .062,(-.3,0,.3)[j])
        m.add(t,tone(N[prog[i%4][0]]/2,d+1),.07); t+=d; i+=1
    for k,tt in starts["plucks"]: m.add(tt,tone(N[k],1.8,"pluck"),.13,rng.uniform(-.3,.3))
    for tt in starts["open"]: m.add(tt,brush(.7,120,900),.13); m.add(tt,tone(N["C3"]*.75,1.6,"pluck"),.17)
    # needle: pull of thread, then a note for each half stitch
    seq=["G4","A4","C5","D5","E5","G5"]
    for j,n in enumerate(seq):
        tt=sew+.2+j*.52; m.add(tt,brush(.42,1800,5200),.055,(-1)**j*.25); m.add(tt+.22,tone(N[n],2.4,"pluck"),.17,(-1)**j*.2)
    m.add(sew+3.45,sum(tone(N[k],4,"pluck") for k in("C4","E4","G4","C5")),.10)
    x=m.x[:int(total*SR)]; d=int(.23*SR); 
    for g in (.28,.13,.06): x[d:]+=x[:-d]*g*.6; d=int(d*1.7)
    x*=np.minimum(1,np.minimum(np.arange(len(x))/SR/.8,(len(x)-np.arange(len(x)))/SR/2.2))[:,None]
    x=np.tanh(x*2.6)*.8
    w=wave.open(path,"wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype("<i2").tobytes()); print("peak",np.abs(x).max(),"rms",20*np.log10(np.sqrt((x**2).mean())))

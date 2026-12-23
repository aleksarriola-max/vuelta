import json,subprocess,os,sys,glob
sys.path.insert(0,"./film-tmp"); import sound
D="./film-tmp/s"; os.makedirs(D,exist_ok=True)
t=json.load(open("./film-tmp/take.json")); fr=t["frames"]; m={k:v-fr[0][0] for k,v in t["marks"].items()}; T=[f[0]-fr[0][0] for f in fr]
ENC=["-r","30","-c:v","libx264","-crf","17","-preset","medium","-pix_fmt","yuv420p","-video_track_timescale","30000","-an"]
def run(name,args,dur):
    tmp=f"{D}/tmp_{name}.mp4"; subprocess.run(["ffmpeg","-loglevel","error","-y",*args,"-t",f"{dur:.3f}",*ENC,tmp],check=True); os.replace(tmp,f"{D}/{name}.mp4")
def app(name,a,b,cap,speed=1):
    # exact 30 fps list: the last frame seen at each instant
    n=round((b-a)/speed*30); out=[]; i=0
    for k in range(n):
        at=a+k/30*speed
        while i+1<len(T) and T[i+1]<=at: i+=1
        out.append(fr[i][1])
    lst=f"{D}/{name}.txt"; open(lst,"w").write("".join(f"file '{f}'\nduration {1/30:.6f}\n" for f in out))
    run(name,["-f","concat","-safe","0","-i",lst,"-i",f"./film-tmp/{cap}.png","-filter_complex","[0]fps=30,scale=1920:960:flags=lanczos,pad=1920:1080:0:0:0x0c2a26[v];[1]format=rgba[c];[v][c]overlay=0:0"],n/30); return n/30
C="./frames/close/suture_%03d.png"
L=[]
def add(name,d): L.append((name,d))
# 1 the open cut
run("a",["-loop","1","-framerate","30","-i",C%8,"-loop","1","-i","./film-tmp/cap_a1.png","-loop","1","-i","./film-tmp/cap_a2.png","-filter_complex","[0]scale=3840:2160:flags=lanczos,zoompan=z='1+0.07*on/150':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=30,fade=in:0:20[v];[1]format=rgba,fade=in:st=0.5:d=0.4:alpha=1,fade=out:st=2.3:d=0.3:alpha=1[x];[2]format=rgba,fade=in:st=2.6:d=0.4:alpha=1[y];[v][x]overlay=shortest=1[w];[w][y]overlay=shortest=1"],5.0); add("a",5.0)
add("b",app("b",0.4,5.8,"cap_b")); add("c",app("c",m["ask"]+.05,m["speak1"]-.2,"cap_c"))
add("d",app("d",m["speak1"],m["read1"]-.1,"cap_d")); add("e",app("e",m["read1"]-.1,m["open"]+3.3,"cap_e"))
add("f",app("f",m["again"],m["again"]+6.3,"cap_f")); add("g",app("g",m["ask2"]+.05,m["speak2"]-.1,"cap_g"))
add("h",app("h",m["speak2"],m["read2"],"cap_h"))
seq=[f for f in range(33,59)]; lst=f"{D}/i.txt"; open(lst,"w").write("".join(f"file '{C%f}'\nduration {4/30:.6f}\n" for f in seq)+f"file '{C%58}'\nduration 2\nfile '{C%58}'\n")
run("i",["-f","concat","-safe","0","-i",lst,"-vf","fps=30,scale=1920:1080:flags=lanczos"],26*4/30+1.7); add("i",26*4/30+1.7)
add("j",app("j",m["sew"]+2.4,m["shift"]-1.1,"cap_j"))
run("k",["-framerate","30","-loop","1","-i","./film-tmp/stat.png","-vf","format=yuv420p"],7.5); add("k",7.5)
add("l",app("l",m["shift"]+.6,m["end"]-.2,"cap_l",3.9))
run("m",["-stream_loop","3","-i","./public/felt/hero.mp4","-framerate","30","-loop","1","-i","./film-tmp/end.png","-filter_complex","color=0x0a2521:s=1920x1080:r=30[bg];[0]fps=30,scale=1920:-2:flags=lanczos[h];[bg][h]overlay=0:270[v];[1]format=rgba[c];[v][c]overlay=0:0:shortest=0,fade=out:st=6.1:d=0.9"],7.0); add("m",7.0)
st={};x=0
for n,d in L: st[n]=x; x+=d
print({k:round(v,1) for k,v in st.items()},round(x,1))
pl=[("E4",.6),("C4",2.7),("G4",st["b"]+.1),("A4",st["c"]+.1),("E4",st["d"]+.1),("C5",st["f"]+.1),("A4",st["g"]+.1),("G4",st["h"]+.1),("C5",st["j"]+.1),("A3",st["k"]+.2),("C4",st["k"]+.9),("E4",st["k"]+1.6),("G4",st["l"]+.1),("C4",st["m"]+.1),("G4",st["m"]+.5),("E5",st["m"]+.9)]
sound.make({"stop":st["m"]+3,"plucks":pl,"open":[.1,st["e"]+m["open"]-m["read1"]-1.4]},x,st["i"],"./film-tmp/s.wav")
open(f"{D}/all.txt","w").write("".join(f"file '{D}/{n}.mp4'\n" for n,_ in L))
subprocess.run(["ffmpeg","-loglevel","error","-y","-f","concat","-safe","0","-i",f"{D}/all.txt","-i","./film-tmp/s.wav","-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","160k","-shortest","-movflags","+faststart","./film-tmp/vuelta.mp4"],check=True)

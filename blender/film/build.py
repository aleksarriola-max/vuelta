import json,subprocess,os,sys
sys.path.insert(0,"./film-tmp"); import sound
R=os.path.abspath("./film-tmp"); D=R+"/s"; os.makedirs(D,exist_ok=True)
t=json.load(open(R+"/take.json")); fr=t["frames"]; m={k:v-fr[0][0] for k,v in t["marks"].items()}; T=[f[0]-fr[0][0] for f in fr]
ENC=["-r","30","-c:v","libx264","-crf","17","-preset","veryfast","-pix_fmt","yuv420p","-video_track_timescale","30000","-an"]
def run(name,args,dur):
    tmp=f"{D}/tmp_{name}.mp4"; subprocess.run(["ffmpeg","-loglevel","error","-y",*args,"-t",f"{dur:.3f}",*ENC,tmp],check=True); os.replace(tmp,f"{D}/{name}.mp4")
def app(name,a,b,cap,speed=1,crop=""):
    n=round((b-a)/speed*30); out=[]; i=0
    for k in range(n):
        at=a+k/30*speed
        while i+1<len(T) and T[i+1]<=at: i+=1
        out.append(fr[i][1])
    lst=f"{D}/{name}.txt"; open(lst,"w").write("".join(f"file '{os.path.abspath(f)}'\nduration {1/30:.6f}\n" for f in out))
    run(name,["-f","concat","-safe","0","-i",lst,"-i",f"{R}/cap_{cap}.png","-filter_complex",f"[0]fps=30,{crop}scale=1920:960:flags=lanczos,pad=1920:1080:0:0:0xf5f5f7[v];[1]format=rgba[c];[v][c]overlay=0:0"],n/30); return n/30
H="./public/felt/tonight-home.mp4"; L=[]
def add(n,d): L.append((n,d))
# the house fills the screen, before the first word and after the right one
FULL="scale=1920:1200:flags=lanczos,crop=1920:1080:0:60,fps=30"
run("a",["-stream_loop","4","-i",H,"-loop","1","-i",R+"/cap_a1.png","-loop","1","-i",R+"/cap_a2.png","-filter_complex",f"[0]{FULL},fade=in:st=0:d=0.8[v];[1]format=rgba,fade=in:st=0.6:d=0.4:alpha=1,fade=out:st=2.6:d=0.3:alpha=1[x];[2]format=rgba,fade=in:st=3:d=0.4:alpha=1[y];[v][x]overlay[w];[w][y]overlay"],5.2); add("a",5.2)
add("b",app("b",m["home"]+.1,m["wrong"]-.1,"b"))
add("c",app("c",m["wrong"]-.1,m["again"]-.2,"c",1.1))
add("d",app("d",m["again"]-.2,m["ask"]+.6,"d",1.1))
add("r",app("r",m["right"]-.3,m["lit"],"r",1.45))
# Her first explanation is a Hedra clip on the live site and the puppet here, so the film starts at the question.
add("e",app("e",m["q1"]+.5,m["speak1"]-.2,"e",.9))
add("f",app("f",m["speak1"]-.2,m["open"]-.1,"f",1.15))
add("g",app("g",m["open"]-.1,m["other"]-.95,"g",1.1))
add("h",app("h",m["other"],m["sew"]-.1,"h",1.8))
add("j",app("j",m["sew"]-.1,m["sewn"],"j"))
add("l",app("l",m["shift"]+2,m["shift"]+30,"l",3.2))
add("n",app("n",m["call"]-.5,m["end"]-.6,"n",1,"crop=1500:750:210:0,"))
run("k",["-framerate","30","-loop","1","-i",R+"/stat.png","-vf","format=yuv420p"],7); add("k",7)
run("m",["-stream_loop","6","-i",H,"-framerate","30","-loop","1","-i",R+"/end.png","-filter_complex","color=0x132636:s=1920x1080:r=30[bg];[0]fps=30,scale=1240:-2:flags=lanczos[h];[bg][h]overlay=340:300:shortest=1[v];[1]format=rgba[c];[v][c]overlay=0:0:shortest=0,fade=out:st=5.6:d=0.9"],6.5); add("m",6.5)
st={};x=0
for n,d in L: st[n]=x; x+=d
print({k:round(v,1) for k,v in st.items()},round(x,1))
pl=[("E4",.4),("C4",2.6)]+[(n,st[k]+.1) for k,n in (("b","G4"),("c","A3"),("d","A4"),("r","E5"),("e","G4"),("f","A4"),("g","E4"),("h","C5"),("j","G4"),("l","C5"),("n","A3"))]+[("A3",st["k"]+.2),("C4",st["k"]+.9),("E4",st["k"]+1.6),("C4",st["m"]+.1),("G4",st["m"]+.5),("E5",st["m"]+.9)]
sound.make({"stop":st["m"]+3,"plucks":pl,"open":[.1,st["c"]+1.4,st["g"]+.4]},x,st["r"]+1.2,D+"/s.wav")
open(f"{D}/all.txt","w").write("".join(f"file '{D}/{n}.mp4'\n" for n,_ in L))
subprocess.run(["ffmpeg","-loglevel","error","-y","-f","concat","-safe","0","-i",f"{D}/all.txt","-i",D+"/s.wav","-map","0:v","-map","1:a","-c:v","libx264","-crf","25","-preset","veryfast","-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-shortest","-movflags","+faststart",R+"/vuelta.mp4"],check=True)
json.dump(st,open(R+"/st.json","w"))

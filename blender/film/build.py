import json,subprocess,os,sys
sys.path.insert(0,"./film-tmp"); import sound
R="./film-tmp"; D=R+"/s"; os.makedirs(D,exist_ok=True)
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
    lst=f"{D}/{name}.txt"; open(lst,"w").write("".join(f"file '{f}'\nduration {1/30:.6f}\n" for f in out))
    run(name,["-f","concat","-safe","0","-i",lst,"-i",f"{R}/cap_{cap}.png","-filter_complex",f"[0]fps=30,{crop}scale=1920:960:flags=lanczos,pad=1920:1080:0:0:0x0c2a26[v];[1]format=rgba[c];[v][c]overlay=0:0"],n/30); return n/30
C="./frames/close/suture_%03d.png"; L=[]
def add(n,d): L.append((n,d))
run("a",["-loop","1","-framerate","30","-i",C%8,"-loop","1","-i",R+"/cap_a1.png","-loop","1","-i",R+"/cap_a2.png","-filter_complex","[0]scale=3840:2160:flags=lanczos,zoompan=z='1+0.07*on/150':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=30,fade=in:0:16[v];[1]format=rgba,fade=in:st=0.3:d=0.4:alpha=1,fade=out:st=2.2:d=0.3:alpha=1[x];[2]format=rgba,fade=in:st=2.5:d=0.4:alpha=1[y];[v][x]overlay=shortest=1[w];[w][y]overlay=shortest=1"],4.6); add("a",4.6)
add("b",app("b",m["home"]+.1,m["wrong"]-.95,"b"))
add("c",app("c",m["wrong"]-.95,m["ask"]-.9,"c",1.2))
add("d",app("d",m["ask"]-.9,m["lit"]-.2,"d"))
add("e",app("e",m["explain"]+.9,m["speak1"]-.2,"e",1.45))
add("f",app("f",m["speak1"]-.2,m["open"]-.1,"f"))
add("g",app("g",m["open"]-.1,m["other"]-.95,"g"))
add("h",app("h",m["other"],m["sew"]-.1,"h",1.5))
lst=f"{D}/i.txt"; open(lst,"w").write("".join(f"file '{C%f}'\nduration {4/30:.6f}\n" for f in range(33,59))+f"file '{C%58}'\nduration 2\nfile '{C%58}'\n")
I=26*4/30+1.1; run("i",["-f","concat","-safe","0","-i",lst,"-vf","fps=30,scale=1920:1080:flags=lanczos"],I); add("i",I)
add("j",app("j",m["sew"]+2,m["sewn"],"j"))
add("l",app("l",m["shift"]+2,m["shift"]+30,"l",2.8))
add("n",app("n",m["call"]-.5,m["end"]-.6,"n",1,"crop=1500:750:210:0,"))
run("k",["-framerate","30","-loop","1","-i",R+"/stat.png","-vf","format=yuv420p"],7); add("k",7)
run("m",["-stream_loop","3","-i","./blender/film/art/hero.mp4","-framerate","30","-loop","1","-i",R+"/end.png","-filter_complex","color=0x0a2521:s=1920x1080:r=30[bg];[0]fps=30,scale=1920:-2:flags=lanczos[h];[bg][h]overlay=0:270[v];[1]format=rgba[c];[v][c]overlay=0:0:shortest=0,fade=out:st=5.6:d=0.9"],6.5); add("m",6.5)
st={};x=0
for n,d in L: st[n]=x; x+=d
print({k:round(v,1) for k,v in st.items()},round(x,1))
pl=[("E4",.4),("C4",2.6)]+[(n,st[k]+.1) for k,n in (("b","G4"),("c","A3"),("d","E5"),("e","G4"),("f","A4"),("g","E4"),("h","C5"),("j","G4"),("l","C5"),("n","A3"))]+[("A3",st["k"]+.2),("C4",st["k"]+.9),("E4",st["k"]+1.6),("C4",st["m"]+.1),("G4",st["m"]+.5),("E5",st["m"]+.9)]
sound.make({"stop":st["m"]+3,"plucks":pl,"open":[.1,st["c"]+1.4,st["g"]+.4]},x,st["i"],D+"/s.wav")
open(f"{D}/all.txt","w").write("".join(f"file '{D}/{n}.mp4'\n" for n,_ in L))
subprocess.run(["ffmpeg","-loglevel","error","-y","-f","concat","-safe","0","-i",f"{D}/all.txt","-i",D+"/s.wav","-map","0:v","-map","1:a","-c:v","libx264","-crf","25","-preset","veryfast","-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-shortest","-movflags","+faststart",R+"/vuelta.mp4"],check=True)
json.dump(st,open(R+"/st.json","w"))

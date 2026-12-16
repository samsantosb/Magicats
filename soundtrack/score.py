"""Magicats • original scores. Run from the repository root with Python 3,
NumPy, SciPy, libfluidsynth 2, TimGM6mb.sf2 and ffmpeg with libopus.
One row = eight measures. Each symbol = an eighth note, - sustains, . rests.
Scale degrees start on D4. a through d continue above the ninth.
"""
import ctypes as ct
import os
import random
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, oaconvolve

RATE = 44100
BAR = 5/3
BARS = 48
N = int(BAR * BARS * RATE)
BANK = os.getenv("SOUNDFONT", "/usr/share/sounds/sf2/TimGM6mb.sf2")
lib = ct.CDLL("libfluidsynth.so.3")
P, I, S = ct.c_void_p, ct.c_int, ct.c_char_p


def bind(name, args, result=I):
    fn = getattr(lib, name)
    fn.argtypes = args
    fn.restype = result
    return fn


settings = bind("new_fluid_settings", [], P)()
set_int = bind("fluid_settings_setint", [P, S, I])
for key in ("synth.chorus.active", "synth.reverb.active", "synth.threadsafe-api"):
    set_int(settings, key.encode(), 0)
synth = bind("new_fluid_synth", [P], P)(settings)
bank = bind("fluid_synth_sfload", [P, S, I])(synth, BANK.encode(), 1)
assert bank >= 0, BANK
program = bind("fluid_synth_program_select", [P, I, I, I, I])
on = bind("fluid_synth_noteon", [P, I, I, I])
off = bind("fluid_synth_noteoff", [P, I, I])
silence = bind("fluid_synth_all_sounds_off", [P, I])
write = bind("fluid_synth_write_float", [P, I, P, I, I, P, I, I])

# First light • D major, 6/8, dotted quarter = 72
DAWN = """
3-59-8 6---.5 4-32-1 2---.. .35a-9 8-76-5 4-21-2 3--.25
3-59-8 6--5-3 4-68-7 5---.2 3-59-a 9-87-6 5-42-3 2---12
3-59-8 6--58a b-a9-8 7--.56 4-68-a 9-75-4 3-24-2 1----.
.36a-9 8-67-8 .259-8 7-54-5 .146-8 7-65-3 4-32-1 2--.25
6-89-a b--a-8 7-59-8 a--9-7 6-48-6 5-37-5 4-68-9 9--.25
3-59-8 6--58a b-a9-8 7--.56 4-68-a 9-75-4 3-21-2 1---..
"""
LIGHT_CHORDS = """
D Bm G A D Bm G A
D Bm G A D Bm Em A
D Bm G A G A Em D
Bm G D A Em Bm G A
Bm G A Fsm G D Em A
D Bm G A G A Em D
"""
# Bramble Run • D minor, 4/4, quarter = 144
CHASE = """
3.5.9-8. .65.3-2. 1.3.4-6. 5---.42. 3.5.9-8. .65.3-2. 4.68.76. 5--.2.45
6-8.a-98 7-5.4-57 8-3.5.68 9---.5.9 a-8.c-a8 7-9.8-75 4-6.8-76 5--.2.45
3.5.9-8. .65.3-2. 1.3.4-6. 5-4.2-45 3.5.9-8. .65.3-2. 4.68.b-a 9--.7.95
8--.5-3. .46.8-9. a--.8-5. 7---.579 8--.5-3. .46.8-a. b-a.8-6. 5---....
.35.8-9a b-8.6-8b .57.9-ab c-a.9-75 6.8.b-a8 7.9.c-b9 a.8.5-43 2--.4.25
3.5.9-8. .65.3-2. 1.3.4-6. 5-4.2-45 3.5.9-8. .65.3-2. 4.68.b-a 9---5.2.
"""
RUN_CHORDS = """
Dm Bb Gm A Dm Bb Gm A
Bb C Dm C F C Gm A
Dm Bb Gm A Dm Bb Gm C
Dm Gm F C Dm Bb Gm A
Dm Gm C F Bb C Dm A
Dm Bb Gm A Dm Bb Gm A
"""
# Bass, fifth, upper chord tones. Open voicings leave space for the lead.
CHORDS = {
    "D": [38,45,54,57,62,64], "Bm":[35,42,50,54,59,61],
    "G":[31,38,47,50,55,57], "A":[33,40,49,52,57,62],
    "Em":[40,47,55,59,62,66], "Fsm":[42,49,57,61,64,68],
    "Dm":[38,45,53,57,62,64], "Bb":[34,41,50,53,58,60],
    "Gm":[31,38,46,50,55,57], "C":[36,43,52,55,60,62],
    "F":[41,48,53,57,60,65],
}
# GM instrument, mix level and stereo placement
PARTS = {
    "keys":(0,-19,-.14),"harp":(46,-23,.32),"flute":(73,-18,.11),
    "pad":(49,-24,-.1),"bell":(8,-29,.43),"cello":(42,-22,-.21),
    "plucks":(45,-21,-.32),"bow":(48,-19,.18),"bass":(36,-16,0),"clav":(7,-22,-.18),
    "pipe":(71,-18,-.1),"horn":(60,-21,.26),"drums":(0,-18,0),
    "lute":(28,-21,.4),"wood":(12,-24,.29)
}


def arrange(fight):
    rng = random.Random(1701)
    tracks = {}
    slots = 8 if fight else 6
    step = BAR/slots
    scale = [0,2,3,5,7,8,10] if fight else [0,2,4,5,7,9,11]
    melody = (CHASE if fight else DAWN).split()
    chords = (RUN_CHORDS if fight else LIGHT_CHORDS).split()
    assert len(chords) == len(melody) == BARS
    for bar, (word, harmony) in enumerate(zip(melody, chords)):
        assert len(word) == slots, word
        section, i = divmod(bar, 8)
        chord = CHORDS[harmony]

        def note(part, pos, pitch, dur, vel):
            jitter = rng.uniform(-.005,.005) if pos else 0
            # Slight sixteenth swing, with the snare behind the pocket.
            push = .021 if fight and pos%1==.5 else 0
            if part=="drums" and pitch==38:
                push+=.011
            time = max(0, bar*BAR+step*pos+jitter+push)
            v = vel+rng.randint(-3,3)
            events = tracks.setdefault(part, [])
            events.append((round(time*RATE),pitch,v))
            events.append((round((time+dur*step)*RATE),pitch,0))

        for j, char in enumerate(word):
            if char in "-.":
                continue
            degree = int(char,16)-1
            pitch = 62+scale[degree%7]+12*(degree//7)
            length = 1
            while j+length < slots and word[j+length] == "-":
                length += 1
            if fight:
                part = ["pipe","bow","pipe","flute","bow","pipe"][section]
                note(part,j,pitch,length*(.74 if section!=3 else .94),87 if j%2==0 else 74)
                if section in (2,4,5) and (length>1 or j==0):
                    note("horn",j+.04,pitch-12,length*.88,72)
                if section in (0,2,5) and j in (0,2,4,6):
                    note("wood",j,pitch,.55,77)
            else:
                part = ["keys","flute","flute","keys","flute","keys"][section]
                note(part,j,pitch,length*(.99 if part=="keys" else .94),74 if j%3==0 else 63)
                if section in (2,4,5) and j%3==0:
                    note("bell",j+.03,pitch+12,1.7,53)
                if section==5 and i<6:
                    note("flute",j+.04,pitch,length*.91,57)
        if not fight:
            pattern = [0,1,2,3,4,3] if bar%2==0 else [0,2,3,4,3,1]
            if section==3:
                pattern = [0,1,3,5,4,2]
            for j,k in enumerate(pattern):
                if i==7 and j>3:
                    continue
                note("harp",j,chord[k]+12,2.55,[70,49,55,64,52,45][j])
            if bar>=4:
                note("cello",0,chord[0]+12,4.9,57)
                if i in (1,3,5):
                    note("cello",5,chord[1]+12,.85,45)
            if 3<bar<47:
                for k in (2,3,4):
                    note("pad",0,chord[k],5.95,50 if section==3 else 64)
            if section in (1,2,4):
                for j in (0,3):
                    note("keys",j,chord[0] if j==0 else chord[1],2.95,61)
                    note("keys",j+.08,chord[2]+12,2.4,49)
            if i in (3,7) and bar!=47:
                for k in range(3):
                    note("bell",4+k*.5,chord[2+k]+24,.78,42+k*3)
            continue

        soft = section==3
        # Slap, octave pops and a chromatic pickup into the next root.
        root, fifth = chord[:2]
        next_root = CHORDS[chords[(bar+1)%BARS]][0]
        groove = [
            [(0,root,1.24),(1.5,root+12,.38),(2.5,fifth,.38),(3,root,.7),(4.5,root+12,.42),(5,fifth,.8),(6.5,root,.47),(7.5,next_root-1,.41)],
            [(0,root,.83),(1,fifth,.34),(1.5,root+12,.6),(3.5,root,.34),(4,root,1.24),(5.5,root+12,.38),(6.5,fifth,.39),(7,next_root-2,.41),(7.5,next_root-1,.42)],
        ][i%2]
        if soft:
            groove=[(0,root,2.7),(3.5,fifth,.44),(4,root,1.79),(6,root+12,.72)]
        for j,pitch,dur in groove:
            if i==7 and j>=5: continue
            note("bass",j,pitch,dur,97 if j in (0,4) else 79 if pitch==root+12 else 69)
        if not soft:
            for j in ([1,3.5,5.5,7] if i%2==0 else [.5,2.5,5,6.5]):
                if i==7 and j>=5:continue
                for k in (2,3,4):
                    note("lute",j+.035*(k-2),chord[k]+12,.32,62 if j%1 else 76)
            for j,k in ([(.5,3),(2,4),(2.5,3),(4,2),(6.5,3)] if i%2==0 else [(1,2),(3,3),(4.5,4),(6,2)]):
                note("clav",j,chord[k],.46,73)
        else:
            for j,k in ((1,3),(3,2),(5,4),(7,3)):
                note("plucks",j,chord[k]+12,1,69)
        if section in (1,3,4):
            for k in (2,3,4):
                note("pad",0,chord[k],7.95,56)
        if section in (0,2,5):
            for j,k in [(0,0),(2,1),(3,2),(5,1),(6,2),(7,3)]:
                note("bow",j,chord[k]+12,.7,72 if j%2==0 else 55)
        for j in ([0,4] if soft else [0,1.5,4,5.5] if i%2 else [0,3,4.5,6.5]):
            note("drums",j,36,.7,96 if j in (0,4) else 73)
        if not soft:
            for j in (2,6):
                note("drums",j,38,.8,95)
            note("drums",3.5 if i%2 else 5.5,38,.29,38)
            for j in (1.5,4.5,6.5):
                note("drums",j,42,.27,32)
            for j in range(8):
                note("drums",j,46 if j==7 and i%2 else 42,.43,47 if j%2 else 60)
        for j,k in [(0,64),(1,63),(3,62),(4.5,64),(5,63),(7,62)]:
            note("drums",j,k,.39,57 if j%2 else 68)
        if i==0 and not soft:
            note("drums",0,49,3,73)
        if i==7:
            for j,k in enumerate([50,48,47,45,43,41]):
                note("drums",5+j*.5,k,.42,68+5*j)
    return tracks


def stem(part, events):
    patch, level, pan = PARTS[part]
    ch = 9 if part=="drums" else 0
    silence(synth,ch)
    assert program(synth,ch,bank,128 if ch==9 else 0,patch)==0
    x = np.zeros((N+RATE*5,2),np.float32)
    pos = 0
    for frame,key,v in sorted(events+[(len(x),0,0)]):
        if frame>pos:
            assert write(synth,frame-pos,x.ctypes.data,2*pos,2,x.ctypes.data,2*pos+1,2)==0
            pos = frame
        if v:
            on(synth,ch,key,v)
        else:
            off(synth,ch,key)
    x[:len(x)-N]+=x[N:]
    y = x[:N].mean(axis=1)
    envelope = np.sqrt(np.mean(y.reshape(-1,4410)**2,axis=1))
    y *= 10**(level/20)/np.percentile(envelope[envelope>.00005],78)
    return y[:,None]*np.sqrt([1-pan,1+pan])


def render(fight):
    mix = np.zeros((N,2))
    send = np.zeros_like(mix)
    for part, events in arrange(fight).items():
        x = stem(part,events)
        mix+=x
        send+=x*(.1 if part in ("drums","bass") else 1)
    rng = np.random.default_rng(23)
    t = np.arange(2*RATE)/RATE
    for ch in range(2):
        impulse = rng.normal(size=len(t))*np.exp(-t*(4.6 if fight else 3.3))
        impulse[t<.024]=0
        impulse = sosfilt(butter(2,[180,5900],fs=RATE,btype="bandpass",output="sos"),impulse)
        impulse /= np.linalg.norm(impulse)
        wet = oaconvolve(send[:,ch],impulse)
        wet[:len(wet)-N]+=wet[N:]
        mix[:,ch]+=wet[:N]*(.105 if fight else .19)
    mix = sosfilt(butter(2,38,fs=RATE,btype="highpass",output="sos"),mix,axis=0)
    mix = .87*np.tanh(mix*.138/mix.std())
    name = "corrida" if fight else "alvorada"
    subprocess.run(["ffmpeg","-loglevel","error","-y","-f","f32le","-ar",str(RATE),"-ac","2","-i","-","-c:a","libopus","-b:a","80k","-vbr","constrained","public/"+name+".ogg"],input=mix.astype("<f4").tobytes(),check=True)


if __name__ == "__main__":
    render(False)
    render(True)

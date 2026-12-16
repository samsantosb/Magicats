"""Render the original mono spell palette. One 0.85 s slot per sound."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

rate = 48000
rng = np.random.default_rng(816)
rand = rng.uniform
t = np.arange(int(rate*.85))/rate
bank = []

def filter_noise(low, high):
    sos = butter(3, [low,high], 'bandpass', fs=rate,output='sos')
    out = sosfilt(sos,rng.normal(size=len(t)))
    return out/out.std()

def dust(start,lo,hi,amp,tail,rise=.001):
    x = np.maximum(t-start,0)
    mix[:] += amp*filter_noise(lo,hi)*np.exp(-x/tail)*(1-np.exp(-x/rise))

def resonance(start,hz,amp,tail,bend=0,rise=.001):
    x = np.maximum(t-start,0)
    phase = hz*x + bend*.018*(1-np.exp(-x/.018))
    mix[:] += amp*np.sin(2*np.pi*phase)*np.exp(-x/tail)*(1-np.exp(-x/rise))

def strike(at,freq,amp,tail):
    for ratio,level,decay in [(1,1,1),(1.53,.47,.65),(2.16,.38,.46),(3.8,.21,.24),(5.13,.1,.12)]:
        resonance(at,freq*ratio,amp*level,tail*decay,ratio*freq*.46)

def bell(at,hz,amp):
    for ratio,level,tail in [(1,1,.18),(2.005,.32,.13),(2.71,.17,.068),(4.14,.12,.05)]:
        resonance(at,hz*ratio,amp*level,tail,0,.003)

def sweep(at,amp,duration):
    for k,hz in enumerate([340,730,1550,2350,1040,480,230]):
        center=at+duration*(.12+.095*k)
        mix[:] += amp*filter_noise(hz*.46,hz*1.6)*np.exp(-((t-center)/(duration*.17))**2)*(.42 if k in [2,3] else .86)

def fragments(at,lo,hi,count,amp,span):
    for _ in range(count):
        hz=rand(lo,hi)
        dust(at+rand(0,span),hz*.5,hz*1.7,amp*rand(.25,1),rand(.002,.016))

room = filter_noise(200,4400)*np.exp(-t/.085)*(t>.015)
room /= np.linalg.norm(room)
for slot in range(23):
    mix = np.zeros_like(t)
    if slot==0: # Surf and aerated droplets
        sweep(.002,.42,.35)
        for _ in range(38):
            hz=rand(260,1460)
            resonance(rand(.015,.26),hz,.21,.015,-.35*hz)
        fragments(.02,1350,4900,37,.21,.23)
    elif slot==1:
        dust(.005,80,390,1,.115,.014)
        dust(.003,390,1680,.42,.09,.008)
        fragments(.01,800,4850,39,.34,.27)
        strike(.017,82,.75,.091)
    elif slot==2:
        dust(.004,500,3500,.18,.17,.04)
        for i,hz in enumerate([587,880,1175]): bell(.008+.058*i,hz,.5-.11*i)
    elif slot==3:
        sweep(.004,.46,.34)
        for freq in [98,101,147,195,202]: resonance(.014,freq,.49,.12,27,.029)
        dust(.05,160,360,.44,.095)
    elif slot==4:
        sweep(.003,.6,.32)
        sweep(.12,.21,.32)
        dust(.016,720,823,.085,.15,.05)
    elif slot==5:
        strike(.003,108,1,.08)
        fragments(.004,180,1260,56,.72,.215)
        fragments(.028,1500,3600,18,.24,.24)
    elif slot==6:
        fragments(.002,1700,4900,52,.25,.22)
        for at,hz in [(.007,294),(.042,438),(.115,588)]: strike(at,hz,.81,.042)
    elif slot==7:
        for start in [.001,.026,.063]: sweep(start,.38,.102)
        dust(.038,320,650,.56,.042)
    elif slot==8:
        fragments(.002,1500,6200,38,.41,.19)
        for i in range(14): resonance(rand(.004,.19),rand(1100,2800),.17,rand(.018,.095))
        strike(.01,353,.61,.04)
    elif slot==9:
        sweep(.001,.69,.154)
        for hz in [677,945,1694,2640]: resonance(.061,hz,.16,.108,5)
    elif slot in [10,11,12,13,14,15]: # outgoing crisp snap / incoming muffled thump
        hurt=slot>=13
        strike(.003,rand(76,95) if hurt else rand(142,181),1.35,.091 if hurt else .049)
        dust(.001,165,570,.83,.038)
        dust(.002,680,1290 if hurt else 3100,.92,.016)
        dust(.011,120,350,.48,.06)
        fragments(.003,610,1800 if hurt else 4140,17,.46,.058)
        if not hurt: resonance(.007,rand(820,960),.26,.044,-31)
    elif slot==16: # shield
        dust(.001,650,2530,.88,.035)
        strike(.002,245,.72,.052)
        for hz in [493,766,1340,1850]:resonance(.006,hz,.38,.14)
    elif slot==17: sweep(.002,.8,.255)
    elif slot==18:
        strike(.008,71,1.37,.21)
        dust(.003,64,320,1,.21)
        dust(.009,300,1200,.76,.098)
        fragments(.012,250,1960,85,.81,.36)
    elif slot==19:
        strike(.002,350,.75,.054)
        strike(.108,524,.84,.073)
        dust(.001,650,1700,.18,.065)
    elif slot==20:
        bell(.004,659,.62)
        bell(.08,988,.46)
    elif slot==21:
        strike(.004,410,.75,.026)
        dust(.003,750,1780,.35,.013)
    else:
        sweep(.005,.42,.41)
        strike(.148,86,1.2,.12)
        dust(.136,85,465,.72,.18)
    mix += .17*fftconvolve(mix,room)[:len(t)]
    mix *= np.clip((.775-t)/.15,0,1)
    mix = np.tanh(mix*.38/max(.001,np.std(mix[:7200])))
    peak = abs(mix).max()
    bank.append(.72*mix/peak)

dest=Path(__file__).resolve().parents[1]/'public'/'combat.ogg'
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-c:a','libopus','-b:a','72k',str(dest)],input=np.concatenate(bank).astype('<f4').tobytes(),check=True)

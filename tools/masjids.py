"""Draws the masjid outlines and writes them to src/data/masjids.json. Run: python3 tools/masjids.py
Each is a list of layers. Ground is y=0 and up is negative. Tones: f far, n near, g the light behind, seen through openings."""
import json, math, re, pathlib
def P(d,c,o=1): return [dict(c=c,d=d,**({'o':o} if o<1 else {}))]
def L(d,c,w,o=1): return [dict(c=c,d=d,w=w,**({'o':o} if o<1 else {}))]
def R(x,y,w,h): return f'M{x:g} {y:g}h{w:g}v{h:g}h{-w:g}Z'
def poly(*p): return 'M'+'L'.join(f'{x:g} {y:g}' for x,y in p)+'Z'
def dome(x,b,w,h): return f'M{x-w:g} {b:g}C{x-w:g} {b-h*.62:g} {x-w*.52:g} {b-h:g} {x:g} {b-h:g}C{x+w*.52:g} {b-h:g} {x+w:g} {b-h*.62:g} {x+w:g} {b:g}Z'
def pdome(x,b,w,h,bulge=1.06): return f'M{x-w:g} {b:g}C{x-w*bulge*1.05:g} {b-h*.45:g} {x-w*.62:g} {b-h*.74:g} {x:g} {b-h:g}C{x+w*.62:g} {b-h*.74:g} {x+w*bulge*1.05:g} {b-h*.45:g} {x+w:g} {b:g}Z'
def fin(x,y,h=10): return R(x-.7,y-h,1.4,h+1)+R(x-1.6,y-h*.55,3.2,3)+moon(x,y-h-2.6,3)
def moon(x,y,r): return f'M{x-r*.75:.2f} {y-r*.66:.2f}A{r:g} {r:g} 0 1 0 {x+r*.75:.2f} {y-r*.66:.2f}A{r*.86:.2f} {r*.86:.2f} 0 1 1 {x-r*.75:.2f} {y-r*.66:.2f}Z'
def door(x,b,w,h): return f'M{x-w:g} {b:g}v{-h+w*1.2:g}Q{x-w:g} {b-h+w*.25:g} {x:g} {b-h:g}Q{x+w:g} {b-h+w*.25:g} {x+w:g} {b-h+w*1.2:g}V{b:g}Z'
def pencil(x,h,w,balc,cone):  # Ottoman minaret
    d=poly((x-w*1.5,0),(x-w*1.5,-h*.22),(x-w,-h*.27),(x-w*.85,-(h-cone)),(x-w*1.05,-(h-cone)),(x,-h),(x+w*1.05,-(h-cone)),(x+w*.85,-(h-cone)),(x+w,-h*.27),(x+w*1.5,-h*.22),(x+w*1.5,0))
    for b in balc: d+=poly((x-w,-h*b+7),(x-w*1.9,-h*b),(x-w*1.9,-h*b-4),(x+w*1.9,-h*b-4),(x+w*1.9,-h*b),(x+w,-h*b+7))
    return d+R(x-.6,-h-9,1.2,10)+moon(x,-h-11,2.2)
def blue(F,N,G):
    o=P(pencil(-86,168,3.6,(.5,.66),40)+pencil(86,168,3.6,(.5,.66),40),F)
    d=dome(0,-88,40,34)+fin(0,-122,11)+R(-42,-90,84,12)+dome(0,-64,34,24)+R(-60,-78,120,30)+dome(-50,-60,24,18)+dome(50,-60,24,18)
    for x in(-52,52): d+=R(x-7,-94,14,40)+dome(x,-94,7.5,9)+R(x-.6,-109,1.2,8)
    d+=dome(-84,-50,17,15)+dome(84,-50,17,15)+R(-74,-62,148,20)+R(-106,-52,212,52)
    # courtyard: a low wall under a row of small domes
    for i in range(-9,10): d+=dome(i*21,-30,9,8)
    d+=R(-200,-31,400,31)+pencil(-122,196,4.6,(.45,.6,.75),46)+pencil(122,196,4.6,(.45,.6,.75),46)+pencil(-196,150,4,(.5,.7),38)+pencil(196,150,4,(.5,.7),38)
    g=''.join(door(x,-79,1.7,8) for x in range(-32,33,8))+''.join(door(x,-52,2.2,11) for x in range(-40,41,16))+door(0,0,9,25)+''.join(door(s*x,-5,3.6,15) for x in range(24,186,18) for s in(-1,1) if x not in(114,132))
    return o+P(d,N)+P(g,G)
def nabmin(x,h,k=1):  # tiers read off the photo: square base, octagon, two round shafts, cap
    u=h/200
    def q(w,a,b): return R(x-w*u,-b*u,2*w*u,(b-a)*u)
    def ring(w,y): return poly((x-(w-4)*u,-(y-7)*u),(x-w*u,-y*u),(x-w*u,-(y+5)*u),(x+w*u,-(y+5)*u),(x+w*u,-y*u),(x+(w-4)*u,-(y-7)*u))
    return q(14,0,88)+ring(18,88)+q(10,90,122)+ring(14,122)+q(8.5,124,146)+ring(12,146)+q(6,150,160)+ring(8.5,160)+pdome(x,-164*u,6*u,14*u,.95)+fin(x,-177*u,11*u)
def nabawi(F,N,G):
    o=P(nabmin(-176,170)+nabmin(176,170)+nabmin(-126,140)+nabmin(132,140),F)
    d=pdome(-34,-64,42,62,1.02)+fin(-34,-125,11)+R(-79,-68,90,10)+R(-84,-60,100,16)
    d+=dome(-74,-44,11,11)+dome(6,-44,11,11)+nabmin(60,204)
    d+=R(-216,-44,432,44)+''.join(R(x,-49,3.6,6) for x in range(-216,214,8))
    g=''.join(door(x,-61,1.7,5) for x in range(-70,4,9))+''.join(door(x,-6,6,27) for x in range(-200,201,25) if x not in(50,))+door(60,-52,3,16)
    return o+P(d,N)+P(g,G)
def harmin(x,h):
    u=h/170
    def q(w,a,b): return R(x-w*u,-b*u,2*w*u,(b-a)*u)
    def ring(w,y): return poly((x-(w-4)*u,-(y-6)*u),(x-w*u,-y*u),(x-w*u,-(y+5)*u),(x+w*u,-(y+5)*u),(x+w*u,-y*u),(x+(w-4)*u,-(y-6)*u))
    return q(9,0,86)+ring(14,86)+q(7,90,134)+ring(11,134)+q(5.5,138,148)+pdome(x,-148*u,6.5*u,11*u,1.1)+fin(x,-158*u,10*u)
def haram(F,N,G):
    o=P(''.join(harmin(x,h) for x,h in((-168,150),(-128,150),(128,150),(168,150))),F)
    o+=P(R(-226,-62,452,62)+''.join(poly((x-5,-61),(x,-66),(x+5,-61)) for x in range(-220,221,11)),F)
    g=''.join(door(x,-34,5.4,21) for x in range(-216,217,18))+''.join(door(x,-3,6,24) for x in range(-216,217,18))
    o+=P(g,G,.75)
    # the Kaaba, with the band and the door
    return o+P(R(-50,-91,100,91)+R(-55,-5,110,5),N)+P(R(-50,-70,100,6.5)+R(20,-45,15,29),G)
def rock(F,N,G):
    cyp=lambda x,h:f'M{x-5} 0C{x-9} {-h*.4:g} {x-3} {-h*.85:g} {x} {-h}C{x+3} {-h*.85:g} {x+9} {-h*.4:g} {x+5} 0Z'
    o=P(''.join(cyp(x,h) for x,h in((-196,62),(-180,78),(-166,56),(168,70),(184,58),(200,80))),F)
    d=pdome(0,-98,47,30,1.05)+dome(0,-98,48.5,58)+fin(0,-155,13)+R(-49,-101,98,34)+poly((-112,-58),(-62,-68),(62,-68),(112,-58))
    d+=poly((-122,-10),(-122,-60),(-56,-62),(56,-62),(122,-60),(122,-10))+R(-146,-10,292,10)
    g=''.join(door(x,-74,2.6,15) for x in(-40,-28,-16,16,28,40))+''.join(door(x,-74,2.6,15) for x in(-5,5))
    g+=''.join(door(x,-20,5,27) for x in(-46,-29,29,46))+door(0,-10,9,38)+''.join(door(s*x,-20,3.2,26) for x in(68,80,92,104,115) for s in(-1,1))
    return o+P(d,N)+P(g,G)
def negara(F,N,G):
    # sixteen folds of an open umbrella over a wide, flat, shaded hall; the minaret is the umbrella closed
    d=''
    n=8;W=92;top=-98
    ex=[-W*(.35*math.cos(math.pi*i/n)+.65*(1-2*i/n)) for i in range(n+1)]
    ridges=''
    for i in range(n):
        a=ex[i]
        ridges+=f'M{a:.1f} -38L0 {top}'
    d+=poly(*([(0,top)]+[q for i in range(n) for q in ((ex[i],-38),((ex[i]+ex[i+1])/2,-47))]+[(W,-38)]))+R(-.8,top-12,1.6,14)+R(-74,-41,148,9)
    d+=R(-176,-34,352,7)+R(-168,-28,336,28)
    mn=poly((118,0),(120,-150),(114,-153),(114,-158),(119.5,-160),(121,-172),(123.5,-206),(126,-172),(127.5,-160),(133,-158),(133,-153),(127,-150),(129,0))+R(122.9,-218,1.2,13)
    g=''.join(R(x,-27,8,22) for x in range(-162,160,14))
    return P(d+mn,N)+P(g,G)+L(ridges,G,1,.55)
def faisal(F,N,G):
    def mi(x,h,w): return poly((x-w,0),(x-w,-h*.74),(x-w*1.5,-h*.76),(x-w*1.5,-h*.78),(x-w*.8,-h*.79),(x,-h),(x+w*.8,-h*.79),(x+w*1.5,-h*.78),(x+w*1.5,-h*.76),(x+w,-h*.74),(x+w,0))+R(x-.5,-h-8,1,9)+moon(x,-h-9,2)
    hill='M-230 0L-190 -34L-150 -26L-104 -58L-60 -40L-10 -66L40 -44L96 -62L150 -30L196 -40L230 0Z'
    o=P(hill,F,.45)+P(mi(-84,176,3.4)+mi(84,176,3.4),F)
    d=poly((-98,-10),(-46,-70),(-30,-52),(0,-96),(30,-52),(46,-70),(98,-10))+fin(0,-94,9)+R(-150,-10,300,10)+mi(-116,200,4.4)+mi(116,200,4.4)
    g=poly((-22,-12),(0,-60),(22,-12))+poly((-72,-12),(-43,-52),(-34,-12))+poly((72,-12),(43,-52),(34,-12))
    return o+P(d,N)+P(g,G)+L('M-15 -12L0 -60L15 -12M-7 -12L0 -60L7 -12M0 -12V-60M-60 -12L-43 -52L-46 -12M60 -12L43 -52L46 -12',N,1.6)
def djenne(F,N,G):
    cone=lambda x,b,w,h:f'M{x-w:g} {b:g}C{x-w*.8:g} {b-h*.5:g} {x-w*.35:g} {b-h:g} {x:g} {b-h:g}C{x+w*.35:g} {b-h:g} {x+w*.8:g} {b-h*.5:g} {x+w:g} {b:g}Z'
    d=R(-172,-74,344,74)
    for x in range(-164,165,18): d+=cone(x,-73,5.5,20)+poly((x-5.5,0),(x-4,-74),(x+4,-74),(x+5.5,0))
    st=''
    for x,w,h in((-100,20,112),(0,24,134),(100,20,112)):
        d+=poly((x-w-4,0),(x-w+2,-h),(x+w-2,-h),(x+w+4,0))
        for t in(-1,0,1): d+=cone(x+t*(w-6),-h+1,6,14+(26 if t==0 else 0))
        for r in range(4):
            y=-h+12+r*17
            st+=''.join(f'M{x+s*(w-3)} {y}h{s*9}' for s in(-1,1))
    d+=R(-206,-16,412,16)+''.join(cone(x,-15,6,11) for x in range(-200,201,25))
    g=''.join(R(x+t*9-1.5,-h+20+r*17,3,5) for x,h in((-100,112),(0,134),(100,112)) for t in(-1,0,1) for r in range(4))
    g+=''.join(door(x,-16,3.4,40) for x in(-146,-128,-64,-46,46,64,128,146))
    return P(d,N)+L(st,N,2)+P(g,G)
ALL={'haram':(haram,'Masjid al-Haram, Makkah'),'nabawi':(nabawi,'Masjid an-Nabawi, Madinah'),'rock':(rock,'Dome of the Rock, Masjid al-Aqsa'),'negara':(negara,'Masjid Negara, Kuala Lumpur'),'blue':(blue,'Blue Mosque, Istanbul'),'faisal':(faisal,'Faisal Mosque, Islamabad'),'djenne':(djenne,'Great Mosque of Djenné, Mali')}

round_=lambda d:re.sub(r'-?\d+\.\d+',lambda m:f'{float(m[0]):.1f}'.rstrip('0').rstrip('.'),d)
out=[dict(id=k,name=n,layers=[{**l,'d':round_(l['d'])} for l in f('f','n','g')]) for k,(f,n) in ALL.items()]
(pathlib.Path(__file__).parent.parent/'src/data/masjids.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))

import math,os,subprocess
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
E_,B,R,K,P='#F4F6F2','#1746D1','#E0381B','#16211F','#C9D8F5'
F=TTFont('fonts/Dela.ttf');gs=F.getGlyphSet();cm=F.getBestCmap();U=F['head'].unitsPerEm
tri=lambda t:4*abs((t%1)-.5)-1
def flat(ch):
    pen=DecomposingRecordingPen(gs);g=gs[cm[ord(ch)]];g.draw(pen);cs=[];c=[]
    def seg(p,q,f):
        n=max(1,int(math.dist(p,q)/12)) if f is None else 24
        for i in range(1,n+1):
            t=i/n;c.append((p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t) if f is None else f(t))
    for op,a in pen.value:
        if op=='moveTo':c=[a[0]]
        elif op=='lineTo':seg(c[-1],a[0],None)
        elif op=='curveTo':
            p0,(p1,p2,p3)=c[-1],a
            seg(p0,p3,lambda t:tuple((1-t)**3*p0[k]+3*(1-t)**2*t*p1[k]+3*(1-t)*t*t*p2[k]+t**3*p3[k] for k in(0,1)))
        elif op=='qCurveTo':
            pts=list(a);p0=c[-1]
            for i in range(len(pts)-1):
                p1=pts[i];p2=pts[i+1] if i==len(pts)-2 else tuple((pts[i][k]+pts[i+1][k])/2 for k in(0,1))
                q0=p0;seg(q0,p2,lambda t,q0=q0,p1=p1,p2=p2:tuple((1-t)**2*q0[k]+2*(1-t)*t*p1[k]+t*t*p2[k] for k in(0,1)));p0=p2
        elif op in('closePath','endPath'):seg(c[-1],c[0],None);cs.append(c)
    return cs,g.width
def word(txt,x,y,size,amp,waves=7,track=-.01):
    """amp(u): размах дрожи в долях кегля, u=0..1 слева направо"""
    s=size/U;W=sum(gs[cm[ord(ch)]].width*s+track*size for ch in txt);d='';cx=0
    for ch in txt:
        cs,w=flat(ch)
        for c in cs:
            q=[]
            for px,py in c:
                X=cx+px*s;Y=py*s;q.append(f'{x+X+amp(min(1,max(0,X/W)))*size*tri(Y/size*waves):.1f} {y-Y:.1f}')
            d+='M'+'L'.join(q)+'Z'
        cx+=w*s+track*size
    return d,W
calm=lambda a:(lambda u:a*max(0,1-u/.72)**1.1)
def ring(cx,cy,r,A,k=46):
    pts=[]
    for i in range(1440):
        t=i/1440*2*math.pi;left=max(0,(-math.cos(t)+.25)/1.25)
        rr=r+A*left*tri(t/2/math.pi*k);pts.append(f'{cx+rr*math.cos(t):.1f} {cy+rr*math.sin(t):.1f}')
    return 'M'+'L'.join(pts)+'Z'
def logo(c,x=0,y=0,size=200):d,w=word('дребезг',x,y,size,calm(.042),6,.035);return f'<path d="{d}" fill="{c}" fill-rule="nonzero"/>',w
def mouth(cx,cy,r,A,rc=B,sw=.15):
    i=r*(1-sw/2);id=f'm{int(cx)}{int(cy)}{int(r)}'
    o=f'<clipPath id="{id}"><circle cx="{cx}" cy="{cy}" r="{i}"/></clipPath><circle cx="{cx}" cy="{cy}" r="{r}" fill="{K}"/><g clip-path="url(#{id})">'
    if r>120:
        for ry in range(1,8):
            rr=i*ry/7.6;n=ry*7
            for j in range(n):
                t=2*math.pi*(j+.5*(ry%2))/n;o+=f'<circle cx="{cx+rr*math.cos(t):.1f}" cy="{cy+rr*math.sin(t):.1f}" r="{r*.017:.1f}" fill="#3A4A47"/>'
    o+=f'<ellipse cx="{cx+r*.05}" cy="{cy+r*.88}" rx="{r*.62}" ry="{r*.52}" fill="{R}"/><path d="M{cx+r*.05} {cy+r*.5}V{cy+r*.8}" stroke="#A82410" stroke-width="{r*.035}" stroke-linecap="round"/>'
    w=r*.3
    for j in range(-2,3):
        dx=j*w;h=r*(.33-.02*abs(j));top=cy-math.sqrt(max(0,i*i-dx*dx))
        o+=f'<rect x="{cx+dx-w/2+r*.012:.1f}" y="{top-r*.35:.1f}" width="{w-r*.024:.1f}" height="{h+r*.35:.1f}" rx="{r*.06}" fill="{E_}"/>'
    return o+f'</g><path d="{ring(cx,cy,r*(1+sw/2),A)}{ring(cx,cy,r*(1-sw/2),A)}" fill="{rc}" fill-rule="evenodd"/>'
def svg(w,h,b,bg=None):return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">'+(f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else '')+b+'</svg>'
FF="font-family:'Golos Text'"
def T(x,y,s,t,c=K,w=500,a='start'):return f'<text x="{x}" y="{y}" font-size="{s}" fill="{c}" font-weight="{w}" text-anchor="{a}" style="{FF}">{t}</text>'
def W_(t,x,y,s,c,f=lambda u:0,center=False):
    if center:x-=word(t,0,0,s,f)[1]/2
    return f'<path d="{word(t,x,y,s,f)[0]}" fill="{c}"/>'
os.makedirs('brand',exist_ok=True)
l,w=logo(K,30,185,200);LW=w+60
for n,c in(('чёрный',K),('синий',B),('белый',E_)):open(f'brand/логотип-{n}.svg','w').write(svg(LW,260,logo(c,30,185,200)[0]))
icon=mouth(256,256,196,13,B,.17);open('brand/знак.svg','w').write(svg(512,512,icon))
# постер
p=''
p+=logo(K,60,128,74)[0]+T(940,98,23,'переводчик',a='end')+T(940,127,23,'со звука поломки',a='end')
p+=W_('ТР-Р-Р',62,330,222*868/word('ТР-Р-Р',0,0,222,lambda u:0)[1],R,lambda u:.06)
p+=mouth(500,672,290,20)
p+=W_('ДЗЫНЬ!',948-word('ДЗЫНЬ!',0,0,112,lambda u:0)[1],1090,112,K,calm(.04))
def tape(x,y,w,h,a,t,s):
    def edge(x0,sg):return ''.join(f'L{x0+sg*(9 if k%2 else 0):.0f} {y+h*k/8:.1f}' for k in(range(9) if sg>0 else range(8,-1,-1)))
    d='M'+edge(x+w,1)[1:]+edge(x,-1)+'Z'
    return f'<g transform="rotate({a} {x+w/2} {y+h/2})"><path d="{d}" fill="{B}"/><rect x="{x}" y="{y+h*.1}" width="{w}" height="{h*.07}" fill="#fff" opacity=".18"/>{W_(t,x+w/2,y+h/2+s*.36,s,E_,center=True)}</g>'
p+=tape(-40,1128,1080,88,-2,'Не знаешь, как называется?',50)+tape(70,1226,860,96,1.2,'Покажи, как звучит',62)
p+=T(500,1384,23,'Изобрази звук поломки голосом. Дребезг подскажет, что сказать мастеру.',a='middle')
open('brand/постер.svg','w').write(svg(1000,1414,p,E_))
# палитра и стиль
b=f'<rect width="800" height="470" fill="{E_}"/><rect x="800" width="400" height="470" fill="{B}"/><rect x="1200" width="400" height="470" fill="{K}"/>'
b+=logo(K,85,280,120)[0]+T(88,385,25,'Слева звук дрожит, справа становится понятным')
b+=logo(E_,850,255,62)[0]+mouth(1400,235,125,9,B,.17)
x=0
for n,h,c,tc,ww in(('Эмаль','фон',E_,K,500),('Изолента','главный',B,E_,400),('Мазут','текст',K,E_,300),('Поломка','сигнал',R,'#fff',200),('Пена','подложка',P,K,200)):
    b+=f'<rect x="{x}" y="470" width="{ww}" height="250" fill="{c}"/>'+T(x+26,612,30,n,tc,700)+T(x+26,648,22,h,tc)+T(x+26,684,22,c,tc);x+=ww
b+=f'<rect y="720" width="1600" height="280" fill="{E_}"/><path d="M0 470H500M0 720H500" stroke="{K}" stroke-width="1" opacity=".2"/>'
b+=W_('Стучит на отжиме?',60,832,68,K)+T(62,880,22,'Dela Gothic One: заголовки')
b+=T(62,940,30,'Похоже на подшипник. Стирать пока не стоит.')+T(62,974,22,'Golos Text: интерфейс и текст')
n=700;pts=[]
for i in range(n+1):
    u=i/n;pts.append(f'{860+680*u:.1f} {850-58*max(0,1-u/.65)*tri(u*26):.1f}')
b+=f'<path d="M{"L".join(pts)}" fill="none" stroke="{R}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>'+T(860,960,22,'Линия дребезга: от шума к ясности')
open('brand/палитра-и-стиль.svg','w').write(svg(1600,1000,b,E_))
for n,w,h,s in(('постер',1000,1414,2),('палитра-и-стиль',1600,1000,1),('знак',512,512,2)):
    sv=open(f'brand/{n}.svg').read()
    open(f'{n}.html','w').write(f"<meta charset=utf8><style>@font-face{{font-family:'Golos Text';src:url(fonts/Golos.ttf);font-weight:400 900}}*{{margin:0}}svg{{display:block;width:{w}px;height:{h}px}}</style>{sv}")
    subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','--headless=new','--disable-gpu','--allow-file-access-from-files',f'--user-data-dir={os.getcwd()}/chr','--default-background-color=00000000','--virtual-time-budget=3000',f'--force-device-scale-factor={s}',f'--window-size={w},{h}',f'--screenshot=brand/{n}.png',f'file://{os.getcwd()}/{n}.html'],capture_output=True,timeout=60)

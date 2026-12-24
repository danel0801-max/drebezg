"""Рисует новую картинку по style.json. Логотип не используется."""
import json,subprocess,os,re
J=json.load(open('style.json'));src=open('brand.py').read().split('os.makedirs')[0];exec(src)
c=J['palette'];E_,B,K,R,P=(c[k]['hex'] for k in('enamel','tape','oil','fault','foam'));V=J['vibration'];sh=J['shape']
src2=open('brand.py').read();tape=None;exec(re.search(r'def tape.*?</g>\'\n',src2,re.S).group(0))
size=1;wt=word(J['text']['sound_word'],0,0,1,lambda u:0)[1]
p=W_(J['text']['sound_word'],62,250,868/wt,R,lambda u:V['letter_amplitude'])
def side(x0,x1,y0,y1,A,n):
    L=[(x0-(A*(1 if i%2 else 0)),y0+(y1-y0)*i/n) for i in range(n+1)]
    return 'M'+'L'.join(f'{a:.1f} {b:.1f}' for a,b in L)+f'L{x1} {y1}L{x1} {y0}Z'
# корпус холодильника: слева дрожит, справа ровный
p+=f'<path d="{side(250,750,320,1050,30,34)}" fill="{B}"/>'
p+=f'<path d="{side(292,708,362,560,22,10)}" fill="{E_}"/><path d="{side(292,708,602,1008,22,18)}" fill="{K}"/>'
p+=f'<rect x="640" y="410" width="26" height="104" rx="13" fill="{B}"/>'
for x in(400,520):p+=f'<circle cx="{x}" cy="462" r="31" fill="{K}"/><circle cx="{x+10}" cy="452" r="9" fill="{E_}"/>'
p+=f'<clipPath id="f"><path d="{side(292,708,602,1008,22,18)}"/></clipPath><g clip-path="url(#f)">'
for i in range(12):
    for j in range(11):p+=f'<circle cx="{285+i*39+(j%2)*19}" cy="{625+j*37}" r="5" fill="{sh["drum_dots"]["color"]}"/>'
n=sh['teeth'];w=416/n
for i in range(n):p+=f'<rect x="{292+i*w+4:.1f}" y="560" width="{w-8:.1f}" height="{135-abs(i-(n-1)/2)*9:.1f}" rx="17" fill="{E_}"/>'
p+=f'<ellipse cx="508" cy="1015" rx="170" ry="135" fill="{R}"/><path d="M508 915V985" stroke="#A82410" stroke-width="11" stroke-linecap="round"/></g>'
a=J['composition']['tape_angles'];p+=tape(-40,1122,1080,88,a[0],J['text']['tape_1'],50)+tape(70,1222,860,96,a[1],J['text']['tape_2'],62)
p+=T(500,1384,23,'Повтори звук голосом и узнай, что сказать мастеру.',a='middle')
open('json_result.svg','w').write(svg(1000,1414,p,E_))
open('jr.html','w').write("<meta charset=utf8><style>@font-face{font-family:'Golos Text';src:url(fonts/Golos.ttf);font-weight:400 900}*{margin:0}svg{display:block;width:1000px;height:1414px}</style>"+open('json_result.svg').read())
subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','--headless=new','--disable-gpu','--allow-file-access-from-files',f'--user-data-dir={os.getcwd()}/chr','--virtual-time-budget=3000','--window-size=1000,1414',f'--screenshot=json_result.png',f'file://{os.getcwd()}/jr.html'],capture_output=True,timeout=60)

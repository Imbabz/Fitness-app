"""L'icône de Ridge : voir tools/README.md."""
import math
def f(x): return f'{x:.1f}'.rstrip('0').rstrip('.')
def path(pts, close=True):
    return 'M'+' L'.join(f(x)+' '+f(y) for x,y in pts)+(' Z' if close else '')
def smooth(ctrl, n=60):
    # Catmull-Rom through control points
    out=[]
    P=[ctrl[0]]+ctrl+[ctrl[-1]]
    for i in range(1,len(P)-2):
        p0,p1,p2,p3=P[i-1],P[i],P[i+1],P[i+2]
        for k in range(n):
            t=k/n; t2=t*t; t3=t2*t
            out.append(tuple(0.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3) for j in (0,1)))
    out.append(ctrl[-1]); return out
# far ridge (mist), near ridge (ink)
far = smooth([(-20,330),(60,300),(130,262),(190,290),(250,248),(330,286),(400,258),(470,292),(540,280)],12)
near = smooth([(-20,420),(40,392),(110,350),(170,372),(250,268),(300,300),(350,252),(420,330),(470,360),(540,388)],14)
def ridge_fill(line, bottom=540):
    return path(line+[(line[-1][0],bottom),(line[0][0],bottom)])
# tapered rim light along the near crest, lit from the moon (upper right): thick on the right-facing slopes
def rim(line, wmax=13.0):
    top=[]; bot=[]
    N=len(line)
    for i in range(1,N-1):
        (x0,y0),(x1,y1),(x2,y2)=line[i-1],line[i],line[i+1]
        dx,dy=x2-x0,y2-y0; L=math.hypot(dx,dy) or 1
        nx,ny=-dy/L,dx/L   # normal pointing down-ish
        if ny<0: nx,ny=-nx,-ny
        # brush pressure: swells mid-run, thins at both ends; brighter on slopes facing right (dy>0 means going down to the right)
        t=i/(N-1); press=math.sin(math.pi*t)**0.8
        face=0.35+0.65*max(0.0, min(1.0, 0.5+0.5*(-dy/L)*-1))  # down-right slopes face the moon
        w=wmax*press*face
        top.append((x1,y1)); bot.append((x1+nx*w,y1+ny*w))
    return path(top+bot[::-1])
def svg(scale=1.0, rounded=False):
    s=512
    g=f'<g transform="translate({f(s/2*(1-scale))} {f(s/2*(1-scale))}) scale({scale})">' if scale!=1 else '<g>'
    stars=''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#e8ecf6" opacity="{o}"/>' for x,y,r,o in [(96,92,3,.7),(160,54,2.2,.5),(250,110,2.6,.6),(300,62,2,.45),(452,232,2.2,.5),(60,190,2,.4)])
    body=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#0a0f1e"/><stop offset=".55" stop-color="#1c2a4c"/><stop offset="1" stop-color="#4a3f66"/>
</linearGradient>
<radialGradient id="glow" cx="168" cy="292" r="150" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#d8604a" stop-opacity=".55"/><stop offset="1" stop-color="#d8604a" stop-opacity="0"/>
</radialGradient>
<mask id="cres" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/><circle cx="392" cy="128" r="46" fill="#000"/></mask>
</defs>
<rect width="512" height="512" fill="url(#sky)"/>
{g}
{stars}
<circle cx="168" cy="292" r="150" fill="url(#glow)"/>
<circle cx="168" cy="286" r="62" fill="#d8604a"/>
<circle cx="372" cy="146" r="52" fill="#e8ecf6" mask="url(#cres)"/>
</g>
<path d="{ridge_fill(far)}" fill="#34406a"/>
<path d="{ridge_fill(near)}" fill="#0e1528"/>
<path d="{rim(near)}" fill="#96b0e0"/>
</svg>'''
    return body
open('icon.svg','w').write(svg(1.0))
open('icon-maskable.svg','w').write(svg(0.82))
print(len(open('icon.svg').read()),'bytes')

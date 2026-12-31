# Sculpts a skull and a jaw from distance fields and saves them as small binary meshes.
# Unit = width of the face ear to ear. Origin between the ears. x right, y up, z towards the viewer.
# Run: uv run --with numpy --with scikit-image --with matplotlib tools/skull.py
import numpy as np, struct, sys
from skimage.measure import marching_cubes
S = .0175
X, Y, Z = np.meshgrid(np.arange(-.62,.62,S), np.arange(-1.0,1.0,S), np.arange(-1.05,.72,S), indexing='ij')
AX = np.abs(X)
def ell(c, r, x=AX):
    a = np.sqrt(((x-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2)
    b = np.sqrt(((x-c[0])/r[0]**2)**2+((Y-c[1])/r[1]**2)**2+((Z-c[2])/r[2]**2)**2)+1e-6
    return a*(a-1)/b
def cap(a, b, ra, rb, x=AX):
    a, b = np.array(a), np.array(b); d = b-a
    t = np.clip(((x-a[0])*d[0]+(Y-a[1])*d[1]+(Z-a[2])*d[2])/(d@d), 0, 1)
    return np.sqrt((x-a[0]-t*d[0])**2+(Y-a[1]-t*d[1])**2+(Z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
def U(a, b, k=.04):
    h = np.clip(.5+.5*(b-a)/k, 0, 1); return b+(a-b)*h-k*h*(1-h)
def D(a, b, k=.03): return -U(-a, b, k)
def chain(p, r, k=.02):
    o = None
    for i in range(len(p)-1):
        c = cap(p[i], p[i+1], r[i], r[i+1]); o = c if o is None else U(o, c, k)
    return o
# --- cranium, hollow so the far wall shows through in the X-ray
outer = ell((0,.43,-.20),(.475,.45,.62))
outer = U(outer, ell((0,.43,.14),(.40,.31,.33)), .12)
sk = np.maximum(outer, -(outer+.05))
face = ell((0,.0,.20),(.32,.32,.27))                       # middle of the face
face = U(face, ell((0,-.22,.27),(.20,.14,.20)), .06)         # upper jaw
face = U(face, cap((.05,.225,.44),(.30,.20,.33),.055,.05), .05) # brow
face = U(face, cap((.36,.18,.24),(.36,-.02,.24),.036,.05), .05) # outer eye rim
face = U(face, cap((.36,-.04,.25),(.17,-.09,.36),.06,.05), .05)  # cheekbone
face = D(face, ell((0,-.05,.02),(.20,.26,.24)), .03)         # hollow behind the face
sk = U(sk, face, .05)
sk = U(sk, chain([(.37,-.03,.22),(.475,-.02,.05),(.46,.0,-.14)],[.036,.026,.034]), .03) # cheek arch
sk = U(sk, cap((.40,-.02,-.22),(.38,-.17,-.20),.06,.03), .05) # bump behind the ear
sk = D(sk, ell((.185,.075,.42),(.135,.122,.27)), .025)       # eye sockets
nose = np.maximum(ell((.035,-.09,.46),(.062,.105,.22)), -(AX-.006))
sk = D(sk, ell((.032,-.095,.46),(.058,.10,.2)), .02)         # nose hole
sk = U(sk, cap((0,.12,.44),(0,.02,.50),.03,.022), .025)      # nose bridge
sk = D(sk, ell((0,-.12,-.18),(.10,.12,.12)), .03)
def teeth(y0, y1, zf, w0):
    o = None; a = 0
    for i, w in enumerate([w0, .036, .040, .042, .042, .05]):
        a += w*.5; th = a/.235; x = .205*np.sin(th); z = zf-.235*(1-np.cos(th)); a += w*.5+.004
        r = w*.46; t = ell((x,(y0+y1)/2,z),(r,abs(y1-y0)/2,.036))
        o = t if o is None else np.minimum(o, t)
    return o
sk = U(sk, teeth(-.30,-.435,.445,.052), .008)
# --- jaw
j = chain([(0,-.655,.40),(.10,-.65,.37),(.24,-.56,.20),(.365,-.42,-.02),(.41,-.10,-.06)],[.07,.062,.055,.05,.035],.05)
j = U(j, chain([(0,-.56,.40),(.10,-.555,.35),(.20,-.51,.20)],[.045,.045,.035],.04), .05)
j = U(j, cap((.37,-.36,.03),(.37,-.12,.10),.045,.02), .06)
j = U(j, teeth(-.445,-.56,.425,.040), .008)
def save(f, name):
    v, t, n, _ = marching_cubes(f, 0, spacing=(S,S,S)); v += [X[0,0,0],Y[0,0,0],Z[0,0,0]]
    q = np.round(v/1.2*32767).astype('<i2'); q = np.c_[q, np.zeros(len(q),'<i2')].astype('<i2')
    open(f'docs/assets/{name}.bin','wb').write(struct.pack('<II',len(v),len(t))+q.tobytes()+t.astype('<u4').tobytes())
    print(name, len(v), len(t)); return v, t
P = [save(sk,'skull'), save(j,'jaw')]
if len(sys.argv) > 1:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fig, ax = plt.subplots(1,3,figsize=(15,6),facecolor='k')
    for k, yaw in enumerate([0,.6,1.57]):
        im = np.zeros((600,500)); 
        for v, t in P:
            c, s = np.cos(yaw), np.sin(yaw); r = np.array([[c,0,s],[0,1,0],[-s,0,c]]); w = v@r.T
            a = w[t]; n = np.cross(a[:,1]-a[:,0], a[:,2]-a[:,0]); A = np.linalg.norm(n,axis=1)+1e-12
            f = (1-np.abs(n[:,2]/A))**2*.9+.08; m = a.mean(1)
            i = ((1.0-m[:,1])*290).astype(int).clip(0,599); q = ((m[:,0]+.86)*290).astype(int).clip(0,499)
            np.add.at(im,(i,q),f*A*3000)
        ax[k].imshow(1-np.exp(-im*2.2),cmap='bone'); ax[k].axis('off')
    plt.tight_layout(); plt.savefig(sys.argv[1], dpi=70)

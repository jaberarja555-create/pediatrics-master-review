# Redraws the series line of a cover picture ("Student Master Note Series" -> "Student Master Review Series", owner 13 Dec 2026):
# the old letters are painted out (OpenCV inpaint) and the new line is drawn in Source Serif at the same height, centred.
# Used once on assets/img/cover5*.jpg, v2_cover_*.jpg and series_*.jpg; redo(src, dst, rows, text x-range, threshold, weight, max width, ...).
import sys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
FONT='/home/user/ped-print/tools/nd/fonts/sourceserif4-%s.ttf'
TXT='Student Master Review Series'

def text_box(a, rows, x0, x1, thr, gap=8):
    s=a[rows[0]:rows[1], x0:x1].mean(2); col=(s>thr).sum(0)>0
    xs=np.where(col)[0]
    # split into groups separated by >= gap empty columns
    groups=[]; start=xs[0]; prev=xs[0]
    for x in xs[1:]:
        if x-prev>gap: groups.append((start,prev)); start=x
        prev=x
    groups.append((start,prev))
    return [(x0+g0, x0+g1) for g0,g1 in groups]

def redo(src, dst, rows, tx, thr, weight, maxw, lines=None, newlines=None, color=None):
    im=Image.open(src).convert('RGB'); a=np.asarray(im).astype(np.uint8)
    y0,y1=rows; X0,X1=tx
    sub=a[y0:y1+1, X0:X1+1].astype(int)
    L=sub.mean(2)
    m=np.zeros(a.shape[:2],np.uint8)
    m[y0:y1+1, X0:X1+1]=(L>thr-40).astype(np.uint8)*255
    col=np.array([np.median(sub[...,c][L>thr+20]) for c in range(3)]).astype(int)
    for (lx0,lx1,ly0,ly1) in (lines or []):
        sl=a[ly0:ly1+1,lx0:lx1+1].mean(2)
        m[ly0:ly1+1,lx0:lx1+1]=np.maximum(m[ly0:ly1+1,lx0:lx1+1],(sl>thr-60).astype(np.uint8)*255)
    m=cv2.dilate(m,np.ones((3,3),np.uint8),iterations=2)
    out=cv2.inpaint(np.ascontiguousarray(a[...,::-1]),m,5,cv2.INPAINT_TELEA)[...,::-1]
    im2=Image.fromarray(out)
    # draw text supersampled: match the cap height of 'S' (rows y0..baseline)
    K=8; W,H=im2.size
    big=Image.new('L',(W*K,H*K),0); d=ImageDraw.Draw(big)
    capH=(y1-y0+1)  # height of the tallest letters incl. ascenders
    size=10
    f=ImageFont.truetype(FONT%weight,size*K)
    bb=d.textbbox((0,0),'Sd',font=f); h=bb[3]-bb[1]
    size=size*capH/(h/K); f=ImageFont.truetype(FONT%weight,int(size*K))
    bb=d.textbbox((0,0),TXT,font=f); w=(bb[2]-bb[0])/K
    if w>maxw:
        f=ImageFont.truetype(FONT%weight,int(size*K*maxw/w)); bb=d.textbbox((0,0),TXT,font=f); w=(bb[2]-bb[0])/K
    cx=(X0+X1)/2 if newlines is None else newlines['cx']
    bS=d.textbbox((0,0),'S',font=f)
    # top of 'S' at y0
    d.text(((cx-w/2)*K-bb[0], (y1+1)*K-bS[3]),TXT,font=f,fill=255)
    for (lx0,lx1,ly) in (newlines or {}).get('l',[]):
        lw=newlines.get('lw',2)
        for x in range(lx0*K,lx1*K):
            t=(x-lx0*K)/((lx1-lx0)*K); t=t if lx0<cx else 1-t   # fades towards the outer end
            d.line([(x,(ly-lw/2)*K),(x,(ly+lw/2)*K)],fill=int(235*min(1,0.25+1.2*t)))
    mask=big.resize((W,H),Image.LANCZOS)
    if color: col=np.array(color)
    colr=Image.new('RGB',(W,H),tuple(int(c) for c in col))
    im2.paste(colr,(0,0),mask)
    im2.save(dst,quality=95)
    print(dst,'text colour',col,'width',round(w),'from',round(cx-w/2),'to',round(cx+w/2))

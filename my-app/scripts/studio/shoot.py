# Takes the pictures. Needs the site running on :3111 and kit.ts bundled first:
#   esbuild scripts/studio/kit.ts --bundle --format=iife --outfile=/tmp/kit.js
#   python3 scripts/studio/shoot.py /tmp/sheet.png - o-discs royale [-w]
# Without -w it only writes the sheet and /tmp/shots.
import sys,json,base64,cv2,numpy as np,time
from playwright.sync_api import sync_playwright
R='./'
P=next((x[2:] for x in sys.argv if x[:2]=='-p'),'3111');RAW=next((x[2:] for x in sys.argv if x[:2]=='-r'),'')
a=[x for x in sys.argv[1:] if x[:1]!='-' or x=='-'];W='-w' in sys.argv;out=a[0];shots=open(R+'scripts/studio/shots.js').read()+chr(10)+open(R+'scripts/studio/sports.js').read();ids=a[2:]
# c-kayak:1 keeps the second camera's picture.
CAM={i.split(':')[0]:int(i.split(':')[1]) for i in ids if ':' in i};ids=[i.split(':')[0] for i in ids]
hook=open(R+'scripts/studio/hook.js').read();kit=open('/tmp/kit.js').read();rows=[]
def keys(g,s):
    for k in filter(None,s.split(',')):
        if k[0]=='-': g.keyboard.up(k[1:])
        elif k[0]=='~': g.wait_for_timeout(int(float(k[1:])*1000))
        elif k[0]=='+': g.keyboard.press(k[1:],delay=120)
        elif k[0]=='@': x,y=k[1:].split(':');g.mouse.move(float(x)*832,float(y)*468)
        else: g.keyboard.down(k)
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    q=b.new_page();JS=json.loads(q.evaluate(shots+";for(const k in shots)shots[k].B=!!shots[k].base;JSON.stringify(shots)"));q.close();ids=ids or list(JS)
    keep=c=None;based={k for k,v in JS.items() if v['B'] and not v.get('game')}
    ids.sort(key=lambda i:(i in based,JS.get(i,{}).get('theme','summer')))
    for id in ids:
        if id.endswith('*'): ids+=[k for k in JS if k.startswith(id[:-1])];continue
        t0=time.time();j=JS[id];th=j.get('theme','summer')
        try:
            if not(keep and j.get('base') is not None or keep and id in based) or keep!=th or id not in based:
                if c: c.close()
                keep=None;c=b.new_context(viewport=dict(width=832,height=468),device_scale_factor=2)
                c.add_init_script("localStorage.setItem('madison-theme','%s')"%th);c.add_init_script(hook);c.add_init_script(kit);c.add_init_script(shots+';window.shots=shots')
                if j.get('store'): c.add_init_script(";".join("localStorage.setItem(%s,%s)"%(json.dumps(k),json.dumps(v)) for k,v in j['store'].items()))
                g=c.new_page();g.on("pageerror",lambda e:print("ERR",str(e)[:300]));g.on("console",lambda m:m.type=='error' and 'ailed to load' not in m.text and print("CON",m.text[:300]))
                sp=j.get('spot') or ([-12300,-600,11,157] if id in based else None)
                g.goto("http://localhost:"+P+"/"+("?spot=walk_%d_%d_%d_%d"%tuple(sp) if sp else ""));g.wait_for_function("()=>window.city&&document.documentElement.dataset.flight==='on'",timeout=90000);g.wait_for_timeout(5000 if sp else 800)
                if id in based: keep=th
            g.evaluate("([j,id])=>{studio.job=shots[id];studio.crowd=!!j.crowd;studio.quiet=!j.cars;studio.play(true);if(j.go)dispatchEvent(new CustomEvent('explore',{detail:j.go}))}",[j,id])
            if j.get('card'):
                try: g.locator(j.get('btn',".starterGo")).first.click(timeout=j.get('cardwait',45)*1000)
                except Exception: print("no card",id)
            keys(g,j.get('keys',''));g.wait_for_timeout(int(j.get('wait',.3 if id in based else 4)*1000))
            if j.get('list'): print(id,json.dumps(g.evaluate("studio.list()"))[:6000])
            g.evaluate("j=>{studio.dots=!!j.dots;studio.cams=j.cams;studio.left=j.n||1;studio.out=[]}",j)
            if j.get('during'): keys(g,j['during'])
            g.wait_for_function("()=>studio.left<=0",timeout=200000);g.wait_for_timeout(200)
            S=g.evaluate("studio.out");L=g.evaluate("studio.last");print(id,round(time.time()-t0),'',flush=True)
            I=[cv2.imdecode(np.frombuffer(base64.b64decode(s.split(',')[1]),np.uint8),1) for s in S]
            K=len(j['cams']);pk=j.get('pick',[0,0]);n=min(pk[0]*K+CAM.get(id,pk[1]),len(I)-1)
            # The untouched picture, for scripts/studio/keep.py to cut to size.
            if RAW: cv2.imwrite(RAW+'/'+j.get('name',id)+'.png',I[n])
            if W or (j.get('keep') and not RAW):
                cv2.imwrite(R+'public/imgs/explore/'+j.get('name',id)+'.webp',cv2.resize(I[n],(832,468),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84]);cv2.imwrite(R+'public/imgs/explore/s/'+j.get('name',id)+'.webp',cv2.resize(I[n],(416,234),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,82])
            for k,i in enumerate(I):
                cv2.imwrite('/tmp/shots/%s_%d.jpg'%(id,k),cv2.resize(i,(832,468),interpolation=cv2.INTER_AREA),[1,93])
                t=cv2.resize(i,(560,315),interpolation=cv2.INTER_AREA);s="%s f%d c%d"%(id,k//K,k%K);cv2.putText(t,s,(6,16),0,.5,(0,0,0),3);cv2.putText(t,s,(6,16),0,.5,(255,255,255),1);rows.append(t)
        except Exception as e: print("FAIL",id,str(e)[:300]);g.screenshot(path='/tmp/fail.png')
while len(rows)%4: rows.append(rows[0]*0)
if rows: cv2.imwrite(out,np.vstack([np.hstack(rows[i:i+4]) for i in range(0,len(rows),4)]))

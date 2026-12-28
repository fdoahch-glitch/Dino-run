import re,json,os,sys,shutil
src,out=sys.argv[1],sys.argv[2]
# lo que subió el editor de Windows (cambios_editor.js) no se genera aquí: se conserva
_ed=out+'/cambios_editor.js';_ed=open(_ed,'rb').read() if os.path.exists(_ed) else None
shutil.rmtree(out,ignore_errors=True);os.makedirs(out+'/js');os.makedirs(out+'/three')
if _ed is not None:open(out+'/cambios_editor.js','wb').write(_ed)
s=open(src,encoding='utf-8').read()
# 1) Three.js: módulos a archivos + importmap estático
tag='<script type="application/json" id="drThreeZip">'
i=s.index(tag);j=s.index('</script>',i)
mods=json.loads(s[i+len(tag):j])
imports={}
for k,v in mods.items():
    fn='three/'+(k.replace('/','_') if k!='three' else 'three.module.js')
    if not fn.endswith('.js'):fn+='.js'
    open(out+'/'+fn,'w',encoding='utf-8').write(v); imports[k]='./'+fn
lstart=s.index('<script>',j); lend=s.index('</script>',lstart)+9
loader=s[lstart:lend]; assert 'drThreeZip' in loader
newloader=('<script type="importmap">'+json.dumps({'imports':imports})+'</script>\n'
 '<script>window.DR_THREE_EMBEDDED={modules:'+json.dumps(list(mods))+',coreEmbedded:true,load:function(n){return import(n)}};</script>')
s=s[:i]+'<script type="application/json" id="drThreeZip">{}</script>'+s[j+9:lstart]+newloader+s[lend:]
# 2) scripts grandes a archivos
n=0;res=[];pos=0
for m in re.finditer(r'<script([^>]*)>',s):
    if m.start()<pos:continue
    end=s.index('</script>',m.end());body=s[m.end():end];attrs=m.group(1)
    if len(body)<100000:continue
    n+=1;idm=re.search(r'id="([^"]+)"',attrs);name=(idm.group(1) if idm else 'bloque%d'%n)
    if 'application/octet-stream' in attrs:
        js='(function(){var s=document.createElement("script");s.type="application/octet-stream";s.id=%s;s.textContent=%s;document.head.appendChild(s)})();'%(json.dumps(name),json.dumps(body))
        rep='<script src="js/%s.js"></script>'%name
    elif 'type="module"' in attrs:
        js=body;rep='<script type="module" src="js/%s.js"%s></script>'%(name,(' id="%s"'%name) if idm else '')
    else:
        assert 'type=' not in attrs,attrs
        js=body;rep='<script src="js/%s.js"%s></script>'%(name,(' id="%s"'%name) if idm else '')
    open(out+'/js/%s.js'%name,'w',encoding='utf-8').write(js)
    res.append(s[pos:m.start()]+rep);pos=end+9
res.append(s[pos:]);s=''.join(res)
open(out+'/index.html','w',encoding='utf-8').write(s)
# 3) diseño jurásico: módulos, estilos y dibujos sueltos en jur/
_j=os.path.join(os.path.dirname(os.path.abspath(__file__)),'jurasico')
if os.path.isdir(_j):shutil.copytree(_j,out+'/jur',ignore=shutil.ignore_patterns('LEEME.md','marco.html'))
# 4) efectos de sonido sueltos en sonidos/
import glob
os.makedirs(out+'/sonidos',exist_ok=True)
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sonidos','*.ogg'))):shutil.copy(f,out+'/sonidos/')
tot=0
for r,_,fs in os.walk(out):
    for f in fs:
        z=os.path.getsize(os.path.join(r,f));tot+=z
        if z>1e6:print(f,round(z/1e6,1),'MB')
print('index',round(len(s.encode())/1e6,2),'MB total',round(tot/1e6,1))

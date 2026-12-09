import asyncio,sys,json,time
from playwright.async_api import async_playwright
NIV=int(sys.argv[1]); MODE=sys.argv[2]; FMT=sys.argv[3]; SEC=int(sys.argv[4]) if len(sys.argv)>4 else 60
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        vp={'width':390,'height':780} if FMT=='portrait' else {'width':844,'height':390}
        c=await b.new_context(viewport=vp,has_touch=True,is_mobile=True); pg=await c.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:160]))
        cdp=await c.new_cdp_session(pg)
        await pg.goto(f'http://localhost:8771/?niveau={NIV}&mode={MODE}'); await pg.wait_for_function('window.__pret',timeout=30000); await pg.wait_for_timeout(800)
        async def tch(t,x,y): await cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y}] if t!='touchEnd' else []})
        t0=time.time(); fins=[]; taps=0
        while time.time()-t0<SEC:
            st=await pg.evaluate("""()=>{const j=__m.jeu; if(!j||j.fini) return {fini:1,fin:window.__fin}; 
              const s=j.sorties.filter(s=>!s.touche).map(s=>({t:s.type,p:j.posSortie(s)}));
              return {phase:j.phase,s,z:j.phase==='arrosage'?j.zoneArrosage():null,n:j.arrosoir&&j.arrosoir.niveau,tient:j.arrosoir&&j.arrosoir.tient}}""")
            if st.get('fini'):
                fins.append({'score':(st.get('fin') or {}).get('score'),'gagne':(st.get('fin') or {}).get('gagne'),'etoiles':(st.get('fin') or {}).get('etoiles')})
                await pg.evaluate("()=>{window.__fin=null; __m.lancer(%d,'%s')}"%(NIV,MODE)); await pg.wait_for_timeout(600); continue
            if st['phase']=='arrosage':
                z=st['z']
                if not st['tient']: await tch('touchStart',vp['width']/2,vp['height']/2)
                elif z and st['n']>=(z[0]+z[1])/2: await tch('touchEnd',0,0)
                await pg.wait_for_timeout(60); continue
            cibles=[s for s in st['s'] if s['t'] in ('fruit','or','coco','merle')]
            if not cibles: await pg.wait_for_timeout(80); continue
            s=cibles[0]; x,y=s['p']['x'],s['p']['y']
            if s['t']=='merle':
                await tch('touchStart',x-50,y)
                for i in range(1,6): await tch('touchMove',x-50+i*20,y); await pg.wait_for_timeout(10)
                await tch('touchEnd',0,0)
            else:
                await tch('touchStart',x,y); await tch('touchEnd',0,0)
            taps+=1; await pg.wait_for_timeout(110)
        rap=await pg.evaluate("""()=>{try{const f=KwFX._derniere; const m=f.iakwfx({jeu:'rekolt-la'}).maitre({auto:true,journal:false}); const q=m.rapport(); return {plaisir:q.plaisir,verdict:q.verdict,insuf:q.mesureInsuffisante,comp:q.composantes.map(x=>x.id+' '+x.note).join(' | ')}}catch(e){return {err:String(e)}}}""")
        print(json.dumps({'niv':NIV,'mode':MODE,'fmt':FMT,'taps':taps,'fins':fins,'rapport':rap,'errs':errs}))
        await b.close()
asyncio.run(main())

"""Review chapters 28–31 in real Chrome; --record captures the actual shared player to H.264."""
import argparse
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
CHAPTERS={28:('matrix-operations',['permuted-rows','inverse-product','fit-residual'],'lup-row-history'),29:('linear-programming',['feasible-polygon','min-cost-flow'],None),30:('polynomials-and-fft',['convolution-fold'],'fft-butterfly-pair'),31:('number-theoretic-algorithms',['linear-period','crt-coordinates','witness-chain'],None)}
TRACE='''const proto=CanvasRenderingContext2D.prototype, clear=proto.clearRect, text=proto.fillText;
proto.clearRect=function(...a){this.canvas.trace=[];return clear.apply(this,a)};
proto.fillText=function(s,x,y,...rest){this.canvas.trace?.push([s,Math.round(x*10)/10,Math.round(y*10)/10]);return text.call(this,s,x,y,...rest)};'''

def dock(d,n):
    d.page.wait_for_function('v=>{const e=document.querySelector(v[0]);return e?.dataset.step===String(v[1])&&e.dataset.docked==="true"}',arg=['[data-demo-id="'+d.get_attribute('data-demo-id')+'"]',n])

def focus(el):
    el.evaluate('e=>window.scrollTo({top:scrollY+e.getBoundingClientRect().top-88,behavior:"instant"})')

def shot(el,path):
    focus(el); el.screenshot(path=path,animations='allow')

def run(browser,num,record):
    slug,plates,id=CHAPTERS[num]; base=f'http://127.0.0.1:5197/clrs/{num}-{slug}'; sub=base.replace('5197/','5198/algorithm_pratices_web/')
    folder=ROOT/'review'/f'clrs-{num}';folder.mkdir(parents=True,exist_ok=True)
    selector=f'[data-demo-id="{id}"]'; last=8 if num==28 else 7; critical=6 if num==28 else 5
    report={'page':base,'base_page':sub,'views':{}}
    for w in (320,1280):
        for theme in ('light','dracula'):
            view=f'{w}-{theme}'; context=browser.new_context(viewport={'width':w,'height':850},device_scale_factor=2 if w==320 else 1,reduced_motion='reduce',color_scheme='light' if theme=='light' else 'dark')
            context.route_web_socket('**/*',lambda ws: None)
            context.add_init_script(f"localStorage.setItem('sft-theme','{theme}');"+TRACE)
            page=context.new_page();page.goto(base); page.locator('article').first.wait_for();page.evaluate('document.fonts.ready'); report['views'][view]={}
            for plate in plates:
                key=f'{num}-{plate}';image=page.locator(f'img[src$="/{key}.svg"]'); fig=image.locator('xpath=ancestor::figure[1]');focus(fig);image.evaluate('i=>i.decode()');shot(fig,folder/f'{key}-{view}.png'); report['views'][view][key]=[image.get_attribute('alt'),image.bounding_box()['width']]
            if num==29:
                table=page.locator('.reading-table').filter(has_text='松上界：');shot(table,folder/f'29-duality-certificate-table-{view}.png');report['views'][view]['duality']=table.inner_text(); assert table.evaluate('n=>n.scrollWidth-n.clientWidth')<2
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');assert page.evaluate('document.documentElement.dataset.theme')==theme
            if id:
                d=page.locator(selector); canvas=d.locator('canvas'); canvas.wait_for();dock(d,1); page.locator(f'a[href="#{id}"]').click();page.wait_for_timeout(200);dock(d,1);assert d.get_attribute('data-running')=='false'
                states=[]
                for j in range(1,last+1):
                    if j>1: canvas.press('ArrowRight');dock(d,j)
                    states.append({'caption':d.locator('.clrs-demo__caption').inner_text(),'canvas':canvas.evaluate('c=>c.trace')})
                    if j in (1,critical-1,critical,last) or (num==30 and j==6): shot(d.locator('.clrs-demo__figure'),folder/f'{id}-step{j}-{view}.png')
                if w==1280 and theme=='light':report['states']=states
                assert d.get_by_role('button',name='重播动画').is_visible(); canvas.press('ArrowLeft');dock(d,last-1);assert canvas.evaluate('c=>c.trace')==states[last-2]['canvas'];d.get_by_role('button',name='下一步').click();dock(d,last)
                d.get_by_role('button',name='重播动画').click();dock(d,2);d.get_by_role('button',name='暂停').click();d.get_by_role('button',name='重置').click();dock(d,1);assert canvas.evaluate('c=>c.trace')==states[0]['canvas']
                for j in range(2,critical):canvas.press('ArrowRight');dock(d,j)
                d.get_by_role('checkbox').check()
                play=d.locator('.clrs-demo__play')
                play.evaluate('(b,ms)=>new Promise(done=>{b.click();setTimeout(()=>{b.click();requestAnimationFrame(done)},ms)})',835 if num==28 else 695)
                assert (d.get_attribute('data-docked'),d.get_attribute('data-running'))==('false','false'),(view,d.inner_text())
                trace=canvas.evaluate('c=>c.trace');page.wait_for_timeout(250)
                assert trace==canvas.evaluate('c=>c.trace')
                shot(d.locator('.clrs-demo__figure'),folder/f'{id}-motion-{view}.png')
                report['views'][view]['paused_midframe']=trace
                d.locator('summary').click();fb=d.locator('.clrs-demo__fallback');fb.locator('img').evaluate('i=>i.decode()');shot(fb,folder/f'{id}-static-{view}.png');assert len(fb.inner_text())>150
            context.close()
    if id:
        ctx=browser.new_context(viewport={'width':320,'height':850});ctx.add_init_script('const real=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(t,...r){return t==="2d"?null:real.call(this,t,...r)};');pg=ctx.new_page();pg.goto(sub+'#'+id);wrapper=pg.locator('#'+id);im=wrapper.locator('img');focus(wrapper);im.evaluate('i=>i.decode()');assert not wrapper.locator('canvas').is_visible() and not wrapper.locator('summary').count();shot(wrapper,folder/f'{id}-no-canvas-subpath.png');report['no_canvas']=im.evaluate('i=>i.currentSrc');ctx.close()
    journal=folder/'observations.json'
    journal.write_text(json.dumps(report,ensure_ascii=False,indent=1))
    if id and record:
        report['recording']=video(browser,base,sub,id,selector,num,last,critical,folder)
        journal.write_text(json.dumps(report,ensure_ascii=False,indent=1))
    print(f'{num}: {folder}',flush=True)

def video(browser,base,sub,id,selector,num,last,critical,folder):
    dest=ROOT/'public/clrs/media'/f'{num}-{id}.mp4'
    with TemporaryDirectory() as tmp:
        size={'width':1120,'height':808}
        ctx=browser.new_context(viewport=size,record_video_dir=tmp,record_video_size=size,reduced_motion='no-preference')
        # Other chapters are edited on this same dev server during acceptance. Do not let
        # its hot-update socket reload the real chapter in the middle of a recording.
        ctx.route_web_socket('**/*',lambda ws: None)
        pg=ctx.new_page();pg.goto(base);d=pg.locator(selector)
        d.locator('canvas').wait_for();focus(d);dock(d,1)
        t0=monotonic();pg.wait_for_timeout(750)
        d.get_by_role('button',name='播放动画').click();pg.mouse.move(10,790)
        pg.wait_for_function('a=>{const d=document.querySelector(a[0]);return d?.dataset.step===String(a[1])&&d.dataset.docked==="false"}',arg=[selector,critical],timeout=40000)
        pg.wait_for_timeout(835 if num==28 else 695)
        mid=monotonic()-t0
        dock(d,last);pg.wait_for_timeout(1350);duration=monotonic()-t0
        assert d.get_attribute('data-running')=='false'
        v=pg.video;ctx.close()
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y','-sseof',f'-{duration:.3f}',
                        '-i',str(v.path()),'-an','-c:v','libx264','-crf','19','-preset','fast','-pix_fmt','yuv420p',
                        '-movflags','+faststart',str(dest)],check=True)
    ctx=browser.new_context(viewport=size);ctx.route_web_socket('**/*',lambda ws: None)
    pg=ctx.new_page();pg.goto(sub);d=pg.locator(selector);d.locator('canvas').wait_for()
    pg.locator(f'a[href="#{id}"]').click()
    pg.wait_for_function('s=>document.querySelector(s)?.dataset.running==="true"',arg=selector)
    link=pg.locator(f'a[href$="/{dest.name}"]');href=link.evaluate('a=>a.href')
    assert '/algorithm_pratices_web/clrs/media/' in href
    if link.get_attribute('target')=='_blank':
        with ctx.expect_page() as opened: link.click()
        player=opened.value
    else:
        link.click();player=pg
    v=player.locator('video');v.wait_for()
    v.evaluate('v=>{v.muted=true;return v.play()}')
    player.wait_for_function('document.querySelector("video").currentTime>.2')
    meta=v.evaluate('v=>[v.videoWidth,v.videoHeight,v.duration]')
    v.evaluate('(v,t)=>new Promise(r=>{v.pause();v.onseeked=r;v.currentTime=t})',mid)
    player.wait_for_timeout(150);v.screenshot(path=folder/f'{id}-mp4-mid.png');ctx.close()
    return {'source':base,'url':href,'h264_dimensions_duration':meta,'mid_seconds':mid}

if __name__=='__main__':
    args=argparse.ArgumentParser();args.add_argument('chapter',type=int,choices=CHAPTERS);args.add_argument('--record',action='store_true');arg=args.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome');run(browser,arg.chapter,arg.record);browser.close()

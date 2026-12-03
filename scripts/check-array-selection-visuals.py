"""Visual acceptance and real-page H.264 captures, scoped to a single chapter (06–09).

Requires Python Playwright, a Chrome installation, and imageio-ffmpeg. Pass a chapter
number, optionally --record to capture MP4; screenshots and draw-call samples go to review/.
"""
import argparse
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from time import monotonic

import imageio_ffmpeg
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CHAPTERS = {
    '06': ('heapsort', [('heap-active-prefix', 3, 10), ('heap-increase-key', 2, 5)], ['06-heap-tree']),
    '07': ('quicksort', [('three-way-recheck', 3, 10)], ['07-first-pivot']),
    '08': ('sorting-in-linear-time', [('counting-backfill', 1, 17)], ['08-comparison-tree', '08-radix-passes']),
    '09': ('medians-and-order-statistics', [('select-pivot-return', 5, 11)], ['09-rank-update', '09-median-row']),
}
TRACE = '''
const ctx=CanvasRenderingContext2D.prototype;
const clear=ctx.clearRect, text=ctx.fillText;
ctx.clearRect=function(...args){this.canvas.drawn=[];return clear.apply(this,args)};
ctx.fillText=function(s,x,y,...args){if(this.canvas.drawn)this.canvas.drawn.push([String(s),+x.toFixed(1),+y.toFixed(1)]);return text.call(this,s,x,y,...args)};
'''

def center(el):
    el.evaluate("e=>{const r=e.getBoundingClientRect();window.scrollTo({top:window.scrollY+r.top-74,behavior:'instant'})}")

def arrived(el, step):
    # Longest clip (counting sort) contains 16 deliberate inter-step reading holds.
    el.page.wait_for_function('(a)=>{const d=document.querySelector(a[0]);return d?.dataset.step===String(a[1]) && d.dataset.docked==="true"}', arg=[f'[data-demo-id="{el.get_attribute("data-demo-id")}"]', step],timeout=60000)

def samples(el):
    return el.locator('canvas').evaluate('c=>c.drawn')

def capture_buckets(page, folder, width, theme):
    table=page.get_by_role('table').filter(has_text='桶号').filter(has_text='0.12').first
    expected=['空','0.12、0.17','0.21、0.23、0.26','0.39','空','空','0.68','0.72、0.78','空','0.94']
    assert table.locator('tbody tr td:nth-child(2)').all_text_contents()==expected
    table.evaluate("async e=>{e.scrollIntoView({block:'center',behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}")
    box=table.bounding_box(); assert box['y']>=100 and box['y']+box['height']<=850
    page.screenshot(path=folder/f'buckets-{width}-{theme}.png')

def chapter_checks(browser, chapter, record, only):
    slug, demos, plates = CHAPTERS[chapter]
    url = f'http://127.0.0.1:5197/clrs/{chapter}-{slug}'
    sub = url.replace('5197/clrs', '5198/algorithm_pratices_web/clrs')
    folder = ROOT/'review'/f'clrs-{chapter}'; folder.mkdir(parents=True,exist_ok=True)
    report = {'url':url,'subpath':sub,'plates':{},'demos':{}}
    if only:
        demos = [demo for demo in demos if demo[0] == only]
        if not demos: raise ValueError(f'No such demo in chapter {chapter}: {only}')
        plates = []
        report = json.loads((folder/f'{chapter}-visual-checks.json').read_text())
    for width in (320,1280):
        for theme in ('light','dracula'):
            context = browser.new_context(viewport={'width':width,'height':850},device_scale_factor=2 if width==320 else 1,reduced_motion='reduce',color_scheme='dark' if theme=='dracula' else 'light')
            context.route_web_socket('**/*', lambda socket: None)
            context.add_init_script(f"localStorage.setItem('sft-theme','{theme}');"+TRACE)
            page=context.new_page(); page.goto(url); page.locator(f'[data-demo-id="{demos[0][0]}"] canvas').wait_for()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            for plate in plates:
                img=page.locator(f'img[src$="/{plate}.svg"]'); fig=img.locator('xpath=ancestor::figure[1]'); center(fig); img.evaluate('i=>i.decode()'); fig.screenshot(path=folder/f'{plate}-{width}-{theme}.png'); report['plates'].setdefault(plate,[]).append([width,theme,img.bounding_box()['width']])
            if chapter=='08':
                capture_buckets(page,folder,width,theme)
            for id,mid,last in demos:
                el=page.locator(f'[data-demo-id="{id}"]'); canvas=el.locator('canvas'); canvas.wait_for(); center(el); arrived(el,1)
                # Explicit fragment, reduced motion: do not start even when the figure is visible.
                page.locator(f'a[href="#{id}"]').first.click(); page.wait_for_timeout(180); arrived(el,1); assert el.get_attribute('data-running')=='false'
                states=[]
                for n in range(1,last+1):
                    if n>1: canvas.press('ArrowRight'); arrived(el,n)
                    states.append({'caption':el.locator('.clrs-demo__caption').inner_text(),'draw':samples(el)})
                    if n==mid+1: center(el); page.screenshot(path=folder/f'{id}-{width}-{theme}.png')
                assert el.get_by_role('button',name='重播动画').is_visible(); assert el.get_by_role('button',name='下一步').is_disabled()
                canvas.press('ArrowLeft'); arrived(el,last-1); el.get_by_role('button',name='下一步').click(); arrived(el,last); assert samples(el)==states[-1]['draw']
                canvas.press('Home'); arrived(el,1); assert samples(el)==states[0]['draw']; canvas.press('End'); arrived(el,last)
                el.get_by_role('button',name='重播动画').click(); arrived(el,2); el.get_by_role('button',name='暂停').click(); assert el.get_attribute('data-running')=='false'
                el.get_by_role('button',name='重置').click(); arrived(el,1)
                # Opt into motion only for this figure. Pause inside the selected transition.
                for _ in range(mid-1): canvas.press('ArrowRight')
                arrived(el,mid); el.get_by_role('checkbox').check(); canvas.press(' '); page.wait_for_timeout(415); canvas.press(' ')
                assert el.get_attribute('data-running')=='false' and el.get_attribute('data-docked')=='false'; paused=samples(el); page.wait_for_timeout(220); assert samples(el)==paused and paused!=states[mid-1]['draw']
                center(el); page.screenshot(path=folder/f'{id}-motion-{width}-{theme}.png')
                canvas.press('ArrowLeft'); arrived(el,mid); assert samples(el)==states[mid-1]['draw']
                canvas.press('ArrowRight'); arrived(el,mid+1); assert samples(el)==states[mid]['draw']
                if width==1280 and theme=='light': report['demos'][id]={'steps':states,'paused_motion':paused}
            context.close()
    for id,mid,last in demos:
        ctx=browser.new_context(reduced_motion='reduce'); ctx.add_init_script("HTMLCanvasElement.prototype.getContext=function(){return null}")
        pg=ctx.new_page(); pg.goto(f'{sub}#{id}'); wrapper=pg.locator('#'+id); wrapper.locator('img').first.wait_for(); wrapper.locator('img').first.evaluate('i=>i.decode()'); assert not wrapper.locator('canvas').is_visible(); assert wrapper.get_by_text('查看静态图与步骤').count()==0; assert len(wrapper.inner_text())>65
        ctx.close()
        if record: record_page(browser,id,mid,last,chapter,url,sub,folder,report['demos'][id])
    (folder/f'{chapter}-visual-checks.json').write_text(json.dumps(report,ensure_ascii=False,indent=1))

def record_page(browser,id,mid,last,chapter,url,sub,folder,report):
    dest=ROOT/'public/clrs/media'/f'{chapter}-{id}.mp4'; ff=imageio_ffmpeg.get_ffmpeg_exe()
    with TemporaryDirectory() as tmp:
        ctx=browser.new_context(viewport={'width':1120,'height':860},record_video_dir=tmp,record_video_size={'width':1120,'height':860},reduced_motion='no-preference')
        # Don't let another chapter's Vite hot reload interrupt this real-page take.
        ctx.route_web_socket('**/*', lambda socket: None)
        pg=ctx.new_page(); pg.goto(url); el=pg.locator(f'[data-demo-id="{id}"]'); canvas=el.locator('canvas'); canvas.wait_for(); center(el); arrived(el,1)
        start=monotonic(); pg.wait_for_timeout(650); canvas.press(' ')
        # Witness the desired transition in the continuously captured page.
        pg.wait_for_function('(a)=>{const e=document.querySelector(a[0]);return e?.dataset.step===String(a[1]) && e.dataset.docked==="false"}',arg=['[data-demo-id="'+id+'"]',mid+1]); pg.wait_for_timeout(440); stamp=monotonic()-start
        arrived(el,last); pg.wait_for_timeout(900); assert el.get_attribute('data-running')=='false'; length=monotonic()-start; video=pg.video; ctx.close()
        subprocess.run([ff,'-loglevel','error','-y','-sseof',f'-{length:.3f}','-i',str(video.path()),'-an','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',str(dest)],check=True)
    # Open the served MP4, play it, then seek to the recorded action; do not substitute a source-canvas image.
    ctx=browser.new_context(viewport={'width':1120,'height':860}); pg=ctx.new_page(); pg.goto(sub+'#'+id); el=pg.locator(f'[data-demo-id="{id}"]'); el.locator('canvas').wait_for(); pg.wait_for_function('(s)=>document.querySelector(s)?.dataset.running==="true"',arg='[data-demo-id="'+id+'"]'); link=pg.locator(f'a[href$="/{chapter}-{id}.mp4"]').first; video_url=link.evaluate('a=>a.href'); assert 'algorithm_pratices_web/clrs/media/' in video_url; pg.goto(video_url,wait_until='commit'); v=pg.locator('video'); v.wait_for(); v.evaluate('v=>{v.muted=true;return v.play()}'); pg.wait_for_function('document.querySelector("video").currentTime>.2'); v.evaluate('(v,t)=>new Promise(r=>{v.pause();v.onseeked=r;v.currentTime=t})',stamp); pg.wait_for_timeout(140); v.screenshot(path=folder/f'{id}-mp4-motion.png'); report['video']={'url':video_url,'seconds':v.evaluate('v=>v.duration'),'motion_second':stamp,'dimensions':v.evaluate('v=>[v.videoWidth,v.videoHeight]')}; ctx.close()

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('chapter',choices=list(CHAPTERS)); p.add_argument('--record',action='store_true'); p.add_argument('--only',help='Recapture one repaired demo; keep accepted chapter evidence.'); args=p.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome'); chapter_checks(browser,args.chapter,args.record,args.only); browser.close()

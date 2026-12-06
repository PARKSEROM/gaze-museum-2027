"""Render the two submission films. Usage: python video/final-render.py FFMPEG WORK
Generate narration in WORK first with final-voice.ps1. Screens are in final-assets.
"""
import csv
import json
import subprocess
import sys
import wave
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

video = Path(__file__).resolve().parent
assets = video / 'final-assets'
ffmpeg = str(Path(sys.argv[1]).resolve())
work = Path(sys.argv[2]).resolve()
scenes = json.loads((video/'final-scenes.json').read_text(encoding='utf-8-sig'))
ink, green, cream = '#233a35', '#416758', '#faf8ef'

def font(size, bold=False):
    return ImageFont.truetype('C:/Windows/Fonts/'+('malgunbd.ttf' if bold else 'malgun.ttf'), size)

def wrap(draw, value, face, width):
    lines=['']
    for word in value.split():
        trial=(lines[-1]+' '+word).strip()
        if draw.textlength(trial,font=face)>width and lines[-1]:
            lines.append(word)
        else:
            lines[-1]=trial
    return lines

def csv_preview(tag):
    with (assets/(tag+'.csv')).open(encoding='utf-8-sig',newline='') as file:
        table=list(csv.reader(file))
    row=next(r for r in table[1:] if any('처음에는' in c for c in r))
    im=Image.new('RGB',(1110,510),'#ffffff')
    draw=ImageDraw.Draw(im)
    draw.text((28,16),'수업 전체 CSV   /   실제 내려받은 시연 자료',font=font(23,True),fill=green)
    if tag=='before':
        draw.text((28,64),'열 순서',font=font(23),fill=ink)
        for i,h in enumerate(table[0]):
            x=32+(i//7)*354
            y=114+(i%7)*51
            draw.text((x,y),f'{i+1:02}   {h}',font=font(22),fill=ink)
    else:
        y=73
        for label,value in zip(table[0][:5],row[:5]):
            draw.line((26,y,1080,y),fill='#cdd9cd')
            draw.text((30,y+12),label,font=font(23,True),fill=green)
            lines=wrap(draw,value,font(25),775)
            draw.multiline_text((286,y+10),'\n'.join(lines),font=font(25),fill=ink,spacing=3)
            y+=max(60,len(lines)*34+18)
    return im

def draw_scene(kind,i,scene):
    section,title,caption,asset,_=scene
    im=Image.new('RGB',(1280,720),cream)
    d=ImageDraw.Draw(im)
    d.text((44,16),section,font=font(21,True),fill=green)
    d.text((1240,18),f'{i+1:02} / {len(scenes[kind]):02}',anchor='ra',font=font(19),fill=green)
    d.text((40,49),title,font=font(39,True),fill=ink)
    source=csv_preview(asset.split('-')[0]) if asset.endswith('-csv') else Image.open(assets/(asset+'.png')).convert('RGB')
    if asset=='after-mobile':
        # Pair the complete mobile view with a close-up of its actual instruction.
        mobile=ImageOps.contain(source,(500,480))
        im.paste(mobile,(145,120))
        d.text((650,241),'작품 바로 아래',font=font(23),fill=green)
        for j,line in enumerate(['눈길이 간 곳을 그림에서','톡 눌러 보세요.','다시 누르면 표시가 옮겨져요.']):
            d.text((645,291+j*53),line,font=font(32,True),fill=ink)
    else:
        if asset=='after-friend':
            source=source.crop((0,0,source.width,min(730,source.height)))
        picture=ImageOps.contain(source,(1160,487))
        im.paste(picture,((1280-picture.width)//2,116+(487-picture.height)//2))
    d.rectangle((0,619,1280,720),fill=ink)
    lines=wrap(d,caption,font(26),1180)
    d.multiline_text((45,638),'\n'.join(lines),font=font(26),fill='white',spacing=3)
    return im

def run(*args):
    subprocess.run([ffmpeg,'-hide_banner','-loglevel','error','-y',*map(str,args)],check=True)

for kind,items in scenes.items():
    clips=[]
    for i,scene in enumerate(items):
        base=work/f'{kind}-{i}'
        frame=base.with_suffix('.png')
        sound=base.with_suffix('.wav')
        clip=base.with_suffix('.mp4')
        draw_scene(kind,i,scene).save(frame)
        with wave.open(str(sound)) as w:
            seconds=w.getnframes()/w.getframerate()+0.55
        run('-loop','1','-framerate','12','-i',frame,'-i',sound,'-af','apad','-t',f'{seconds:.3f}',
            '-c:v','libx264','-preset','veryfast','-tune','stillimage','-crf','19','-pix_fmt','yuv420p',
            '-c:a','aac','-ar','44100','-b:a','96k',clip)
        clips.append(clip)
    listing=work/f'{kind}-clips.txt'
    listing.write_text(''.join("file '"+c.as_posix()+"'\n" for c in clips),encoding='utf-8')
    output=video/('과정영상_최종.mp4' if kind=='process' else '트레일러_최종.mp4')
    run('-f','concat','-safe','0','-i',listing,'-c','copy','-movflags','+faststart',output)
    run('-i',output,'-f','null','-')
    print(output.name,output.stat().st_size,flush=True)

"""Generate only missing book chapters; save exact timestamps, never regenerate silently."""
import argparse,base64,hashlib,json,ssl,urllib.request,urllib.error
from pathlib import Path
root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--chapter',type=int);p.add_argument('--voice');a=p.parse_args()
k=next(l.split('=',1)[1].strip().strip('\"\x27') for l in (root/'.env.elevenlabs.local').read_text().splitlines() if l.startswith('ELEVENLABS_API_KEY='))
ctx=ssl.create_default_context(cafile='/etc/ssl/cert.pem');voice_config=json.loads((root/'scripts/learning-voices.json').read_text());rotation=voice_config['rotation']
cache=root/'work/book-audio';cache.mkdir(parents=True,exist_ok=True)
def quota():
 req=urllib.request.Request('https://api.elevenlabs.io/v1/user/subscription',headers={'xi-api-key':k})
 with urllib.request.urlopen(req,context=ctx,timeout=25) as r:return json.load(r)
books=json.loads((root/'scripts/books-source.json').read_text());index=json.loads((root/'public/audio-index.json').read_text());timings=json.loads((root/'scripts/reading-audio-timings.json').read_text())
for b in books:
 for c in b['chapters']:
  if a.chapter and c['number']!=a.chapter:continue
  voice=a.voice or rotation[(c['number']-1)%len(rotation)]['id']
  voice_name=next((v['name'] for v in rotation if v['id']==voice), {'IKne3meq5aSn9XLyUdCD':'Charlie','CwhRBWXzGAHq8TQ4Fs17':'Roger'}.get(voice,'法语男声'))
  paragraphs=[' '.join(s['fr'] for s in p) for p in c['paragraphs']];text='\n\n'.join(paragraphs)
  existing=index['recordings'].get(text)
  if existing and (root/'public'/existing['src']).exists():
   print('Reusing matching chapter',c['id'],flush=True);continue
  name=hashlib.sha256((voice+'|'+text).encode()).hexdigest()[:20];meta=cache/(name+'.json');file=root/'public/audio'/(name+'.mp3')
  if not meta.exists():
   q=quota();remaining=q['character_limit']-q['character_count']
   # The provider enforces the account ceiling. Explicitly refuse overage-enabled accounts.
   if q.get('can_extend_character_limit'):raise SystemExit('Overage setting requires inspection before generation')
   known=[json.loads(f.read_text()) for f in cache.glob('*.json')];factor=max([float(r['cost'])/r['characters'] for r in known if r.get('cost')]+[.4])
   if remaining<len(text)*factor+2:raise SystemExit('Insufficient existing credits; no request sent')
   body={'text':text,'model_id':'eleven_multilingual_v2','language_code':'fr','voice_settings':voice_config['settings']}
   req=urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/'+voice+'/with-timestamps?output_format=mp3_44100_128',data=json.dumps(body).encode(),headers={'xi-api-key':k,'Content-Type':'application/json'},method='POST')
   try:
    with urllib.request.urlopen(req,context=ctx,timeout=120) as r:d=json.load(r);cost=r.headers.get('character-cost')
   except urllib.error.HTTPError as e:raise SystemExit('Generation stopped '+str(e.code)+' '+e.read().decode()[:240])
   audio=base64.b64decode(d.pop('audio_base64'));file.write_bytes(audio);result={'chapter':c['id'],'characters':len(text),'cost':cost,'voiceId':voice,**d};meta.write_text(json.dumps(result))
   print(json.dumps({'generated':c['id'],'characters':len(text),'cost':cost}),flush=True)
  result=json.loads(meta.read_text());alignment=result['alignment'];spoken=''.join(alignment['characters'])
  if spoken!=text:raise SystemExit('Alignment mismatch; cached audio retained; do not regenerate')
  starts=[];offset=0;src='audio/'+name+'.mp3'
  for paragraph in paragraphs:
   starts.append(0 if not offset else max(0,alignment['character_start_times_seconds'][offset]-.06));offset+=len(paragraph)+2
  index['recordings'][text]={'src':src,'voice':'male','voiceId':voice,'voiceName':voice_name,'paragraphStarts':starts}
  # Nested sentence clips may overlap at padding edges; each clip uses the exact source recording.
  offset=0
  for paragraph in c['paragraphs']:
   for row in paragraph:
    fr=row['fr'];first=offset;last=offset+len(fr)-1
    record={'src':src,'start':round(max(0,alignment['character_start_times_seconds'][first]-.035),3),'end':round(alignment['character_end_times_seconds'][last]+.035,3),'clipKind':'book-sentence','articleId':c['id'],'voice':'male','voiceName':voice_name}
    index['recordings'].setdefault(fr,record);offset+=len(fr)+1
   offset+=1
  duration=alignment['character_end_times_seconds'][-1]
  timings[c['id']]={'paragraphs':paragraphs,'src':src,'paragraphStarts':starts,'duration':duration,'method':'ElevenLabs exact character timestamps','voiceId':voice}
  (root/'public/audio-index.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':')));(root/'scripts/reading-audio-timings.json').write_text(json.dumps(timings,ensure_ascii=False,indent=2))
q=quota();(cache/'quota-latest.json').write_text(json.dumps(q));print(json.dumps({'used':q['character_count'],'limit':q['character_limit'],'remaining':q['character_limit']-q['character_count']}),flush=True)

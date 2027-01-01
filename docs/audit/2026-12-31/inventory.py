"""Run at repo root with python3. Reads content, writes nothing. Pipe to a temporary file for comparison."""
import json, collections, re
from pathlib import Path
def read(p): return json.loads(Path('content',p+'.json').read_text())
def summary(i):
    # Visible stem, notation and options, preserving option order. No response or feedback.
    return json.dumps([i['prompt'],i.get('music'),i.get('score'),i['answer']['kind'],
                       [o['label'] for o in i['answer'].get('options',[])]],sort_keys=True)
def groups(a):
    yield a
    for x in a.get('parts',[]):yield from groups(x['answer'])
def tuplet_sizes(x):
    if isinstance(x,dict):
        if x.get('kind')=='tuplet':
            yield (x.get('actual'),'/'.join(sorted(set(e['duration']['value'] for e in x['events']))))
        for v in x.values():yield from tuplet_sizes(v)
    elif isinstance(x,list):
        for v in x:yield from tuplet_sizes(v)
outcomes=read('syllabus/abrsm-2020-outcomes')['outcomes']
for g in range(1,6):
    gid='grade-'+str(g)
    path=read('path/'+gid)['nodes']
    templates=read('exercises/templates/'+gid)['templates']
    exam=next(x for x in read('assessments/'+gid)['assessments'] if x['kind']=='grade_assessment')
    lessons={l['id']:read(l['contentRef'][:-5]) for l in path if l.get('contentRef','').startswith('lessons/')}
    counts=collections.Counter()
    for k,l in lessons.items():
        seen={}
        for stage in ['guided','independent']:
            for i in l[stage]:
                counts[stage]+=1
                for a in groups(i['answer']):
                    if a['kind']=='choice':
                        labels=[re.sub(r'\s+',' ',o['label'].casefold().strip()) for o in a['options']]
                        counts['choice']+=1
                        if len(labels)!=len(set(labels)):print('Duplicate labels',i['id'])
                if i['answer']['kind']=='choice':
                    s=summary(i)
                    if s in seen:
                        print('Same visible choice stem',seen[s],i['id'])
                        counts['repeat']+=1
                    seen[s]=i['id']
    print('Grade',g,len(lessons),'lessons including optional,',len(templates),'templates',dict(counts))
    print('Tuplet objects in fixed lesson JSON',dict(collections.Counter(tuplet_sizes(lessons))))
    for o in outcomes:
        if o['grade']!=g:continue
        key=o['id']
        ls=[k for k in lessons if key in next(x for x in path if x['id']==k)['outcomeIds']]
        ts=[t['id'][5:] for t in templates if key in t['outcomeIds']]
        slots=sum(s['itemCount'] for s in exam['sections'] if key in s['outcomeIds'])
        print('|',key[10:],'|',o['statement'],'|',', '.join(ls) or '—','|',', '.join(ts) or '—','|',slots,'|')

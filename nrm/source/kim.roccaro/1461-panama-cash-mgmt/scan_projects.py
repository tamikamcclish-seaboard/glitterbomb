import json, os, glob

for fp in sorted(glob.glob('projects/*.json')):
    with open(fp) as f:
        d = json.load(f)
    pid = os.path.basename(fp).replace('.json','')
    proj = d.get('project', {})
    tasks = d.get('tasks', [])
    dates = [t.get('start','') for t in tasks if t.get('start')]
    finishes = [t.get('finish','') for t in tasks if t.get('finish')]
    pcts = [t.get('percentComplete',0) for t in tasks]
    bf = [t.get('baselineFinish','') for t in tasks if t.get('baselineFinish')]
    name = proj.get('name', '?')[:50]
    min_start = min(dates) if dates else '?'
    max_finish = max(finishes) if finishes else '?'
    max_bf = max(bf) if bf else 'none'
    avg_pct = sum(pcts)/len(pcts) if pcts else 0
    print(f'{pid}: {name}')
    print(f'  tasks={len(tasks)}, start={min_start}, finish={max_finish}')
    print(f'  baseline_finish: {len(bf)} tasks have it, max={max_bf}')
    print(f'  avg_pct={avg_pct:.1f}%')
    # Check first task keys
    if tasks:
        print(f'  task keys: {list(tasks[0].keys())}')
    print()

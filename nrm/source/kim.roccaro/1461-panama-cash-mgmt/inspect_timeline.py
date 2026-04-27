import json

with open('pbix_extract/Report/Layout', 'r', encoding='utf-16-le') as f:
    layout = json.load(f)

timeline_page = layout['sections'][2]
print('Page:', timeline_page.get('displayName'))

for i, vc in enumerate(timeline_page.get('visualContainers', [])):
    print(f'\nVisual {i}:')
    print(f'  Size: {vc.get("width",0)} x {vc.get("height",0)}')
    config = json.loads(vc.get('config', '{}'))
    sv = config.get('singleVisual', {})
    visual_type = sv.get('visualType', 'unknown')
    print(f'  Visual type: {visual_type}')

    # Data fields
    projs = sv.get('prototypeQuery', {}).get('Select', [])
    print(f'  Fields ({len(projs)}):')
    for p in projs:
        col = p.get('Column', {})
        expr = col.get('Expression', {})
        src_ref = expr.get('SourceRef', {}).get('Source', '')
        prop = col.get('Property', '')
        name = p.get('Name', '')
        agg = p.get('Aggregation', {})
        if agg:
            agg_expr = agg.get('Expression', {}).get('Column', {})
            prop = agg_expr.get('Property', prop)
            func = agg.get('Function', '')
            print(f'    {name}: {prop} (agg={func})')
        else:
            print(f'    {name}: {prop}')

    # Projections (data role mapping)
    dr = sv.get('projections', {})
    print(f'  Projections: {json.dumps(dr, indent=2)}')

    # Objects/formatting
    obj_keys = list(sv.get('objects', {}).keys()) if sv.get('objects') else []
    print(f'  Object keys: {obj_keys}')

    # Write full config for deep inspection
    with open('pbix_timeline_visual.json', 'w') as out:
        json.dump(config, out, indent=2)
    print(f'  Full config written to pbix_timeline_visual.json')

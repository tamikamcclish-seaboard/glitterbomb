import json, zipfile

with zipfile.ZipFile('Weekly Project Status.pbix') as z:
    raw = z.read('Report/Layout')
layout = json.loads(raw.decode('utf-16-le'))

for section in layout['sections']:
    if 'TAD' in section.get('displayName', ''):
        vis = section.get('visualContainers', [])
        for i, v in enumerate(vis):
            cfg = json.loads(v.get('config', '{}'))
            sv = cfg.get('singleVisual', {})
            vtype = sv.get('visualType', '?')

            if vtype == 'tableEx':
                print('=== TABLE VISUAL ===')
                proto = sv.get('prototypeQuery', {})
                selects = proto.get('Select', [])
                for si, sel in enumerate(selects):
                    col = sel.get('Column', {})
                    prop = col.get('Property', '')
                    expr = col.get('Expression', {})
                    src = expr.get('SourceRef', {}).get('Entity', '')

                    agg = sel.get('Aggregation', {})
                    if agg:
                        afn = agg.get('Function', 0)
                        acol = agg.get('Expression', {}).get('Column', {})
                        aprop = acol.get('Property', '')
                        asrc = acol.get('Expression', {}).get('SourceRef', {}).get('Entity', '')
                        name = sel.get('Name', '')
                        print(f'  [{si}] Agg({afn}) {asrc}.{aprop}  name={name}')
                    elif prop:
                        name = sel.get('Name', '')
                        print(f'  [{si}] {src}.{prop}  name={name}')
                    else:
                        print(f'  [{si}] {json.dumps(sel)[:200]}')

                objs = sv.get('objects', {})
                print(f'  Object keys: {list(objs.keys())}')

                # Column widths / formatting
                cw = sv.get('columnWidths', [])
                if cw:
                    print(f'  Column widths: {cw}')

                # Save full config
                with open('pbix_tad_table.json', 'w') as f:
                    json.dump(sv, f, indent=2)
                print('  Saved full config to pbix_tad_table.json')

            elif vtype == 'slicer':
                proto = sv.get('prototypeQuery', {})
                selects = proto.get('Select', [])
                for sel in selects:
                    col = sel.get('Column', {})
                    prop = col.get('Property', '')
                    expr = col.get('Expression', {})
                    src = expr.get('SourceRef', {}).get('Entity', '')
                    print(f'  Slicer [{i}]: {src}.{prop}')

            elif vtype == 'textbox':
                paras = sv.get('paragraphs', [])
                for p in paras:
                    runs = p.get('textRuns', [])
                    for r in runs:
                        val = r.get('value', '')
                        print(f'  Textbox: "{val}"')

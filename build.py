from pathlib import Path
from base64 import b64encode

def read(name):
    return Path(name).read_text()

import csv as csvlib
import json
import subprocess

with open('fees/funds.csv',encoding='utf-8-sig') as stream:
    register=list(csvlib.DictReader(stream))
with open('funds.csv',encoding='utf-8-sig') as stream:
    entries=list(csvlib.DictReader(stream))
if len(register)!=len(entries):
    raise ValueError('Fee register and fund list differ in length')
for row,entry in zip(register,entries):
    if (row['id']!=entry['PPA_ID'] or row['fund']!=entry['Fund']
        or float(row['sales_pct'])!=float(entry['Reviewed_sales_pct'])
        or float(row['management_pct_pa'])!=float(entry['Reviewed_management_pa_pct'])):
        raise ValueError('Fee mismatch for '+row['fund'])
Path('fee-data.js').write_text('const feeData='+json.dumps({r['id']:r for r in register},ensure_ascii=False)+';\n')

subprocess.run(['node_modules/.bin/esbuild','chart.jsx','--bundle','--minify','--outfile=chart.js'],check=True)
css=read('style.css')
for font in ['geist','geist-mono']:
    folder=Path('node_modules/@fontsource-variable')/font
    raw=(folder/'files'/f'{font}-latin-wght-normal.woff2').read_bytes()
    Path(font+'.woff2').write_bytes(raw)
    css=css.replace(font+'.woff2','data:font/woff2;base64,'+b64encode(raw).decode())
    license_text=(folder/'LICENSE').read_text()
    Path(font+'-LICENSE.txt').write_text(license_text)
    css+='\n/*'+license_text+'*/'
page=read('index.html')
page=page.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
for file in ['funds.js','fee-data.js','fee-panel.js','etfs.js','model.js','chart.js','app.js','providers.js','fund-picker.js']:
    page=page.replace(f'<script src="{file}"></script>','<script>'+read(file)+'</script>')
for icon in Path('assets/providers').iterdir():
    mime={'.ico':'image/x-icon','.png':'image/png','.svg':'image/svg+xml'}.get(icon.suffix)
    if mime:
        page=page.replace(icon.as_posix(),'data:'+mime+';base64,'+b64encode(icon.read_bytes()).decode())
csv=b64encode(Path('funds.csv').read_bytes()).decode()
page=page.replace('href="funds.csv" download',f'href="data:text/csv;base64,{csv}" download="funds.csv"')
Path('PRS-calculator.html').write_text(page)

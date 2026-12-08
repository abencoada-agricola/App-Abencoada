"""Rasterize the native Word export and validate structural/document coverage."""
import argparse,json,re,subprocess,shutil
from pathlib import Path
from docx import Document
from pypdf import PdfReader
from pdf2image import convert_from_path
from PIL import Image,ImageOps,ImageDraw

p=argparse.ArgumentParser();p.add_argument('docx');p.add_argument('pdf');p.add_argument('qa');p.add_argument('schema')
a=p.parse_args();qa=Path(a.qa);qa.mkdir(parents=True,exist_ok=True)
schema=json.loads(Path(a.schema).read_text(encoding='utf-8'))
d=Document(a.docx);tables=[t for t in d.tables if [c.text for c in t.rows[0].cells]==['Coluna','Tipo SQL','NULL','Chaves','Finalidade']]
assert len(tables)==len(schema['tables'])==24
assert sum(len(t.rows)-1 for t in tables)==len(schema['columns'])==269
for table,meta in zip(tables,schema['tables']):
    expected=[c['column_name'] for c in schema['columns'] if c['schema_name']==meta['schema_name'] and c['table_name']==meta['table_name']]
    actual=[r.cells[0].text for r in table.rows[1:]]
    assert actual==expected,(meta['table_name'],'column list mismatch')
reader=PdfReader(a.pdf);texts=[page.extract_text() or '' for page in reader.pages]
combined='\n'.join(texts)
assert '\ufffd' not in combined,'Replacement glyph in PDF text'
for forbidden in ['Sumário atualizado na edição final','Error!','Erro! Marcador','Luiz']:
    assert forbidden not in combined,forbidden
assert all(len(x)>180 for x in texts),'Nearly blank page'
images=convert_from_path(a.pdf,dpi=144,fmt='png',output_folder=str(qa),output_file='rendered',paths_only=True,thread_count=4)
pages=[]
for i,old in enumerate(images,1):
    dest=qa/f'page-{i:03}.png';Path(old).replace(dest);pages.append(dest)
for start in range(0,len(pages),9):
    thumb_w=340;thumb_h=465;sheet=Image.new('RGB',(thumb_w*3,thumb_h*3),'#D6DADD');draw=ImageDraw.Draw(sheet)
    for j,pg in enumerate(pages[start:start+9]):
        img=Image.open(pg).convert('RGB');img.thumbnail((thumb_w-12,thumb_h-28));x=(j%3)*thumb_w+(thumb_w-img.width)//2;y=(j//3)*thumb_h+22
        sheet.paste(img,(x,y));draw.text(((j%3)*thumb_w+9,(j//3)*thumb_h+4),f'Página {start+j+1}',fill='black')
    sheet.save(qa/f'contact-{start//9+1:02}.png')
(qa/'pages.txt').write_text('\n'.join(f'{i+1}: {text[:220]}' for i,text in enumerate(texts)),encoding='utf-8')
report={'pages':len(pages),'documented_tables':len(tables),'documented_columns':269,'replacement_glyphs':combined.count('\ufffd'),'nearly_blank_pages':[],'pngs':[str(x) for x in pages]}
(qa/'qa-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='pngs'},ensure_ascii=False))

"""Update API instructions while preserving the reviewed editable SQL dictionary.
Run with the managed document Python runtime and python-docx. No database access.
"""
from pathlib import Path
from copy import deepcopy
from urllib.parse import urljoin
import posixpath,re,shutil,json
from docx import Document
from docx.shared import Cm,Pt,RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
root=Path(__file__).resolve().parents[1];mapping=json.loads((root/'docs/api-v1/mapeamento-persistencia-20261210.json').read_text('utf-8'));schema=json.loads((root/mapping['schema_snapshot']).read_text('utf-8'));target=root/'docs/api-v1/downloads/instrucoes-adaptacao-api.docx';guide=(root/'docs/api-v1/guia-adaptacao-api-20261211.md').read_text('utf-8')
guide=guide.replace('<!-- API_FUNCTIONS -->',(root/'docs/api-v1/funcionamento-completo-api.md').read_text('utf-8'))
assert '## Critério de conclusão' not in guide
work=root/'output/manual-api-atual';work.mkdir(parents=True,exist_ok=True)
shutil.copy2(target,work/'manual-anterior.docx')
d=Document(target);field_tables=[t for t in d.tables if t.rows[0].cells[0].text=='Coluna']
# FroId is the integer SQL identity; the public text code is FroCodApp.
for t in field_tables:
 for row in list(t.rows)[1:]:
  if row.cells[0].text=='FroId' and row.cells[1].text=='int':
   cell=row.cells[3]
   text=cell.text.replace('Código textual da frota do aplicativo; respeitar sua collation e o vínculo com o cabeçalho.', 'Identificador inteiro interno da frota; respeitar o vínculo com o cabeçalho.')
   text=text.replace('Código textual da frota do aplicativo.', 'Identificador inteiro interno da frota.').replace('Código textual da frota corrigida', 'Identificador inteiro interno da frota corrigida')
   if text!=cell.text:cell.text=text
original=[[[c.text for c in row.cells] for row in t.rows] for t in field_tables]
assert sorted(r.cells[0].text for t in field_tables for r in list(t.rows)[1:])==sorted(c['column'] for c in mapping['columns']), 'Revise o dicionário antes de atualizar as instruções da API.'
body=d._element.body;start=next(p for p in d.paragraphs if p.text=='Dicionário completo das tabelas e campos')._p
nodes=list(body);begin=nodes.index(start)
annex=[deepcopy(e) for e in nodes[begin:] if e.tag!=qn('w:sectPr')]
for e in list(body):
 if e.tag!=qn('w:sectPr'):body.remove(e)
for name in ['Title','Heading 1','Heading 2','Heading 3','Subtitle']:
 st=d.styles[name];st.font.color.rgb=RGBColor(0,0,0);st.font.underline=False
 if st.element.pPr is not None:
  for e in list(st.element.pPr):
   if e.tag==qn('w:pBdr'):st.element.pPr.remove(e)
sec=d.sections[0];sec.page_width=Cm(21);sec.page_height=Cm(29.7);sec.top_margin=Cm(1.8);sec.bottom_margin=Cm(1.7);sec.left_margin=Cm(1.8);sec.right_margin=Cm(1.8)

def inline(p,text,bold=False):
 pattern=r'(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)';parts=re.split(pattern,text)
 for part in parts:
  if not part:continue
  link=re.fullmatch(r'\[([^\]]+)\]\(([^)]+)\)',part)
  if link:
   label,href=link.groups();uri=href if href.startswith('https://') else 'https://github.com/abencoada-agricola/App-Abencoada/blob/main/'+posixpath.normpath('docs/api-v1/'+href)
   node=OxmlElement('w:hyperlink');node.set(qn('r:id'),p.part.relate_to(uri,RT.HYPERLINK,is_external=True))
   run=OxmlElement('w:r');pr=OxmlElement('w:rPr');col=OxmlElement('w:color');col.set(qn('w:val'),'1D5A46');pr.append(col);run.append(pr);txt=OxmlElement('w:t');txt.text=label;run.append(txt);node.append(run);p._p.append(node)
  else:
   strong=part.startswith('**') and part.endswith('**');r=p.add_run(part[2:-2] if strong else part);r.bold=bold or strong

def para(text,style=None):
 p=d.add_paragraph(style=style);inline(p,text);return p

def table(rows):
 count=len(rows[0]);widths={2:[5.1,12.3],3:[5.2,5.4,6.8]}.get(count,[17.4/count]*count)
 t=d.add_table(rows=1,cols=count);t.autofit=False
 for col,w in zip(t.columns,widths):col.width=Cm(w)
 for i,vals in enumerate(rows):
  row=t.rows[0] if i==0 else t.add_row();pr=row._tr.get_or_add_trPr();x=OxmlElement('w:cantSplit');pr.append(x)
  if i==0:x=OxmlElement('w:tblHeader');pr.append(x)
  for cell,text,w in zip(row.cells,vals,widths):
   cell.width=Cm(w);inline(cell.paragraphs[0],text,bold=i==0)
   sh=OxmlElement('w:shd');sh.set(qn('w:fill'),'E8EDF0' if i==0 else 'FFFFFF');cell._tc.get_or_add_tcPr().append(sh)
   margin=OxmlElement('w:tcMar')
   for side in ['top','bottom','left','right']:
    x=OxmlElement('w:'+side);x.set(qn('w:w'),'65');x.set(qn('w:type'),'dxa');margin.append(x)
   cell._tc.get_or_add_tcPr().append(margin)
   for p in cell.paragraphs:
    p.paragraph_format.space_after=Pt(3);p.paragraph_format.line_spacing=1.03;p.paragraph_format.keep_with_next=i==0
    for r in p.runs:r.font.size=Pt(9);r.font.color.rgb=RGBColor(0,0,0)
 d.add_paragraph().paragraph_format.space_after=Pt(1)

para('Manual do banco e adaptação da API','Title')
para('APP_ABENCOADA  |  Atualização de 11 de dezembro de 2026')
para('Este manual reúne as instruções atualizadas do guia publicado no GitHub e o dicionário das 21 tabelas e 233 campos atuais. A primeira parte orienta a adaptação da API; o anexo descreve o banco que permaneceu. O GMAIS é a origem dos cadastros oficiais e a API fará a ligação com o aplicativo.')
para('Fonte das instruções: [guia de adaptação da API](guia-adaptacao-api-20261211.md). As instruções foram incorporadas ao Word para edição e encaminhamento. Esta edição documenta os ajustes do Android e do painel e as tarefas da API externa. O banco permanece com 21 tabelas e 233 campos; a API hospedada não foi implantada por este documento.')
lines=guide.splitlines();i=0
while i<len(lines):
 line=lines[i].strip()
 if not line or line.startswith('# '):i+=1;continue
 if line.startswith('|'):
  rows=[]
  while i<len(lines) and lines[i].strip().startswith('|'):
   cells=[c.strip() for c in lines[i].strip().strip('|').split('|')]
   if not all(re.fullmatch(r'[-: ]+',c) for c in cells):rows.append(cells)
   i+=1
  table(rows);continue
 if line.startswith('~~~'):
  code=[];i+=1
  while i<len(lines) and not lines[i].strip().startswith('~~~'):code.append(lines[i]);i+=1
  p=d.add_paragraph();p.paragraph_format.line_spacing=1.0;r=p.add_run('\n'.join(code));r.font.name='Consolas';r.font.size=Pt(8.5)
 elif line.startswith('### '):para(re.sub(r'[^\w\s]','',line[4:]),'Heading 2')
 elif line.startswith('## '):para(re.sub(r'[^\w\s]','',line[3:]),'Heading 1')
 elif line.startswith('- '):para(line[2:],'List Bullet')
 else:para(line)
 i+=1
# Keep the full existing dictionary and physical configuration annex.
for e in annex:body.insert(len(body)-1,e)
for p in d.paragraphs:
 if p.text.startswith('Fonte física:'):
  p.text='Fonte física: docs/database/APP_ABENCOADA-20261211-checks.schema.json. Mapa atual: docs/api-v1/mapeamento-persistencia-20261210.json e CSV correspondente. Limites de entrada: limites-entrada-20261210.json. Os 37 campos retirados nas migrações documentadas estão em retired_columns e não integram os 233 campos atuais.'
 if p.text.startswith('Migrações finais:'):
  p.text='Migrações finais: '+', '.join(mapping['migrations'])+'. Não reaplicar migrações já marcadas nem executar instaladores históricos sobre o banco padronizado.'
footer=sec.footer.paragraphs[0]
for r in footer.runs:
 if 'Revisão 10/12/2026' in r.text:r.text=r.text.replace('Revisão 10/12/2026','Revisão 11/12/2026')
d.core_properties.title='Manual do banco e adaptação da API';d.core_properties.author='Abençoada Agrícola';d.core_properties.last_modified_by='Abençoada Agrícola'
# XML text includes hyperlinks as well as ordinary runs.
visible='\n'.join(d._element.xpath('.//w:t/text()'))
for forbidden in ['Critério de conclusão','Entregar ao aplicativo o OpenAPI atualizado','As 35 suítes locais e o teste de navegador com API sintética','O script check-api-v1.mjs usa o OpenAPI histórico','Não contornar divergência simplesmente desabilitando validação','Luiz']:
 assert forbidden not in visible,forbidden
now=[t for t in d.tables if t.rows[0].cells[0].text=='Coluna']
assert len(now)==mapping['tables'] and sum(len(t.rows)-1 for t in now)==len(mapping['columns'])
assert [[[c.text for c in row.cells] for row in t.rows] for t in now]==original,'Dicionário alterado'
for heading in ['Etapa '+str(n) for n in range(1,10)]:assert heading in visible,heading
d.save(target)
(work/'coverage.json').write_text(json.dumps({'tables':21,'columns':233,'guide_stages':9,'removed_section_absent':True,'dictionary_preserved':True},ensure_ascii=False,indent=2),encoding='utf-8')
print('Manual atualizado com as nove etapas do guia; dicionário de 233 campos preservado e seção solicitada ausente.')

"""Create an editable Word manual from verified schema documentation blocks."""
import argparse
import json
from pathlib import Path
from datetime import datetime, timezone
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from PIL import Image, ImageDraw, ImageFont

parser=argparse.ArgumentParser()
parser.add_argument('blocks')
parser.add_argument('output')
args=parser.parse_args()
source=json.loads(Path(args.blocks).read_text(encoding='utf-8'))
out=Path(args.output);out.parent.mkdir(parents=True,exist_ok=True)
doc=Document();section=doc.sections[0]
section.page_width=Inches(8.5);section.page_height=Inches(11)
section.top_margin=Inches(.68);section.bottom_margin=Inches(.68)
section.left_margin=Inches(.82);section.right_margin=Inches(.82)
section.header_distance=Inches(.28);section.footer_distance=Inches(.28)
for style in doc.styles:
    if style.type==1:
        style.font.name='Calibri';style.font.color.rgb=RGBColor(0,0,0)
        style.font.underline=False
for n,size in [('Normal',11),('Title',25),('Subtitle',12),('Heading 1',17),('Heading 2',13),('Heading 3',11)]:
    st=doc.styles[n];st.font.size=Pt(size);st.font.color.rgb=RGBColor(0,0,0)
    if st.element.pPr is not None:
        for el in list(st.element.pPr):
            if el.tag==qn('w:pBdr'):st.element.pPr.remove(el)
normal=doc.styles['Normal'].paragraph_format
normal.space_after=Pt(7);normal.line_spacing=1.12;normal.widow_control=True
for n in ['Heading 1','Heading 2','Heading 3']:
    pf=doc.styles[n].paragraph_format;pf.space_before=Pt(14);pf.space_after=Pt(7);pf.keep_with_next=True
doc.styles['Title'].paragraph_format.space_after=Pt(12)
for n in ['TOC 1','TOC 2']:
    if n not in doc.styles:doc.styles.add_style(n,1)
    doc.styles[n].font.name='Calibri';doc.styles[n].font.size=Pt(10)
    doc.styles[n].font.color.rgb=RGBColor(0,0,0)
    doc.styles[n].paragraph_format.space_after=Pt(3)
header=section.header.paragraphs[0];header.text='Abençoada Agrícola  |  Documentação do banco do aplicativo'
for r in header.runs:r.font.size=Pt(8.5);r.font.color.rgb=RGBColor(0,0,0)
footer=section.footer.paragraphs[0];footer.alignment=WD_ALIGN_PARAGRAPH.RIGHT
def field(p,instruction,display=''):
    r=p.add_run();begin=OxmlElement('w:fldChar');begin.set(qn('w:fldCharType'),'begin');r._r.append(begin)
    ins=OxmlElement('w:instrText');ins.set(qn('xml:space'),'preserve');ins.text=' '+instruction+' ';r._r.append(ins)
    sep=OxmlElement('w:fldChar');sep.set(qn('w:fldCharType'),'separate');r._r.append(sep)
    if display:p.add_run(display)
    end=OxmlElement('w:fldChar');end.set(qn('w:fldCharType'),'end');p.add_run()._r.append(end)
footer.add_run('APP_ABENCOADA  •  Página ');field(footer,'PAGE');footer.add_run(' de ');field(footer,'NUMPAGES')
for r in footer.runs:r.font.size=Pt(8.5);r.font.color.rgb=RGBColor(0,0,0)

def cell_style(cell,fill):
    tcPr=cell._tc.get_or_add_tcPr()
    shd=OxmlElement('w:shd');shd.set(qn('w:fill'),fill);tcPr.append(shd)
    margins=OxmlElement('w:tcMar')
    for side,value in [('top',75),('bottom',75),('left',80),('right',80)]:
        e=OxmlElement('w:'+side);e.set(qn('w:w'),str(value));e.set(qn('w:type'),'dxa');margins.append(e)
    tcPr.append(margins);cell.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER

def add_table(b):
    table=doc.add_table(rows=1,cols=len(b['headers']));table.alignment=WD_TABLE_ALIGNMENT.CENTER
    table.autofit=False
    widths=b.get('widths') or [6.7/len(b['headers'])]*len(b['headers'])
    widths=[w*6.7/sum(widths) for w in widths]
    for col,w in zip(table.columns,widths):col.width=Inches(w)
    pr=table._tbl.tblPr
    borders=OxmlElement('w:tblBorders')
    for side in ['top','left','bottom','right','insideH','insideV']:
        e=OxmlElement('w:'+side);e.set(qn('w:val'),'single');e.set(qn('w:sz'),'4');e.set(qn('w:color'),'D9D9D9');borders.append(e)
    pr.append(borders)
    for ri,rowvalues in enumerate([b['headers']]+b['rows']):
        row=table.rows[0] if ri==0 else table.add_row()
        cant=OxmlElement('w:cantSplit');row._tr.get_or_add_trPr().append(cant)
        if ri==0:
            repeat=OxmlElement('w:tblHeader');row._tr.get_or_add_trPr().append(repeat)
        for ci,(cell,text) in enumerate(zip(row.cells,rowvalues)):
            cell.width=Inches(widths[ci]);cell_style(cell,'243F50' if ri==0 else ('F2F5F7' if ri%2==0 else 'FFFFFF'))
            p=cell.paragraphs[0];p.paragraph_format.space_before=Pt(1);p.paragraph_format.space_after=Pt(2)
            p.paragraph_format.line_spacing=1.05;p.paragraph_format.keep_with_next=False
            if b['headers'][ci] in ['NULL','Chaves','Tipo SQL','Tipo atual']:
                p.alignment=WD_ALIGN_PARAGRAPH.CENTER
            r=p.add_run(str(text if text is not None else ''))
            r.font.name='Calibri';r.font.size=Pt(9.5 if ri==0 else 9.6)
            r.font.bold=ri==0;r.font.color.rgb=RGBColor(255,255,255) if ri==0 else RGBColor(0,0,0)
    tail=doc.add_paragraph();tail.paragraph_format.space_after=Pt(3);tail.paragraph_format.space_before=Pt(0);tail.paragraph_format.line_spacing=.5

def diagram(dest):
    im=Image.new('RGB',(1400,495),'white');d=ImageDraw.Draw(im)
    def font(sz,bold=False):return ImageFont.truetype('C:/Windows/Fonts/'+('arialbd.ttf' if bold else 'arial.ttf'),sz)
    def box(rect,title,body):
        d.rounded_rectangle(rect,radius=12,outline='#8B9AA3',width=2,fill='#F5F7F8')
        x1,y1,x2,y2=rect
        d.multiline_text(((x1+x2)/2,y1+33),title,font=font(27,True),anchor='ma',fill='black',align='center',spacing=6)
        d.multiline_text(((x1+x2)/2,y1+88),body,font=font(23),anchor='ma',fill='black',align='center',spacing=5)
    def arrow(a,b,dashed=False):
        if dashed:
            for y in range(a[1],b[1],16):d.line((a[0],y,a[0],min(y+9,b[1])),fill='#526A79',width=3)
        else:d.line((a,b),fill='#526A79',width=3)
        if a[1]==b[1]:d.polygon([(b[0],b[1]),(b[0]-12,b[1]-7),(b[0]-12,b[1]+7)],fill='#526A79')
        else:d.polygon([(b[0],b[1]),(b[0]-7,b[1]-12),(b[0]+7,b[1]-12)],fill='#526A79')
    box((15,28,350,196),'Android e site','Contrato HTTP atual')
    box((535,28,870,196),'API HTTPS','Adaptação pendente\nLogin verificado em 503')
    box((1050,28,1385,196),'APP_ABENCOADA','24 tabelas\nCampos e detalhes tipados')
    arrow((350,112),(535,112));arrow((870,112),(1050,112))
    box((495,333,910,482),'GMAIS_ABENCOADA','Consulta autorizada futura')
    arrow((702,196),(702,333),True)
    d.text((740,244),'Integração a definir',font=font(22),fill='#243F50')
    im.save(dest)

diagram_path=Path(args.blocks).parent/'arquitetura.png';diagram(diagram_path)
for b in source['blocks']:
    kind=b['kind']
    if kind=='title':doc.add_paragraph(b['text'],'Title')
    elif kind=='heading':doc.add_heading(b['text'],level=b['level'])
    elif kind=='paragraph':doc.add_paragraph(b['text'])
    elif kind=='bullet':doc.add_paragraph(b['text'],'List Bullet')
    elif kind=='pagebreak':doc.add_page_break()
    elif kind=='table':add_table(b)
    elif kind=='code':
        p=doc.add_paragraph();p.paragraph_format.line_spacing=1.0
        r=p.add_run(b['text']);r.font.name='Consolas';r.font.size=Pt(9)
    elif kind=='diagram':
        p=doc.add_paragraph();p.add_run().add_picture(str(diagram_path),width=Inches(6.7))
        doc.add_paragraph('Fluxo de referência com a API em adaptação e a integração com o ERP ainda pendente.','Caption')
        inline=p.runs[0]._r.xpath('.//wp:docPr')[0];inline.set('descr','Arquitetura entre Android site API APP_ABENCOADA e consulta futura GMAIS')
    elif kind=='toc':
        p=doc.add_paragraph('Sumário');p.runs[0].bold=True;p.runs[0].font.size=Pt(17)
        field(doc.add_paragraph(),'TOC \\o "1-2" \\h \\z \\u','Sumário atualizado na edição final')

doc.core_properties.title=source['title']
doc.core_properties.subject='Banco relacional API e integração GMAIS'
doc.core_properties.author='Abençoada Agrícola';doc.core_properties.last_modified_by='Abençoada Agrícola'
doc.core_properties.created=datetime.now(timezone.utc);doc.core_properties.modified=datetime.now(timezone.utc)
doc.save(out)
print(f'DOCX criado: {out}; {len(source["blocks"])} blocos; {len(doc.tables)} tabelas documentais.')

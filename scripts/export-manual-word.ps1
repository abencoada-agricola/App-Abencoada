param(
    [Parameter(Mandatory=$true)][string]$Docx,
    [Parameter(Mandatory=$true)][string]$Pdf
)
# Document-object API only. Creates a separate hidden Word instance for rendering.
$word=$null;$document=$null
try{
    $word=New-Object -ComObject Word.Application
    $word.Visible=$false;$word.DisplayAlerts=0
    $document=$word.Documents.Open($Docx,$false,$false,$false)
    [void]$document.Fields.Update()
    foreach($toc in $document.TablesOfContents){[void]$toc.Update()}
    [void]$document.Repaginate()
    foreach($toc in $document.TablesOfContents){[void]$toc.UpdatePageNumbers()}
    [void]$document.Fields.Update()
    [void]$document.Save()
    $pages=$document.ComputeStatistics(2)
    if($document.TablesOfContents.Count -lt 1){throw 'Sumário do Word não foi reconhecido.'}
    [void]$document.ExportAsFixedFormat($Pdf,17)
    Write-Output ('Renderização nativa do Word: '+$pages+' páginas; sumário atualizado; PDF interno gerado.')
}finally{
    if($null -ne $document){$document.Close(0);[void][Runtime.InteropServices.Marshal]::ReleaseComObject($document)}
    if($null -ne $word){$word.Quit(0);[void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)}
    [GC]::Collect();[GC]::WaitForPendingFinalizers()
}

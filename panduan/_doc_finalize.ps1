$ErrorActionPreference = "Stop"
$path = (Resolve-Path "Panduan_Model_Simulasi_Buncis.docx").Path
$pdf  = [System.IO.Path]::ChangeExtension($path, ".pdf")
$word = New-Object -ComObject Word.Application
try {
  $word.Visible = $false
  $word.DisplayAlerts = 0
  $doc = $word.Documents.Open($path)
  $doc.Fields.Update() | Out-Null
  foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
  # Rapatkan gaya TOC bawaan Word agar baris terakhir tidak melimpah ke
  # halaman kosong sebelum "Peta Satu Halaman".
  foreach ($st in $doc.Styles) {
    $nm = $st.NameLocal
    if ($nm -eq "toc 1" -or $nm -eq "TOC 1" -or $nm -eq "TOC 11") {
      $st.Font.Size = 9.5
      $st.ParagraphFormat.SpaceBefore = 2
      $st.ParagraphFormat.SpaceAfter = 0
      $st.ParagraphFormat.LineSpacingRule = 0
    }
    elseif ($nm -eq "toc 2" -or $nm -eq "TOC 2" -or $nm -eq "TOC 21") {
      $st.Font.Size = 8.8
      $st.ParagraphFormat.SpaceBefore = 0
      $st.ParagraphFormat.SpaceAfter = 0
      $st.ParagraphFormat.LineSpacingRule = 0
    }
  }
  $doc.Repaginate()
  $pages = $doc.ComputeStatistics(2)
  $words = $doc.ComputeStatistics(0)
  $doc.Save()
  $doc.ExportAsFixedFormat($pdf, 17)
  "HALAMAN=$pages WORDS=$words"
  $doc.Close(0)
} finally {
  $word.Quit()
}

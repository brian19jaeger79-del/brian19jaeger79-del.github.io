# Lerngalaxie Smoke-Check
# Prüft vor dem Hochladen: interne Links, HTML-Grundstruktur und Tense-Quest-Beispielsätze.
# Ausführung in PowerShell: .\check-site.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$errors = [System.Collections.Generic.List[string]]::new()
$warnings = [System.Collections.Generic.List[string]]::new()

Write-Host "Prüfe Herr Jaegers Lerngalaxie in $root ..." -ForegroundColor Cyan

# 1. Alle internen Links aus index.html prüfen (Kommentare ignorieren)
$indexPath = Join-Path $root 'index.html'
$indexHtml = Get-Content -Raw -Encoding UTF8 $indexPath
$secBlock = [regex]::Match($indexHtml, '(?s)const SECTIONS = \[(.*?)\];').Groups[1].Value
$secClean = [regex]::Replace($secBlock, '/\*.*?\*/', '', 'Singleline')
$secClean = [regex]::Replace($secClean, '(?m)^\s*//.*$', '')
$hrefMatches = [regex]::Matches($secClean, 'href:\s*"([^"]+)"')
$checkedLocal = 0
foreach ($m in $hrefMatches) {
  $href = $m.Groups[1].Value
  if ($href -match '^https?://') { continue }
  $rel = ($href -replace '[#?].*$','').TrimStart('/').TrimEnd('/')
  $target = Join-Path $root ($rel -replace '/', '\')
  if ((Test-Path $target -PathType Container) -and (Test-Path (Join-Path $target 'index.html'))) {
    $checkedLocal++
    $subHtml = Get-Content -Raw -Encoding UTF8 (Join-Path $target 'index.html')
    if ($subHtml -notmatch '<title>[^<]+</title>') {
      $warnings.Add("Fehlender <title> in $href")
    }
  } elseif (Test-Path $target -PathType Leaf) {
    $checkedLocal++
  } else {
    $errors.Add("Defekter interner Link in index.html: $href")
  }
}
Write-Host "  [OK] $checkedLocal interne Tool-Links geprüft." -ForegroundColor Green

# 2. Tense Quest: Beispielsätze dürfen keine Übungsfrage wörtlich verraten
$tqPath = Join-Path $root 'tense-quest\index.html'
if (Test-Path $tqPath) {
  $tq = Get-Content -Raw -Encoding UTF8 $tqPath
  $bankStart = $tq.IndexOf('const bank={')
  $bankEnd = $tq.IndexOf('};', $bankStart)
  $exStart = $tq.IndexOf('const lessonExamples={')
  $exEnd = $tq.IndexOf('};', $exStart)
  if ($bankStart -ge 0 -and $exStart -ge 0) {
    $bank = $tq.Substring($bankStart + 11, $bankEnd - $bankStart - 10) | ConvertFrom-Json
    $ex = $tq.Substring($exStart + 21, $exEnd - $exStart - 20) | ConvertFrom-Json
    $spoilers = 0
    foreach ($prop in $ex.PSObject.Properties) {
      $mode = $prop.Name
      if (-not $bank.PSObject.Properties[$mode]) { continue }
      $prompts = @()
      foreach ($lvl in $bank.$mode) {
        foreach ($item in $lvl) { if ($item.prompt) { $prompts += $item.prompt } }
      }
      foreach ($pair in $prop.Value) {
        $plain = (($pair[1] -replace '<[^>]+>', '') -replace '[^a-zA-Z0-9 ]', '').ToLower()
        $words = ($plain -split '\s+') | Where-Object { $_.Length -gt 3 }
        foreach ($p in $prompts) {
          $pPlain = (($p -replace '\([^)]+\)', '') -replace '[^a-zA-Z0-9 ]', '').ToLower()
          $pWords = ($pPlain -split '\s+') | Where-Object { $_.Length -gt 3 }
          $overlap = ($words | Where-Object { $pWords -contains $_ }).Count
          if ($words.Count -ge 4 -and $overlap -ge $words.Count) {
            $errors.Add("Tense Quest Spoiler [$mode]: '$($pair[1])' entspricht '$p'")
            $spoilers++
          }
        }
      }
    }
    if ($spoilers -eq 0) {
      Write-Host "  [OK] Tense Quest: keine Beispielsatz-Spoiler gefunden." -ForegroundColor Green
    }
  }
}

# 3. Zusammenfassung
if ($warnings.Count -gt 0) {
  Write-Host "`nHinweise ($($warnings.Count)):" -ForegroundColor Yellow
  $warnings | ForEach-Object { Write-Host "  ! $_" -ForegroundColor Yellow }
}
if ($errors.Count -gt 0) {
  Write-Host "`nFehler ($($errors.Count)):" -ForegroundColor Red
  $errors | ForEach-Object { Write-Host "  X $_" -ForegroundColor Red }
  exit 1
} else {
  Write-Host "`nAlle Prüfungen bestanden!" -ForegroundColor Green
  exit 0
}

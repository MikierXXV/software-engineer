# Script para procesar subtítulos en tandas
$ids = Get-Content seleccion.txt | Where-Object { $_.Trim() -and $_ -notmatch '^\s*$' }
$totalIds = $ids.Count
$batchSize = 20
$ok = 0
$failed = @()
$totalSize = 0

Write-Host "Procesando $totalIds IDs en tandas de $batchSize"
Write-Host ""

# Procesar en tandas
for ($i = 0; $i -lt $totalIds; $i += $batchSize) {
  $end = [Math]::Min($i + $batchSize - 1, $totalIds - 1)
  $batch = $ids[$i..$end]
  $batchNum = [Math]::Floor($i / $batchSize) + 1
  $fromId = $i + 1
  $toId = $end + 1

  Write-Host "Tanda $batchNum (IDs $fromId a $toId)..."

  try {
    node --experimental-strip-types scripts/subtitulos.ts @batch 2>&1 | Out-Null
  } catch {
    Write-Host "   ADVERTENCIA: Error en tanda: $_"
  }
}

Write-Host ""
Write-Host "Verificando resultados..."
Write-Host ""

# Verificar cada archivo
$allIds = Get-Content seleccion.txt | Where-Object { $_.Trim() }
foreach ($id in $allIds) {
  $file = "transcripciones\$id.txt"

  if (Test-Path $file) {
    $size = (Get-Item $file).Length
    $sizeKb = [Math]::Round($size / 1024, 2)

    if ($size -ge 1024) {
      # OK
      $ok++
      $totalSize += $size
    } else {
      # Reintenta una vez
      Write-Host "REINTENTAR: $id pesa $sizeKb KB, reintentando..."
      node --experimental-strip-types scripts/subtitulos.ts $id 2>&1 | Out-Null

      if (Test-Path $file) {
        $newSize = (Get-Item $file).Length
        if ($newSize -ge 1024) {
          $ok++
          $totalSize += $newSize
        } else {
          $failed += $id
        }
      } else {
        $failed += $id
      }
    }
  } else {
    $failed += $id
  }
}

Write-Host ""
Write-Host "RESUMEN FINAL:"
Write-Host "OK: $ok / $($allIds.Count)"
Write-Host "FALLOS: $($failed.Count)"
$totalSizeMb = [Math]::Round($totalSize / 1024 / 1024, 2)
Write-Host "Tamaño total: $totalSizeMb MB"

if ($failed.Count -gt 0) {
  Write-Host ""
  Write-Host "IDs que fallaron:"
  $failed | ForEach-Object { Write-Host "   $_" }
}

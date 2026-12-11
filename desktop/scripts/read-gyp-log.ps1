$log = Get-ChildItem "C:\Users\isuru\AppData\Local\npm-cache\_logs\*.log" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$lines = Get-Content $log.FullName
# Print lines around the Traceback
for ($i=0; $i -lt $lines.Count; $i++) {
  if ($lines[$i] -match "Traceback") {
    Write-Output ("--- starting at line " + ($i+1) + " ---")
    for ($j=$i; $j -lt [Math]::Min($i+30, $lines.Count); $j++) {
      Write-Output $lines[$j]
    }
    break
  }
}
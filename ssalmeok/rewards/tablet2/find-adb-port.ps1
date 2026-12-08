# Reconnect tablet 2 after its wireless-debugging port changed (reboot / toggle).
# Pairing is already done; this scans the Tailscale IP for the new adbd port,
# connects it on the tablet-2 adb server (5038) and rewrites serial.txt.
param([string]$Ip = '100.109.44.12', [int]$From = 30000, [int]$To = 50000, [int]$Batch = 1500)
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
& adb -P 5038 start-server | Out-Null
$open = @()
for ($p = $From; $p -le $To; $p += $Batch) {
  $jobs = @()
  for ($q = $p; $q -lt [Math]::Min($p + $Batch, $To + 1); $q++) {
    $c = New-Object System.Net.Sockets.TcpClient
    $jobs += [pscustomobject]@{ Port = $q; Client = $c; Task = $c.ConnectAsync($Ip, $q) }
  }
  Start-Sleep -Milliseconds 1500
  foreach ($j in $jobs) {
    if ($j.Task.IsCompleted -and -not $j.Task.IsFaulted -and $j.Client.Connected) { $open += $j.Port }
    $j.Client.Close()
  }
}
"open ports: $($open -join ',')"
foreach ($port in $open) {
  $r = & adb -P 5038 connect "${Ip}:$port" 2>&1 | Out-String
  if ($r -match 'connected to') {
    [System.IO.File]::WriteAllText((Join-Path $here 'serial.txt'), "${Ip}:$port`n")
    "connected: ${Ip}:$port"
    & adb -P 5038 devices
    return
  }
}
'not connected - check tablet: Settings > Developer options > Wireless debugging is ON'

# Start ssalmeok workers as separate Orca sessions (orchestration).
# Usage:
#   ./ssalmeok/run-lanes.ps1 naver-points,contests,life-channel
#   ./ssalmeok/run-lanes.ps1 naver-points -Mode evening
#   ./ssalmeok/run-lanes.ps1 01-gpt-rewards,02-kr-apptech -SpecDir research/specs -Common research/specs/_common.md
#   ./ssalmeok/run-lanes.ps1 rewards -DryRun
# Each spec = <SpecDir>/<name>.md + <Common> with {DATE} {MD} {MMDD} {MODE} filled in.
# Starts in groups of 4 (Orca guide), waits for each group's receipts before the next.
# -Group "<tab title>": put every worker in ONE tab as split panes (claude only).
#   Panes are not closed by Orca when a worker settles: after every worker_done,
#   close the tab with: orca terminal close --environment local --terminal <group handle> --tab
# Per-lane model (Group mode): put <!-- model: opus|sonnet|haiku --> in the spec (fable is not allowed).
param(
  [Parameter(Mandatory = $true, Position = 0)][string[]]$Lanes,
  [string]$Mode = 'morning',
  [string]$Agent = 'claude',
  [string]$SpecDir = 'lanes',
  [string]$Common = 'RULES.md',
  [string]$Group,
  [switch]$KeepOpen,
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$hub = $PSScriptRoot
$orca = if ($env:ORCA_CLI_COMMAND) { $env:ORCA_CLI_COMMAND } else { 'orca' }
$utf8 = New-Object System.Text.UTF8Encoding($false)

$Lanes = $Lanes | ForEach-Object { $_ -split ',' } | Where-Object { $_ }
$now = [System.TimeZoneInfo]::ConvertTimeBySystemTimeZoneId((Get-Date), 'Korea Standard Time')
$vars = @{
  '{DATE}' = $now.ToString('yyyyMMdd')
  '{MMDD}' = $now.ToString('MMdd')
  '{MD}'   = '{0}/{1}' -f $now.Month, $now.Day
  '{MODE}' = $Mode
}

$out = Join-Path $env:TEMP ('ssalmeok-' + $now.ToString('yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0, 6))
New-Item -ItemType Directory -Path $out | Out-Null
$rules = [System.IO.File]::ReadAllText((Join-Path $hub $Common), $utf8)

$specs = @(foreach ($lane in $Lanes) {
  $file = Join-Path $hub (Join-Path $SpecDir "$lane.md")
  if (-not (Test-Path $file)) { throw "unknown spec: $file" }
  $raw = [System.IO.File]::ReadAllText($file, $utf8)
  $tab = if ($raw -match '<!--\s*tab:\s*(.+?)\s*-->') { $Matches[1] } else { "ssalmeok $lane" }
  $model = if ($raw -match '<!--\s*model:\s*(opus|sonnet|haiku)\s*-->') { $Matches[1] } else { $null }
  $text = $raw + "`n`n---`n`n" + $rules
  foreach ($k in $vars.Keys) { $text = $text.Replace($k, $vars[$k]); $tab = $tab.Replace($k, $vars[$k]) }
  $spec = Join-Path $out "$lane.md"
  [System.IO.File]::WriteAllText($spec, $text, $utf8)
  [pscustomobject]@{ Lane = $lane; Spec = $spec; Tab = $tab; Model = $model }
})

if ($DryRun) {
  $specs | ForEach-Object { "$($_.Lane) [$($_.Tab)] -> $($_.Spec)" }
  return
}

if ($Group) {
  if ($Agent -ne 'claude') { throw '-Group supports claude only' }
  $plugin = $env:ORCA_CLAUDE_AGENT_VIEW_PLUGIN_DIR
  if (-not $plugin -or $plugin.Contains(' ')) { throw 'ORCA_CLAUDE_AGENT_VIEW_PLUGIN_DIR missing or has spaces' }
  $cmd = "claude --plugin-dir $plugin --dangerously-skip-permissions"
  foreach ($k in $vars.Keys) { $Group = $Group.Replace($k, $vars[$k]) }
  $first = $null; $prev = $null; $n = 0
  foreach ($s in $specs) {
    $paneCmd = if ($s.Model) { "claude --model $($s.Model) --plugin-dir $plugin --dangerously-skip-permissions" } else { $cmd }
    if (-not $first) {
      $raw = & $orca terminal create --environment local --worktree current --title $Group --command $paneCmd --json | Out-String
    } else {
      $dir = if ($n % 2) { 'vertical' } else { 'horizontal' }
      $raw = & $orca terminal split --environment local --terminal $prev --direction $dir --command $paneCmd --json | Out-String
    }
    if ($raw -notmatch '"handle":\s*"(term_[^"]+)"') { "$($s.Lane) pane: FAILED`n$raw"; break }
    $h = $Matches[1]
    if (-not $first) { $first = $h }
    $prev = $h; $n++
    & $orca terminal wait --environment local --terminal $h --for tui-idle --timeout-ms 90000 --json | Out-Null
    $rec = & $orca orchestration worker-start --environment local --spec-file $s.Spec --terminal $h --task-title "ssalmeok $($s.Lane) $($vars['{MD}'])" 2>&1 | Out-String
    [System.IO.File]::WriteAllText((Join-Path $out "$($s.Lane).out"), $rec, $utf8)
    $paneTitle = if ($s.Model) { "$($s.Tab) ($($s.Model))" } else { $s.Tab }
    & $orca terminal set-pane-title --environment local --terminal $h --title $paneTitle | Out-Null
    "== $($s.Lane) [$($s.Tab)]"; $rec.Trim()
  }
  "group tab: $first"
  "close after all worker_done: orca terminal close --environment local --terminal $first --tab"
  "receipts: $out"
  return
}

$keep = if ($KeepOpen) { ' --keep-open' } else { '' }
for ($i = 0; $i -lt $specs.Count; $i += 4) {
  $batch = $specs[$i..([Math]::Min($i + 3, $specs.Count - 1))]
  $starts = foreach ($s in $batch) {
    $argLine = "orchestration worker-start --environment local --spec-file `"$($s.Spec)`" --worktree current --agent $Agent --task-title `"ssalmeok $($s.Lane) $($vars['{MD}'])`"$keep"
    $p = Start-Process -FilePath $orca -NoNewWindow -PassThru -WorkingDirectory (Split-Path $hub) `
      -ArgumentList $argLine `
      -RedirectStandardOutput (Join-Path $out "$($s.Lane).out") -RedirectStandardError (Join-Path $out "$($s.Lane).err")
    $null = $p.Handle
    [pscustomobject]@{ Lane = $s.Lane; Process = $p }
  }
  foreach ($s in $starts) { $s.Process.WaitForExit(); "$($s.Lane) exit $($s.Process.ExitCode)" }
  foreach ($s in $batch) {
    $receipt = Get-Content (Join-Path $out "$($s.Lane).out") -Raw -ErrorAction SilentlyContinue
    if ($receipt -match 'terminal=(term_\S+)') {
      & $orca terminal rename --environment local --terminal $Matches[1] --title $s.Tab | Out-Null
      "$($s.Lane) tab: $($s.Tab)"
    } else { "$($s.Lane) tab: no terminal in receipt" }
  }
}
Get-ChildItem $out -Filter '*.out' | ForEach-Object { "== $($_.Name)"; Get-Content $_.FullName }
Get-ChildItem $out -Filter '*.err' | ForEach-Object { "== $($_.Name)"; Get-Content $_.FullName }
"receipts: $out"

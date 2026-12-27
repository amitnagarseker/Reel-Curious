# Serves the portal on this computer and keeps its library fresh. Needs nothing but Windows.
param([int]$Port = 8080, [switch]$Open, [int]$RefreshHours = 6)
$ErrorActionPreference = 'Stop'
$public = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'public'))
$data   = Join-Path $public 'data\videos.json'
$types  = @{ '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
             '.json' = 'application/json; charset=utf-8'; '.svg' = 'image/svg+xml' }

$listener = New-Object Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch {
  "Port $Port is in use. The portal may already be running: http://localhost:$Port/"
  if ($Open) { Start-Process "http://localhost:$Port/" }
  exit 1
}
"Portal running at http://localhost:$Port/  (close this window to stop it)"
if ($Open) { Start-Process "http://localhost:$Port/" }

$job = $null; $lastTry = [datetime]::MinValue
try {
  $pending = $listener.GetContextAsync()
  while ($true) {
    $old = -not (Test-Path $data) -or ((Get-Date) - (Get-Item $data).LastWriteTime).TotalHours -ge $RefreshHours
    if ($old -and (-not $job -or $job.HasExited) -and ((Get-Date) - $lastTry).TotalMinutes -ge 15) {
      $lastTry = Get-Date
      'Checking YouTube for new videos...'
      $job = Start-Process powershell.exe -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSScriptRoot\refresh.ps1`""
    }
    if (-not $pending.Wait(1000)) { continue }
    $ctx = $pending.Result
    $pending = $listener.GetContextAsync()
    $res = $ctx.Response
    try {
      $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
      if (-not $path) { $path = 'index.html' }
      $file = [IO.Path]::GetFullPath((Join-Path $public $path))
      $type = $types[[IO.Path]::GetExtension($file)]
      $res.Headers.Add('X-Content-Type-Options', 'nosniff')
      $res.Headers.Add('Referrer-Policy', 'strict-origin-when-cross-origin')
      $res.Headers.Add('Cache-Control', 'no-cache')
      if ($ctx.Request.HttpMethod -notin 'GET', 'HEAD') { $res.StatusCode = 405 }
      elseif ($type -and $file.StartsWith($public + '\') -and (Test-Path -LiteralPath $file -PathType Leaf)) {
        $bytes = [IO.File]::ReadAllBytes($file)
        $res.ContentType = $type
        $res.ContentLength64 = $bytes.Length
        if ($ctx.Request.HttpMethod -eq 'GET') { $res.OutputStream.Write($bytes, 0, $bytes.Length) }
      } else { $res.StatusCode = 404 }
    } catch { "Request failed: $($_.Exception.Message)" } finally { try { $res.Close() } catch {} }
  }
} finally { $listener.Close() }

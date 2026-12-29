# Rebuilds public/data/videos.json from the trusted channels in config/channels.json.
# Uses YouTube's public channel feeds and oEmbed endpoint, so no API key is needed.
# YouTube's feeds fail at random; anything that cannot be fetched keeps its last good copy.
$ErrorActionPreference = 'Stop'
$root   = $PSScriptRoot
$outDir = Join-Path $root 'public\data'
$out    = Join-Path $outDir 'videos.json'
$utf8   = New-Object Text.UTF8Encoding($false)
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory $outDir | Out-Null }

# The site opens with lite.json: the same library without the long descriptions, about a third of the download.
# It also names the blocked videos, so that they disappear from saved lists and watch histories too.
function Save-Lite($lib) {
  $lite = [pscustomobject]@{ updated = $lib.updated; channels = @($lib.channels | Select-Object name); picks = @($lib.picks); videos = @($lib.videos | Select-Object id, t, c, s, p, v, k); blocked = @($filter.blockedVideos) }
  [IO.File]::WriteAllText((Join-Path $outDir 'lite.json'), ($lite | ConvertTo-Json -Depth 5 -Compress), $utf8)
}

# Only one refresh at a time.
$mutex = New-Object Threading.Mutex($false, 'ReelCuriousPortalRefresh')
if (-not $mutex.WaitOne(0)) { 'A refresh is already running.'; exit 0 }

Add-Type -AssemblyName System.Net.Http
[Net.ServicePointManager]::DefaultConnectionLimit = 10
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
$http = New-Object Net.Http.HttpClient
$http.Timeout = [TimeSpan]::FromSeconds(15)

function Read-Json($path) { [IO.File]::ReadAllText($path, $utf8) | ConvertFrom-Json }

# Fetches many URLs, ten at a time, retrying the failures. Returns url -> @{ code; body }.
function Get-Many([string[]]$urls, [int]$tries) {
  $res = @{}
  $todo = @($urls | Select-Object -Unique)
  for ($try = 1; $try -le $tries -and $todo.Count; $try++) {
    if ($try -gt 1) { Start-Sleep -Milliseconds 800 }
    $failed = @()
    for ($i = 0; $i -lt $todo.Count; $i += 10) {
      $part = @($todo[$i..([Math]::Min($i + 9, $todo.Count - 1))])
      $tasks = @(foreach ($u in $part) { $http.GetAsync($u) })
      try { [Threading.Tasks.Task]::WaitAll([Threading.Tasks.Task[]]$tasks) } catch {}
      for ($j = 0; $j -lt $part.Count; $j++) {
        $code = 0; $body = ''
        if ($tasks[$j].Status -eq 'RanToCompletion') {
          $code = [int]$tasks[$j].Result.StatusCode
          $body = $utf8.GetString($tasks[$j].Result.Content.ReadAsByteArrayAsync().Result)
          $tasks[$j].Result.Dispose()
        }
        $res[$part[$j]] = @{ code = $code; body = $body }
        # 400, 401 and 403 are real answers from oEmbed; everything else is worth another try.
        if ($code -notin 200, 400, 401, 403) { $failed += $part[$j] }
      }
    }
    $todo = $failed
  }
  $res
}

function Read-Feed([string]$body) {
  $x = New-Object Xml.XmlDocument
  $x.XmlResolver = $null
  $x.LoadXml($body)
  $ns = New-Object Xml.XmlNamespaceManager($x.NameTable)
  $ns.AddNamespace('a', 'http://www.w3.org/2005/Atom')
  $ns.AddNamespace('yt', 'http://www.youtube.com/xml/schemas/2015')
  $ns.AddNamespace('m', 'http://search.yahoo.com/mrss/')
  foreach ($e in $x.SelectNodes('//a:entry', $ns)) {
    if ($e.SelectSingleNode('a:link/@href', $ns).Value -match '/shorts/') { continue }
    $views = $e.SelectSingleNode('.//m:statistics/@views', $ns)
    $desc  = $e.SelectSingleNode('.//m:description', $ns)
    $text  = if ($desc) { ($desc.InnerText -replace 'https?://\S+', '' -replace '\s+', ' ').Trim() } else { '' }
    if ($text.Length -gt 320) { $text = $text.Substring(0, 320) -replace '\s\S*$', '' }
    [pscustomobject]@{
      id = $e.SelectSingleNode('yt:videoId', $ns).InnerText
      t  = $e.SelectSingleNode('a:title', $ns).InnerText
      p  = $e.SelectSingleNode('a:published', $ns).InnerText.Substring(0, 10)
      v  = if ($views) { [long]$views.Value } else { 0 }
      d  = $text
    }
  }
}

$channels = Read-Json (Join-Path $root 'config\channels.json')
$picks    = Read-Json (Join-Path $root 'config\picks.json')
$filter   = Read-Json (Join-Path $root 'config\filter.json')
$notSafe  = '(?i)\b(' + ($filter.unsuitable -join '|') + ')'
$notDocs  = '(?i)\b(' + ($filter.notDocumentary -join '|') + ')\b'

$old = $null
if (Test-Path $out) { try { $old = Read-Json $out } catch {} }
$oldBy = @{}; $embed = @{}
if ($old) { foreach ($v in $old.videos) { $embed[$v.id] = $true; if (-not $oldBy[$v.cid]) { $oldBy[$v.cid] = @() }; $oldBy[$v.cid] += $v } }

# UULF = a channel's full-length uploads without Shorts, UULP = the same by popularity, UC = everything.
$base = 'https://www.youtube.com/feeds/videos.xml?'
$urls = foreach ($c in $channels) {
  $k = $c.id.Substring(2)
  "${base}playlist_id=UULF$k"; "${base}playlist_id=UULP$k"; "${base}channel_id=$($c.id)"
}
$feeds = Get-Many $urls 8

$all = [ordered]@{}; $live = 0; $stale = @(); $missing = @()
foreach ($c in $channels) {
  $k = $c.id.Substring(2)
  $new = $feeds["${base}playlist_id=UULF$k"]
  if ($new.code -ne 200) { $new = $feeds["${base}channel_id=$($c.id)"] }
  $pop = $feeds["${base}playlist_id=UULP$k"]
  $got = @{}
  $only = if ($c.only) { '(?i)\b(' + $c.only + ')' } else { '' }
  foreach ($set in @(@{ r = $new; k = 'new'; n = 10 }, @{ r = $pop; k = 'top'; n = 12 })) {
    $list = @()
    if ($set.r.code -eq 200) { try { $list = @(Read-Feed $set.r.body) } catch {} }
    if ($list.Count) {
      $got[$set.k] = $true
      $list = @($list | Where-Object { $_.t -notmatch $notSafe -and $_.d -notmatch $notSafe -and $_.t -notmatch $notDocs -and $_.t -match $only } | Select-Object -First $set.n)
    } elseif ($oldBy[$c.id]) {
      $list = @($oldBy[$c.id] | Where-Object { $_.k -contains $set.k -and $_.t -notmatch $notSafe -and $_.d -notmatch $notSafe -and $_.t -notmatch $notDocs -and $_.t -match $only })
    }
    foreach ($v in $list) {
      if ($filter.blockedVideos -contains $v.id) { continue }
      if ($all.Contains($v.id)) { if ($all[$v.id].k -notcontains $set.k) { $all[$v.id].k += $set.k }; continue }
      $all[$v.id] = [pscustomobject]@{ id = $v.id; t = $v.t; c = $c.name; cid = $c.id; s = $c.subject; p = $v.p; v = $v.v; d = $v.d; k = @($set.k) }
    }
  }
  if ($got['new']) { $live++ } elseif ($oldBy[$c.id]) { $stale += $c.name } else { $missing += $c.name }
}

# Ask YouTube which videos may be played on other sites; drop the ones that may not.
$oe = 'https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v='
$check = @($all.Keys | Where-Object { -not $embed[$_] }) + @($picks | ForEach-Object { $_.id })
$answers = Get-Many @($check | Select-Object -Unique | ForEach-Object { $oe + $_ }) 3
$blocked = 0
foreach ($id in @($all.Keys)) {
  if ($answers.ContainsKey($oe + $id) -and $answers[$oe + $id].code -ne 200) { $all.Remove($id); $blocked++ }
}

$oldPick = @{}
if ($old) { foreach ($p in $old.picks) { $oldPick[$p.id] = $p } }
$outPicks = @(foreach ($p in $picks) {
  if ($filter.blockedVideos -contains $p.id) { continue }
  $a = $answers[$oe + $p.id]
  if ($a.code -eq 200) {
    [pscustomobject]@{ id = $p.id; t = $p.t; c = ($a.body | ConvertFrom-Json).author_name; s = $p.s; l = $p.l; d = $p.why }
  } elseif ($a.code -notin 400, 401, 403, 404 -and $oldPick[$p.id]) { $oldPick[$p.id] }
  else { "Pick unavailable: $($p.id) $($p.t) ($($a.code))" | Write-Host }
})

if ($all.Count -lt 20) { if ($old) { Save-Lite $old }; 'YouTube could not be reached. Keeping the existing library.'; exit 1 }

$json = [pscustomobject]@{
  updated = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
  channels = @($channels | ForEach-Object { [pscustomobject]@{ name = $_.name; subject = $_.subject; id = $_.id } })
  picks = $outPicks
  videos = @($all.Values)
} | ConvertTo-Json -Depth 5 -Compress
$tmp = "$out.tmp"
[IO.File]::WriteAllText($tmp, $json, $utf8)
Move-Item $tmp $out -Force
Save-Lite (Read-Json $out)
"Library updated: $($all.Count) videos, $($outPicks.Count) picks, $live of $($channels.Count) channels live, $blocked not playable."
if ($stale.Count) { "Using saved copies for: $($stale -join ', ')" }
if ($missing.Count) { "No videos yet, will retry next time: $($missing -join ', ')" }

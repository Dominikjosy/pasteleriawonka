$ErrorActionPreference = 'Stop'
$port = 3000
$root = $PWD

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Host "============================================"
Write-Host "  DULCES WONKA - Servidor corriendo"
Write-Host "  URL: http://localhost:$port/"
Write-Host "  Admin: http://localhost:$port/admin"
Write-Host "============================================"

function Get-MimeType($fileName) {
    $ext = [System.IO.Path]::GetExtension($fileName).ToLower()
    switch ($ext) {
        '.html'  { return 'text/html; charset=utf-8' }
        '.htm'   { return 'text/html; charset=utf-8' }
        '.css'   { return 'text/css; charset=utf-8' }
        '.js'    { return 'application/javascript; charset=utf-8' }
        '.json'  { return 'application/json; charset=utf-8' }
        '.png'   { return 'image/png' }
        '.jpg'   { return 'image/jpeg' }
        '.jpeg'  { return 'image/jpeg' }
        '.webp'  { return 'image/webp' }
        '.gif'   { return 'image/gif' }
        '.svg'   { return 'image/svg+xml' }
        '.ico'   { return 'image/x-icon' }
        '.mp4'   { return 'video/mp4' }
        '.webm'  { return 'video/webm' }
        '.woff'  { return 'font/woff' }
        '.woff2' { return 'font/woff2' }
        '.ttf'   { return 'font/ttf' }
        default  { return 'application/octet-stream' }
    }
}

function Resolve-Route($urlPath) {
    if ($urlPath -eq '/' -or $urlPath -eq '') {
        return '/index.html'
    }

    $cleanPath = $urlPath.TrimStart('/').TrimEnd('/')
    $parts = $cleanPath -split '/'
    $lastPart = $parts[-1]

    $routeMap = @{
        'admin' = 'admin.html'
        'login' = 'admin.html'
        'panel' = 'admin.html'
        'index' = 'index.html'
        'home' = 'index.html'
        'inicio' = 'index.html'
    }

    if ($lastPart -and $routeMap.ContainsKey($lastPart)) {
        $parts[-1] = $routeMap[$lastPart]
        return '/' + ($parts -join '/')
    }

    if ($lastPart -and -not $lastPart.Contains('.')) {
        $withHtml = $cleanPath + '.html'
        $withHtmlPath = Join-Path $root ($withHtml.Replace('/', [System.IO.Path]::DirectorySeparatorChar))
        if (Test-Path $withHtmlPath -PathType Leaf) {
            return '/' + $withHtml
        }
    }

    return $urlPath
}

while ($listener.IsListening) {
    try {
        $ctx = $listener.GetContext()
        $req = $ctx.Request
        $res = $ctx.Response

        $urlPath = $req.Url.LocalPath
        $resolvedPath = Resolve-Route $urlPath
        if ($resolvedPath -ne $urlPath) {
            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Redirect $urlPath -> $resolvedPath"
        }

        $safePath = $resolvedPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
        $file = Join-Path $root $safePath

        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] $($req.HttpMethod) $resolvedPath"

        if (Test-Path $file -PathType Leaf) {
            $res.ContentType = Get-MimeType $file
            $bytes = [System.IO.File]::ReadAllBytes($file)
            $res.ContentLength64 = $bytes.Length
            $res.StatusCode = 200
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $safePathNoPublic = $resolvedPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
            if ($safePathNoPublic.StartsWith('public' + [System.IO.Path]::DirectorySeparatorChar)) {
                $safePathNoPublic = $safePathNoPublic.Substring(7)
            }
            $fileAlt1 = Join-Path $root ('public' + [System.IO.Path]::DirectorySeparatorChar + $safePathNoPublic)
            $fileAlt2 = Join-Path $root $safePathNoPublic

            $finalFile = $null
            if (Test-Path $fileAlt1 -PathType Leaf) { $finalFile = $fileAlt1 }
            elseif (Test-Path $fileAlt2 -PathType Leaf) { $finalFile = $fileAlt2 }

            if ($finalFile) {
                Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Serving from alt path: $finalFile"
                $res.ContentType = Get-MimeType $finalFile
                $bytes = [System.IO.File]::ReadAllBytes($finalFile)
                $res.ContentLength64 = $bytes.Length
                $res.StatusCode = 200
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $res.StatusCode = 404
                $msg = [System.Text.Encoding]::UTF8.GetBytes("<h1>404</h1><p>Ruta: $urlPath</p><a href='/'>Inicio</a>")
                $res.ContentType = 'text/html; charset=utf-8'
                $res.ContentLength64 = $msg.Length
                $res.OutputStream.Write($msg, 0, $msg.Length)
            }
        }

        $res.Close()
    } catch {
        Write-Host "ERROR: $_"
        try { $ctx.Response.StatusCode = 500; $ctx.Response.Close() } catch {}
    }
}

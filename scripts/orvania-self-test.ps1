[CmdletBinding()]
param(
    [string]$BaseUrl = "http://127.0.0.1:8000/",
    [int]$MaxUrls = 100,
    [int]$TimeoutSec = 8
)

$ErrorActionPreference = "Stop"
$passed = 0
$failed = 0
$checked = New-Object System.Collections.Generic.HashSet[string]([StringComparer]::OrdinalIgnoreCase)
$queue = New-Object System.Collections.Generic.Queue[Uri]
$failures = New-Object System.Collections.Generic.List[string]

try {
    $base = [Uri]$BaseUrl
    if ($base.Scheme -ne "http") {
        throw "For safety, this self-test accepts local HTTP only."
    }
    if ($base.Host -notin @("127.0.0.1", "localhost", "::1")) {
        throw "For safety, BaseUrl must point to this computer (127.0.0.1, localhost, or ::1)."
    }
    if ($MaxUrls -lt 1 -or $TimeoutSec -lt 1) {
        throw "MaxUrls and TimeoutSec must both be positive integers."
    }
    $origin = "{0}://{1}:{2}" -f $base.Scheme, $base.Host, $base.Port
    $queue.Enqueue($base)
} catch {
    Write-Host "[FAIL] Invalid BaseUrl: $($_.Exception.Message)" -ForegroundColor Red
    exit 2
}

Write-Host ""
Write-Host "ORVANIA WEBSITE SELF-TEST" -ForegroundColor Cyan
Write-Host "Target: $BaseUrl"
Write-Host "Mode: read-only; same-origin links and assets only"
Write-Host ""

while ($queue.Count -gt 0 -and $checked.Count -lt $MaxUrls) {
    $uri = $queue.Dequeue()
    $builder = New-Object System.UriBuilder($uri)
    $builder.Query = ""
    $builder.Fragment = ""
    $target = $builder.Uri.AbsoluteUri.TrimEnd("/")
    if ($target -eq $origin) { $target = "$origin/" }

    if (-not $checked.Add($target)) { continue }

    try {
        $response = Invoke-WebRequest -Uri $target -Method Get -UseBasicParsing -TimeoutSec $TimeoutSec
        $status = [int]$response.StatusCode
        if ($status -lt 200 -or $status -ge 400) {
            throw "HTTP status $status"
        }

        $passed++
        Write-Host ("[PASS] {0}  HTTP {1}" -f $target, $status) -ForegroundColor Green

        $contentType = [string]$response.Headers["Content-Type"]
        $isHtml = $contentType -match "text/html" -or $target -match "\.html?$"
        if ($isHtml -and $response.Content) {
            $matches = [regex]::Matches(
                [string]$response.Content,
                '(?is)\b(?:href|src)\s*=\s*["'']([^"'']+)["'']'
            )

            foreach ($match in $matches) {
                $raw = [System.Net.WebUtility]::HtmlDecode($match.Groups[1].Value.Trim())
                if (-not $raw -or $raw.StartsWith("#")) { continue }
                if ($raw -match '^(?i)(mailto:|tel:|javascript:|data:|blob:|https?://|//)') { continue }

                try {
                    $child = [Uri]::new($uri, $raw)
                    $childOrigin = "{0}://{1}:{2}" -f $child.Scheme, $child.Host, $child.Port
                    if ($childOrigin -ne $origin) { continue }
                    if ($child.AbsolutePath -match '/(api|auth|login|logout)(/|$)') { continue }
                    if ($child.AbsolutePath -match '/$' -and $child.AbsolutePath -ne "/") { continue }
                    if (-not $checked.Contains($child.AbsoluteUri)) { $queue.Enqueue($child) }
                } catch {
                    $failed++
                    $failures.Add("Invalid local reference '$raw' on $target")
                    Write-Host "[FAIL] Invalid local reference: $raw" -ForegroundColor Red
                }
            }
        }
    } catch {
        $failed++
        $message = $_.Exception.Message
        $failures.Add("$target :: $message")
        Write-Host ("[FAIL] {0} :: {1}" -f $target, $message) -ForegroundColor Red
    }
}

Write-Host ""
Write-Host ("Checked: {0} | Passed: {1} | Failed: {2}" -f $checked.Count, $passed, $failed)
if ($queue.Count -gt 0) {
    Write-Host ("NOTE: URL scan stopped at MaxUrls={0}; remaining references were not checked." -f $MaxUrls) -ForegroundColor Yellow
}

if ($failed -gt 0) {
    Write-Host "RESULT: FAIL" -ForegroundColor Red
    exit 1
}

Write-Host "RESULT: PASS (within the checked scope)" -ForegroundColor Green
Write-Host "This is a basic HTTP/link check, not a security audit or full browser test."
exit 0

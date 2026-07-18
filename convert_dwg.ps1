# convert_dwg.ps1
# PowerShell script using Illustrator COM automation to convert DWG to SVG

$dwgPath = "F:\DELANOVA VIDEOS\PLANO LOTIZACION DUNAS DE SAN JOSE VIRU ultimo 300626.dwg"
$svgPath = "d:\mapa-interactivo\plano-proyecto-propuesta.svg"

if (-not (Test-Path $dwgPath)) {
    Write-Error "DWG file does not exist at: $dwgPath"
    exit 1
}

try {
    Write-Host "Creating Illustrator Application object..."
    $app = New-Object -ComObject Illustrator.Application
    
    # Disable alerts during automation (UserInteractionLevel = -1)
    # Commented out so the user can click OK on the DWG import dialog in Illustrator
    # $app.UserInteractionLevel = -1
    
    Write-Host "Opening DWG file..."
    # 2 = RGB color space
    $doc = $app.Open($dwgPath, 2)
    
    Write-Host "Exporting to SVG..."
    # Create SVG export options
    $exportOptions = New-Object -ComObject Illustrator.ExportOptionsSVG
    $exportOptions.EmbedRasterImages = $true
    $exportOptions.EmbedAllFonts = $true
    
    # 2 = ExportType.SVG
    $doc.Export($svgPath, 2, $exportOptions)
    
    Write-Host "Closing document..."
    # 2 = SaveOptions.DONOTSAVECHANGES
    $doc.Close(2)
    
    Write-Host "Conversion finished successfully!"
} catch {
    Write-Error "An error occurred: $_"
    exit 1
}

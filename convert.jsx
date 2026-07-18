// convert.jsx
// ExtendScript for Adobe Illustrator to convert DWG to SVG

#target illustrator

function main() {
    var dwgPath = "F:\\DELANOVA VIDEOS\\PLANO LOTIZACION DUNAS DE SAN JOSE VIRU ultimo 300626.dwg";
    var svgPath = "d:\\mapa-interactivo\\plano-proyecto-propuesta.svg";
    
    var dwgFile = new File(dwgPath);
    if (!dwgFile.exists) {
        alert("DWG file does not exist at: " + dwgPath);
        return;
    }
    
    // Set interaction level to avoid dialogs
    var oldInteractionLevel = app.userInteractionLevel;
    app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS;
    
    try {
        // Open options for DWG
        var openOptions = new DWGOpenOptions();
        // Standard AutoCAD files are usually in Millimeters or Meters
        openOptions.unit = DwgUnit.Millimeters; 
        openOptions.globalScaleOption = DwgSubDimensionScaleOption.originalSize;
        
        var doc = app.open(dwgFile, DocumentColorSpace.RGB, openOptions);
        
        // Export options for SVG
        var svgFile = new File(svgPath);
        var exportOptions = new ExportOptionsSVG();
        exportOptions.embedRasterImages = true;
        exportOptions.embedAllFonts = true;
        exportOptions.compressed = false;
        exportOptions.coordinatePrecision = 3;
        
        doc.exportFile(svgFile, ExportType.SVG, exportOptions);
        doc.close(SaveOptions.DONOTSAVECHANGES);
        
    } catch (e) {
        alert("Error during conversion: " + e.toString());
    } finally {
        app.userInteractionLevel = oldInteractionLevel;
    }
}

main();

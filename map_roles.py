import os
import glob
import pandas as pd
from roles_data import roles_requirements

prof_dir = "eval EDRU/PROFESIONALES"
pdfs = glob.glob(os.path.join(prof_dir, "*.pdf"))

# Manual mapping based on filenames observed in the directory
file_mapping = {
    "Director de Consultoría": "DIRECTO DE CONSULTORIA  - EDGAR GERARDO LORA LEON.pdf",
    "Ingeniero Topográfico": "1. INGENIERO TOPOGRAFICO - JOSÉ WILCHES - compromiso.pdf",
    "Geotecnista": "2. GEOTECNISTA - DIEGO REYES - Compromiso.pdf",
    "Especialista en Ingeniería de Pavimentos": "Formato Carta de compromiso - ing pavimentos.pdf", # Might need to inspect this one
    "Arquitecto Especializado": "Formato Carta de compromiso - ARQUITECTO.pdf", # General architect? Let's check others
    "Especialista en paisajismo": "Formato Carta de compromiso -paisajista.pdf",
    "Especialista en bioclimática": "3. BIOCLIMATICO - LUIS CRISTANCHO - Compromiso.pdf",
    "Ingeniero Mecánico diseño Red HVAC": "4. HVAC - WILSON MARTIN - Compromiso.pdf",
    "Profesional Especializado con experiencia en diseño geométrico de vías": "5. DISEÑO DE VIAS - SANDRO PRIERO - Compromiso.pdf",
    "Ingeniero Estructural": "6. ESTRUCTURAL -GERMAN ALFONSO - Compromiso.pdf",
    "Profesional Especializado con experiencia en Redes Hidrosanitarias y RCI": "7. RCI - RENNY BALANTA - Compromiso.pdf",
    "Ingeniero Eléctrico 1": "8. ELECTRICO 1 - ELIZABETH ECHEVERRY - Compromiso.pdf",
    "Ingeniero Eléctrico 2": "9. ELECTRICO 2 - WILLIAM MARTINEZ - Compromiso.pdf",
    "Ingeniero Eléctrico Especializado": "Formato Carta de compromiso - ing electrico.pdf", # Might be specialized
    "Ingeniero Civil y/o Ingeniero mecánico o afines": "10. INGENIERO CIVIL GAS - WILLIAM BAYONA - Compromiso.pdf", # Assuming Gas is related to mechanics/civil
    "Arqueólogo o antropólogo con especialización": "2. ARQUEOLOGO - MARCELA BERNAL - Compromiso_OK.pdf",
    "Arquitecto con experiencia en Patrimonio": "12. ARQ PRATRIMANIO - DORIS NOY - Compromiso.pdf",
    "Ingeniero Civil o Arquitecto Especializado 1": "13.ING ESPECIALIZADO No. 1- MANUEL MOLINA - Compromiso.pdf",
    "Ingeniero Civil o Arquitecto Especializado 2": "14. ING ESPECILIZADO No. 2 - JHON SALAZAR - Compromiso.pdf",
    "Coordinador BIM": "15. COOR BIM - MARIO COLMENARES - Compromiso.pdf",
    "Modelador BIM 1": "16. MODELADOR BIM No. 1 - DANIELA CAMPO - Compromiso.pdf",
    "Modelador BIM 2": "17. MODELADOR BIM No. 2 - CAMILO BECERRA- Compromiso.pdf",
    "Modelador BIM 3": "18. MODELADOR BIM No. 3 - LEONARDO MONTAÑEZ - Compromiso.pdf"
}

# Update roles with mapped file
for role in roles_requirements:
    mapped_file = file_mapping.get(role["Cargo"])
    if mapped_file:
        role["Archivo"] = mapped_file
    else:
        role["Archivo"] = None

print("Mapping complete.")
# Optional: print roles without a mapped file
missing = [r["Cargo"] for r in roles_requirements if not r.get("Archivo")]
if missing:
    print("Roles missing a mapped file:", missing)

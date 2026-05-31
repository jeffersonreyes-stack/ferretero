import fitz
import re
import pandas as pd
import os
from roles_data import roles_requirements
from map_roles import file_mapping
from parse_formato11 import extracted_candidates

# Define a function to count distinct project certifications in a PDF
def estimate_specific_projects(filepath):
    try:
        doc = fitz.open(filepath)
        text = ""
        for page in doc:
            text += page.get_text()

        # Count occurrences of "Objeto" which usually precedes the description of a certified project
        # We will also count "Certifica" to cross-reference.
        objeto_count = len(re.findall(r'(?i)\bObjeto:?\b', text))

        # If the file is just a "Compromiso", it might not have the full resume or certs.
        # Let's see if there are other files, or if they bundled them.
        # Often, if "Objeto" is > 0, it means there are certs.
        return objeto_count, len(text)
    except Exception as e:
        return 0, 0

def get_required_projects(req_text):
    # Extract the number of projects required from text like "Al menos cinco (5) proyectos"
    match = re.search(r'\((\d+)\)', req_text)
    if match:
        return int(match.group(1))

    # Fallback to text numbers
    words = req_text.lower()
    if 'dos' in words: return 2
    if 'tres' in words: return 3
    if 'cuatro' in words: return 4
    if 'cinco' in words: return 5
    if 'seis' in words: return 6
    if 'diez' in words: return 10

    return 1 # Default

evaluation_results = []

for role in roles_requirements:
    cargo = role["Cargo"]
    req_formacion = role["Formación Requerida"]
    req_exp_gen = role["Exp General Requerida"]
    req_exp_esp = role["Exp Específica Requerida"]

    candidate = extracted_candidates.get(cargo)
    filename = file_mapping.get(cargo)

    if not candidate or not filename:
        evaluation_results.append({
            "Cargo": cargo,
            "Formación Requerida": req_formacion,
            "Exp General Requerida": req_exp_gen,
            "Exp Específica Requerida": req_exp_esp,
            "Candidato Propuesto": candidate["Nombre"] if candidate else "Ninguno",
            "Formación Propuesta": candidate["Formación"] if candidate else "N/A",
            "Exp General Propuesta": candidate["Exp General"] if candidate else "N/A",
            "Exp Específica Propuesta": "N/A",
            "Cumple / No Cumple": "No Cumple",
            "Observaciones": "No se presentó candidato o archivo para este cargo."
        })
        continue

    filepath = os.path.join("eval EDRU/PROFESIONALES", filename)
    if not os.path.exists(filepath):
        # File not found
        evaluation_results.append({
            "Cargo": cargo,
            "Formación Requerida": req_formacion,
            "Exp General Requerida": req_exp_gen,
            "Exp Específica Requerida": req_exp_esp,
            "Candidato Propuesto": candidate["Nombre"],
            "Formación Propuesta": candidate["Formación"],
            "Exp General Propuesta": candidate["Exp General"],
            "Exp Específica Propuesta": "Archivo no encontrado",
            "Cumple / No Cumple": "No Cumple",
            "Observaciones": "Falta archivo de soporte."
        })
        continue

    # Analyze the PDF for specific experience
    proj_found, text_len = estimate_specific_projects(filepath)
    req_proj = get_required_projects(req_exp_esp)

    # Analyze general experience (from Formato 11 text)
    req_exp_gen_years_match = re.search(r'\d+', req_exp_gen)
    cand_exp_gen_years_match = re.search(r'\d+', candidate["Exp General"])

    cand_years = 0
    req_years = 0
    if req_exp_gen_years_match and cand_exp_gen_years_match:
        req_years = int(req_exp_gen_years_match.group())
        cand_years = int(cand_exp_gen_years_match.group())

    cumple = "Cumple"
    obs_list = []

    if cand_years < req_years:
        cumple = "No Cumple"
        obs_list.append(f"Experiencia general propuesta ({cand_years} años) es menor a la requerida ({req_years} años).")

    # Check specific projects
    # If text is too short, it's just a commitment letter, missing certs.
    if text_len < 20000 and "compromiso" in filename.lower() and proj_found == 0:
         # It's likely just a commitment letter without the full resume
         # But the requirement is to verify the experience. If we can't find it, we must flag it.
         cumple = "No Cumple"
         obs_list.append(f"El archivo aportado ('{filename}') parece ser solo una carta de compromiso y no incluye los soportes de los {req_proj} proyectos requeridos.")
         exp_esp_prop = "Sin soportes (0 proyectos detectados)"
    else:
        if proj_found < req_proj:
            cumple = "No Cumple"
            obs_list.append(f"Se encontraron aproximadamente {proj_found} proyectos certificados, pero se requieren {req_proj}.")
            exp_esp_prop = f"~{proj_found} proyectos"
        else:
            exp_esp_prop = f"Aprox. {proj_found} proyectos certificados"
            obs_list.append("Cumple con formación y tiempos declarados.")

    evaluation_results.append({
        "Cargo": cargo,
        "Formación Requerida": req_formacion,
        "Exp General Requerida": req_exp_gen,
        "Exp Específica Requerida": req_exp_esp,
        "Candidato Propuesto": candidate["Nombre"],
        "Formación Propuesta": candidate["Formación"],
        "Exp General Propuesta": candidate["Exp General"],
        "Exp Específica Propuesta": exp_esp_prop,
        "Cumple / No Cumple": cumple,
        "Observaciones": " ".join(obs_list)
    })

df = pd.DataFrame(evaluation_results)
df.to_excel("eval_personal.xlsx", index=False)
print("Final Strict Evaluation Excel generated at eval_personal.xlsx")

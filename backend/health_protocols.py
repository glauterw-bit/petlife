"""
Protocolos de saúde recomendados (cães e gatos) — sugestões automáticas
de vacinas, antiparasitários e check-ups baseado em espécie + idade.

Cada sugestão leva `source` (chave de SOURCES), mostrada ao tutor como
"Fonte: ...". Só citamos a fonte que foi conferida; o resto aparece como
orientação geral, para o tutor confirmar com o veterinário.

- WSAVA 2024: Squires RA et al., "2024 guidelines for the vaccination of dogs
  and cats", J Small Anim Pract 65(5):277-316, doi:10.1111/jsap.13718.
  Série de filhote a cada 2-4 semanas até 16 semanas ou mais; reforço com
  26 semanas ou depois (em vez de esperar 12-16 meses); leptospirose com
  reforço anual; FeLV essencial para gatos com menos de 1 ano.
- ESCCAP GL1 (vermes em cães): a cada 2 semanas desde os 14 dias até 2
  semanas após o desmame; mensal até 6 meses se o risco continua.
Não substitui orientação veterinária presencial.
"""
from datetime import date, datetime, timedelta
from typing import List, Dict, Optional


# Fonte exibida sob cada sugestão. Rótulos em pt-BR; health_protocols_i18n
# traduz para en/es.
SOURCES: Dict[str, str] = {
    "wsava2024": "WSAVA 2024",
    "esccap": "ESCCAP (guia de vermes)",
    "rabies": "Bula da vacina e lei local",
    "label": "Bula do produto",
    "general": "Orientação geral, confirme com o veterinário",
}


def _months_between(start: date, end: date) -> int:
    return (end.year - start.year) * 12 + (end.month - start.month)


def _to_date(d) -> Optional[date]:
    if d is None:
        return None
    if isinstance(d, datetime):
        return d.date()
    if isinstance(d, date):
        return d
    return None


def get_age_phase(species: str, birth_date) -> str:
    """Retorna 'puppy_kitten' | 'young' | 'adult' | 'senior' baseado em espécie+idade."""
    bd = _to_date(birth_date)
    if not bd:
        return "adult"
    today = date.today()
    age_months = _months_between(bd, today)

    if species == "dog":
        if age_months < 12:
            return "puppy_kitten"
        if age_months < 24:
            return "young"
        if age_months < 84:  # < 7 anos
            return "adult"
        return "senior"
    # cat
    if age_months < 12:
        return "puppy_kitten"
    if age_months < 24:
        return "young"
    if age_months < 120:  # < 10 anos
        return "adult"
    return "senior"


def suggested_health_plan(species: str, birth_date, has_vaccines: List[str]) -> Dict:
    """Retorna lista de protocolos sugeridos baseado em fase de vida + vacinas já aplicadas."""
    bd = _to_date(birth_date)
    today = date.today()
    age_months = _months_between(bd, today) if bd else None
    phase = get_age_phase(species, birth_date)
    has_lower = {v.lower() for v in (has_vaccines or [])}

    suggestions: List[Dict] = []

    if species == "dog":
        # Filhotes: V8/V10 (3 doses) entre 6-16 semanas + antirrábica aos 4 meses
        if phase == "puppy_kitten":
            if not any("v8" in v or "v10" in v or "polival" in v for v in has_lower):
                suggestions.append({
                    "title": "Vacina V8 ou V10 (1ª dose)",
                    "description": "Primeira dose da vacina polivalente — entre 6 e 8 semanas.",
                    "category": "vacina",
                    "urgency": "alta",
                    "source": "wsava2024",
                })
                suggestions.append({
                    "title": "Vacina V8/V10 (2ª e 3ª doses)",
                    "description": "Reforços a cada 21-28 dias até completar 16 semanas.",
                    "category": "vacina",
                    "urgency": "alta",
                    "source": "wsava2024",
                })
            # WSAVA 2024: reforço com 26 semanas ou depois, em vez de esperar
            # 12-16 meses — protege quem ainda tinha anticorpos da mãe na 16ª semana.
            suggestions.append({
                "title": "Reforço da V8/V10 com 26 semanas (6 meses)",
                "description": "Uma dose a mais da polivalente com 26 semanas de idade ou depois, em vez de esperar 1 ano. Protege o filhote em que as primeiras doses podem não ter funcionado por causa dos anticorpos da mãe. Combine a data com o veterinário.",
                "category": "vacina",
                "urgency": "media",
                "source": "wsava2024",
            })
            if "antirrábica" not in has_lower and "antirabica" not in has_lower and "rabies" not in has_lower:
                if age_months is None or age_months >= 3:
                    suggestions.append({
                        "title": "Vacina Antirrábica",
                        "description": "A partir dos 4 meses de idade. Exigida para viajar e em muitas cidades; o Ministério da Saúde faz campanhas de vacinação.",
                        "category": "vacina",
                        "urgency": "alta",
                        "source": "rabies",
                    })
            suggestions.append({
                "title": "Vermífugo",
                "description": "A cada 15 dias desde as 2 semanas de vida até 2 semanas depois do desmame. Depois, todo mês até 6 meses se ele tem contato com rua ou outros animais. Combine com o veterinário.",
                "category": "vermífugo",
                "urgency": "media",
                "source": "esccap",
            })
            suggestions.append({
                "title": "Castração (planejamento)",
                "description": "Conversar com o veterinário sobre castração entre 6-12 meses.",
                "category": "consulta",
                "urgency": "baixa",
                "source": "general",
            })
        elif phase in ("young", "adult"):
            suggestions.append({
                "title": "Reforço anual V8/V10",
                "description": "Revacinar uma vez por ano. A proteção contra leptospirose, que faz parte da V8/V10, só dura cerca de 1 ano.",
                "category": "vacina",
                "urgency": "media",
                "source": "wsava2024",
            })
            suggestions.append({
                "title": "Reforço anual antirrábica",
                "description": "Antirrábica deve ser reforçada anualmente.",
                "category": "vacina",
                "urgency": "media",
                "source": "rabies",
            })
            suggestions.append({
                "title": "Vermífugo trimestral",
                "description": "Aplicar vermífugo a cada 3 meses.",
                "category": "vermífugo",
                "urgency": "media",
                "source": "general",
            })
            suggestions.append({
                "title": "Antipulgas e carrapatos",
                "description": "Aplicar antipulgas e carrapaticida no intervalo indicado na bula do produto.",
                "category": "parasitas",
                "urgency": "media",
                "source": "label",
            })
            suggestions.append({
                "title": "Check-up anual",
                "description": "Consulta veterinária anual com exames de sangue básicos.",
                "category": "consulta",
                "urgency": "media",
                "source": "general",
            })
            suggestions.append({
                "title": "Limpeza dental (avaliar)",
                "description": "Avaliar saúde bucal anualmente; tartarismo é comum em adultos.",
                "category": "consulta",
                "urgency": "baixa",
                "source": "general",
            })
        elif phase == "senior":
            suggestions.append({
                "title": "Check-up semestral",
                "description": "Cães seniores (7+ anos) precisam de avaliação a cada 6 meses.",
                "category": "consulta",
                "urgency": "alta",
                "source": "general",
            })
            suggestions.append({
                "title": "Hemograma + bioquímico semestral",
                "description": "Detecção precoce de doenças renais/hepáticas comuns em seniores.",
                "category": "exame",
                "urgency": "alta",
                "source": "general",
            })
            suggestions.append({
                "title": "Reforço anual antirrábica + V8/V10",
                "description": "Manter calendário vacinal mesmo na terceira idade.",
                "category": "vacina",
                "urgency": "media",
                "source": "general",
            })
            suggestions.append({
                "title": "Avaliação articular",
                "description": "Dificuldade para levantar, subir escada ou pular? Leve ao veterinário para avaliar as articulações.",
                "category": "consulta",
                "urgency": "media",
                "source": "general",
            })
    else:  # cat
        if phase == "puppy_kitten":
            if not any("v3" in v or "v4" in v or "v5" in v or "polival" in v for v in has_lower):
                suggestions.append({
                    "title": "Vacina V3, V4 ou V5 (1ª dose)",
                    "description": "Primeira dose da vacina felina polivalente — a partir de 60 dias.",
                    "category": "vacina",
                    "urgency": "alta",
                    "source": "wsava2024",
                })
                suggestions.append({
                    "title": "Vacina V3/V4/V5 (doses seguintes)",
                    "description": "Série de vacinas a cada 3-4 semanas até 16 semanas de idade ou mais (geralmente 3 doses). Confirme com o veterinário.",
                    "category": "vacina",
                    "urgency": "alta",
                    "source": "wsava2024",
                })
            suggestions.append({
                "title": "Reforço da V3/V4/V5 com 26 semanas (6 meses)",
                "description": "Uma dose a mais da vacina felina com 26 semanas de idade ou depois, em vez de esperar 1 ano. Protege o filhote em que as primeiras doses podem não ter funcionado por causa dos anticorpos da mãe. Combine a data com o veterinário.",
                "category": "vacina",
                "urgency": "media",
                "source": "wsava2024",
            })
            if "antirrábica" not in has_lower and "antirabica" not in has_lower and "rabies" not in has_lower:
                if age_months is None or age_months >= 3:
                    suggestions.append({
                        "title": "Vacina Antirrábica",
                        "description": "Aplicar a partir dos 4 meses; reforço anual.",
                        "category": "vacina",
                        "urgency": "alta",
                        "source": "rabies",
                    })
            if "felv" not in has_lower and "leucemia" not in has_lower:
                suggestions.append({
                    "title": "Vacina FeLV (Leucemia Felina)",
                    "description": "Considerada essencial para gatos com menos de 1 ano (WSAVA 2024). Para adultos com acesso à rua ou que convivem com gatos que saem, converse com o veterinário sobre vacina e teste.",
                    "category": "vacina",
                    "urgency": "media",
                    "source": "wsava2024",
                })
            suggestions.append({
                "title": "Vermífugo",
                "description": "A cada 15 dias até 3 meses; depois mensal até 6 meses.",
                "category": "vermífugo",
                "urgency": "media",
                "source": "general",
            })
            suggestions.append({
                "title": "Castração",
                "description": "Converse com o veterinário sobre a idade ideal.",
                "category": "consulta",
                "urgency": "media",
                "source": "general",
            })
        elif phase in ("young", "adult"):
            suggestions.append({
                "title": "Reforço anual V3/V4/V5",
                "description": "No Brasil o reforço costuma ser anual. Para gatos que não saem de casa, a WSAVA aceita intervalos maiores. Combine com o veterinário.",
                "category": "vacina",
                "urgency": "media",
                "source": "wsava2024",
            })
            suggestions.append({
                "title": "Reforço anual antirrábica",
                "description": "Antirrábica deve ser reforçada anualmente.",
                "category": "vacina",
                "urgency": "media",
                "source": "rabies",
            })
            suggestions.append({
                "title": "Vermífugo trimestral",
                "description": "A cada 3 meses para gatos com acesso à rua; semestral pra apartamento.",
                "category": "vermífugo",
                "urgency": "media",
                "source": "general",
            })
            suggestions.append({
                "title": "Antipulgas e carrapatos",
                "description": "Aplicar no intervalo indicado na bula, só com produto para gatos (nunca use produto de cão).",
                "category": "parasitas",
                "urgency": "media",
                "source": "label",
            })
            suggestions.append({
                "title": "Check-up anual",
                "description": "Consulta + exames básicos uma vez ao ano.",
                "category": "consulta",
                "urgency": "media",
                "source": "general",
            })
            suggestions.append({
                "title": "Teste FIV/FeLV",
                "description": "Idealmente uma vez na vida — duas vezes se houver acesso à rua.",
                "category": "exame",
                "urgency": "baixa",
                "source": "general",
            })
        elif phase == "senior":
            suggestions.append({
                "title": "Check-up semestral",
                "description": "Gatos seniores (10+ anos) — avaliação a cada 6 meses.",
                "category": "consulta",
                "urgency": "alta",
                "source": "general",
            })
            suggestions.append({
                "title": "Função renal + tireoide",
                "description": "Doença renal crônica e hipertireoidismo são frequentes em gatos seniores.",
                "category": "exame",
                "urgency": "alta",
                "source": "general",
            })
            suggestions.append({
                "title": "Reforço anual vacinas",
                "description": "Manter polivalente + antirrábica em dia.",
                "category": "vacina",
                "urgency": "media",
                "source": "general",
            })

    for item in suggestions:
        item["source_label"] = SOURCES.get(item.get("source", "general"), SOURCES["general"])

    return {
        "phase": phase,
        "phase_label": {
            "puppy_kitten": "Filhote",
            "young": "Jovem (1-2 anos)",
            "adult": "Adulto",
            "senior": "Senior",
        }[phase],
        "age_months": age_months,
        "suggestions": suggestions,
    }

from __future__ import annotations

import argparse
import json
import re
import unicodedata
from pathlib import Path

import openpyxl


DEFAULT_SOURCE = Path(r"C:\Users\henri\Downloads\LISTA DE CHECK IN DE CIAS AEREAS.xlsx")
DEFAULT_OUTPUT = Path(__file__).resolve().parents[1] / "data" / "airlines.js"

URL_OVERRIDES_BY_AIRLINE = {
    # Ajustes validados manualmente para links desatualizados da planilha.
    "Azul Linhas Aéreas": "https://www.voeazul.com.br/br/pt/home/azulwebcheckin.html",
    "GOL Linhas Aéreas": "https://b2c.voegol.com.br/check-in",
    "Air Caraïbes": "https://www.aircaraibes.com/en/before-travel/online-check-in",
    "Boliviana de Aviación": "https://www.boa.bo/",
    "Vueling": "https://tickets.vueling.com/checkin",
    "Air Zimbabwe": "https://www.airzimbabwe.aero/prepare-travel/check",
    "Batik Air": "https://checkin.batikair.com/dx/IDCI/",
    "FlyEgypt": "https://www.flyegypt.com/manage",
    "Sriwijaya Air": "https://webcheckin.sriwijayaair.co.id",
}


def normalize_sort(value: str) -> str:
    text = unicodedata.normalize("NFD", value)
    text = "".join(char for char in text if unicodedata.category(char) != "Mn")
    text = re.sub(r"\s+", " ", text).strip().lower()
    return text


def stringify(value: object) -> str:
    if value is None:
        return ""

    if isinstance(value, float) and value.is_integer():
        value = int(value)

    return str(value).strip()


def read_airlines(source: Path) -> list[dict[str, str]]:
    workbook = openpyxl.load_workbook(source, data_only=True)
    worksheet = workbook[workbook.sheetnames[0]]

    airlines = []

    for row_index, row in enumerate(
        worksheet.iter_rows(min_row=2, values_only=True), start=2
    ):
        if not any(cell is not None and cell != "" for cell in row):
            continue

        airline = {
            "id": f"airline-{row_index}",
            "country": stringify(row[1]),
            "airline": stringify(row[2]),
            "prefix": stringify(row[3]),
            "iata": stringify(row[4]),
            "url": stringify(row[5]),
        }

        if not airline["airline"] or not airline["url"]:
            continue

        if airline["airline"] in URL_OVERRIDES_BY_AIRLINE:
            airline["url"] = URL_OVERRIDES_BY_AIRLINE[airline["airline"]]

        airlines.append(airline)

    airlines.sort(
        key=lambda item: (
            normalize_sort(item["airline"]),
            normalize_sort(item["country"]),
        )
    )
    return airlines


def write_output(destination: Path, airlines: list[dict[str, str]]) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(
        "window.AIRLINES = "
        + json.dumps(airlines, ensure_ascii=False, indent=2)
        + ";\n",
        encoding="utf-8",
    )


def main() -> None:
    parser = argparse.ArgumentParser(
        description=(
            "Converte a planilha de check-in em uma base JavaScript consumida pelo front."
        )
    )
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()

    airlines = read_airlines(args.source)
    write_output(args.output, airlines)
    print(f"{len(airlines)} companhias exportadas para {args.output}")


if __name__ == "__main__":
    main()

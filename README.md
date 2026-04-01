# 4way Check-in

Página estática para localizar a companhia aérea do pacote e encaminhar o passageiro para o check-in oficial.

## Arquivos principais

- `index.html`: estrutura da página
- `styles.css`: layout e identidade visual
- `app.js`: busca, filtros, seleção e CTA final
- `scripts/export_airlines.py`: converte a planilha em `data/airlines.js`

## Atualizar a base da planilha

```powershell
python .\scripts\export_airlines.py
```

Se a planilha estiver em outro local:

```powershell
python .\scripts\export_airlines.py --source "C:\caminho\arquivo.xlsx"
```

## Abrir localmente

Opção simples:

```powershell
start .\index.html
```

Ou sirva a pasta localmente:

```powershell
python -m http.server 8000
```

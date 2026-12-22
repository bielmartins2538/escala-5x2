# Escala 5x2 · Gestão A&B

App grátis e sem cadastro para montar a escala 5x2 de restaurantes: equipe, horários (saída calculada pela jornada + intervalo), 2 folgas por semana, cobertura de gente por dia e por função, quadro do mês com férias e atestados, nota da escala e fichas mensais individuais para imprimir e assinar.

Os dados ficam só no navegador de quem usa (localStorage). Nada é enviado para servidor.

**Usar:** https://bielmartins2538.github.io/escala-5x2/

Feito pela [Gestão A&B · Consultoria em Alimentos e Bebidas](https://bielmartins2538.github.io/gestao-ab/).

## Arquivos
- `assets/js/escala.js` regras e cálculos (horas, calendário, feriados nacionais, nota da escala, distribuir folgas, importar planilha)
- `assets/js/app.js` telas (Hoje, Semana, Mês, Equipe, Mais) e impressão
- `assets/js/planilha.js` leitor de .xlsx/.csv sem biblioteca externa
- `assets/js/exemplo.js` restaurantes de exemplo (nomes inventados)

Ao mudar JS/CSS, suba o `?v=N` no `index.html`.

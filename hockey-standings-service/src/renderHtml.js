import { resolveVisualConfig } from "./config.js";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildStandingsHtml(model) {
  const visualConfig = model.visualConfig || resolveVisualConfig();
  const { font, tableLabels, theme } = visualConfig;
  const rankEmojis = ["\uD83E\uDD47", "\uD83E\uDD48", "\uD83E\uDD49"];

  const rowsHtml = model.rows.map((row, i) => {
    const rankDisplay = rankEmojis[i] || String(i + 1);
    const [team, wir, sow, sol, l, pts, gf, ga, gd] = row;

    return `
      <tr>
        <td class="rank">${escapeHtml(rankDisplay)}</td>
        <td class="team">${escapeHtml(team)}</td>
        <td>${escapeHtml(wir)}</td>
        <td>${escapeHtml(sow)}</td>
        <td>${escapeHtml(sol)}</td>
        <td>${escapeHtml(l)}</td>
        <td class="pts">${escapeHtml(pts)}</td>
        <td>${escapeHtml(gf)}</td>
        <td>${escapeHtml(ga)}</td>
        <td class="gd">${escapeHtml(gd)}</td>
      </tr>
    `;
  }).join("");

  const pointsLegendRow = `
    <tr class="legend-row">
      <td></td>
      <td class="legend-label">${escapeHtml(tableLabels.pointValues)}</td>
      <td>3</td>
      <td>2</td>
      <td>1</td>
      <td></td>
      <td></td>
      <td></td>
      <td></td>
      <td></td>
    </tr>
  `;

  const titleText = visualConfig.title.text || model.seasonName;
  const title = [
    visualConfig.title.leftEmojis,
    titleText,
    visualConfig.title.rightEmojis
  ].filter((value) => String(value || "").trim() !== "").join(" ");
  const fontImport = font.googleFont
    ? `@import url('https://fonts.googleapis.com/css2?family=${encodeURIComponent(font.googleFont)}:wght@500;600;700&display=swap');`
    : "";

  return `
    <html>
      <head>
        <meta charset="UTF-8" />
        <style>
          ${fontImport}

          :root{
            --bgTop: ${theme.bgTop};
            --bgBottom: ${theme.bgBottom};
            --card: ${theme.card};
            --ink: ${theme.ink};

            --header: ${theme.header};
            --headerDark: ${theme.headerDark};
            --headerText: ${theme.headerText};

            --border: ${theme.border};
            --grid: ${theme.grid};

            --rowA: ${theme.rowA};
            --rowB: ${theme.rowB};

            --legend: ${theme.legend};
            --legendText: ${theme.legendText};

            --title: ${theme.title};
            --pts: ${theme.pts};
            --gd: ${theme.gd};
            --outerBorder: ${theme.outerBorder};
          }

          html, body {
            margin: 0;
            padding: 0;
            height: 100%;
            background:
              radial-gradient(900px 500px at 20% 15%, rgba(244, 154, 194, 0.18), transparent 60%),
              radial-gradient(900px 500px at 80% 85%, rgba(109, 190, 123, 0.18), transparent 60%),
              linear-gradient(180deg, var(--bgTop), var(--bgBottom));
            display: flex;
            justify-content: center;
            align-items: center;
          }

          body {
            font-family: ${font.fontFamily};
            color: var(--ink);
          }

          .container {
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            padding: 24px 24px 20px 24px;
            background: var(--card);
            border: 3px solid var(--outerBorder);
            border-radius: 22px;
            box-shadow: 0 16px 34px rgba(0,0,0,0.16);
          }

          h1 {
            font-size: 34px;
            line-height: 1.1;
            margin: 0 0 14px 0;
            text-align: center;
            font-weight: ${font.titleWeight};
            letter-spacing: 0.2px;
            color: var(--title);
          }

          table {
            border-collapse: collapse;
            border: 5px solid var(--border);
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 10px 20px rgba(0,0,0,0.10);
            min-width: 760px;
            background: white;
          }

          thead th {
            background: linear-gradient(180deg, var(--header), var(--headerDark));
            color: var(--headerText);
            padding: 12px 10px;
            text-align: center;
            font-size: 16px;
            font-weight: ${font.headerWeight};
            letter-spacing: 0.5px;
            border-right: 1px solid rgba(255,255,255,0.16);
          }

          thead th:last-child {
            border-right: none;
          }

          tbody td {
            padding: 12px 10px;
            text-align: center;
            border: 1px solid var(--grid);
            font-size: 15px;
            font-weight: ${font.cellWeight};
            color: var(--ink);
          }

          tbody tr:nth-child(odd)  {
            background: var(--rowA);
          }

          tbody tr:nth-child(even) {
            background: var(--rowB);
          }

          td.rank {
            width: 64px;
            font-weight: ${font.emphasisWeight};
          }

          td.team {
            text-align: left;
            padding-left: 14px;
            font-weight: ${font.emphasisWeight};
          }

          td.pts {
            font-weight: ${font.emphasisWeight};
            color: var(--pts);
          }

          td.gd {
            font-weight: ${font.emphasisWeight};
            color: var(--gd);
          }

          .legend-row td {
            background: var(--legend) !important;
            color: var(--legendText) !important;
            border-color: rgba(255,255,255,0.12) !important;
            font-weight: ${font.emphasisWeight};
          }

          .legend-label {
            text-align: left !important;
            padding-left: 14px !important;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>${escapeHtml(title)}</h1>
          <table>
            <thead>
              <tr>
                <th>${escapeHtml(tableLabels.rank)}</th>
                <th>${escapeHtml(tableLabels.team)}</th>
                <th>${escapeHtml(tableLabels.wir)}</th>
                <th>${escapeHtml(tableLabels.sow)}</th>
                <th>${escapeHtml(tableLabels.sol)}</th>
                <th>${escapeHtml(tableLabels.l)}</th>
                <th>${escapeHtml(tableLabels.pts)}</th>
                <th>${escapeHtml(tableLabels.gf)}</th>
                <th>${escapeHtml(tableLabels.ga)}</th>
                <th>${escapeHtml(tableLabels.gd)}</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml + pointsLegendRow}
            </tbody>
          </table>
        </div>
      </body>
    </html>
  `;
}

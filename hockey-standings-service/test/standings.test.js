import assert from "node:assert/strict";
import test from "node:test";
import { buildRenderModel, hashRenderModel } from "../src/standings.js";
import { buildStandingsHtml } from "../src/renderHtml.js";

test("sorts rows by points, wins in regulation, then goal differential", () => {
  const model = buildRenderModel({
    seasonName: "Test Season",
    rows: [
      ["B", 3, 0, 0, 0, 10, 0, 0, 5],
      ["A", 4, 0, 0, 0, 10, 0, 0, 1],
      ["C", 5, 0, 0, 0, 8, 0, 0, 10]
    ]
  });

  assert.deepEqual(model.rows.map((row) => row[0]), ["A", "B", "C"]);
});

test("escapes sheet values before rendering html", () => {
  const model = buildRenderModel({
    seasonName: "Test Season",
    rows: [["<script>alert(1)</script>", 1, 0, 0, 0, 3, 2, 1, 1]]
  });

  const html = buildStandingsHtml(model);

  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
});

test("rejects a missing season name", () => {
  assert.throws(
    () => buildRenderModel({
      rows: [["Team", 1, 0, 0, 0, 3, 2, 1, 1]]
    }),
    /non-blank seasonName/
  );
});

test("hash changes when standings change", () => {
  const first = buildRenderModel({
    seasonName: "Test Season",
    rows: [["Team", 1, 0, 0, 0, 3, 2, 1, 1]]
  });
  const second = buildRenderModel({
    seasonName: "Test Season",
    rows: [["Team", 2, 0, 0, 0, 6, 4, 1, 3]]
  });

  assert.notEqual(hashRenderModel(first), hashRenderModel(second));
});

test("merges visual config overrides into server defaults", () => {
  const model = buildRenderModel({
    seasonName: "Test Season",
    rows: [["Team", 1, 0, 0, 0, 3, 2, 1, 1]],
    visualConfig: {
      title: {
        text: "Custom <Title>",
        leftEmojis: "",
        rightEmojis: ""
      },
      render: {
        viewportWidth: "1200",
        fullPage: true
      },
      theme: {
        header: "#123456"
      },
      tableLabels: {
        team: "CLUB"
      },
      unknown: {
        ignored: true
      }
    }
  });

  assert.equal(model.visualConfig.title.text, "Custom <Title>");
  assert.equal(model.visualConfig.render.viewportWidth, 1200);
  assert.equal(model.visualConfig.render.fullPage, true);
  assert.equal(model.visualConfig.theme.header, "#123456");
  assert.equal(model.visualConfig.theme.bgTop, "#1C1030");
  assert.deepEqual(model.visualConfig.rankEmojis, ["🎃", "👻", "💀"]);
  assert.equal(model.visualConfig.tableLabels.team, "CLUB");
  assert.equal(model.visualConfig.unknown, undefined);

  const html = buildStandingsHtml(model);

  assert.match(html, /Custom &lt;Title&gt;/);
  assert.match(html, /--header: #123456;/);
  assert.match(html, /<th>CLUB<\/th>/);
  assert.match(html, /family=New%20Rocker/);
  assert.match(html, /🎃/);
});

test("uses a configured display font and rank emojis", () => {
  const model = buildRenderModel({
    seasonName: "Fall 2026 Standings",
    rows: [
      ["Bats", 1, 0, 0, 0, 3, 2, 1, 1],
      ["Ghosts", 0, 0, 0, 1, 0, 1, 2, -1]
    ],
    visualConfig: {
      title: {
        text: "Fall 2026 Standings",
        leftEmojis: "🎃👻",
        rightEmojis: "🦇🕸️"
      },
      rankEmojis: ["💀", "🕷️"],
      font: {
        displayFont: "New Rocker",
        titleFontFamily: "'New Rocker', sans-serif"
      }
    }
  });

  const html = buildStandingsHtml(model);

  assert.match(html, /🎃👻 Fall 2026 Standings 🦇🕸️/);
  assert.match(html, /font-family: 'New Rocker', sans-serif;/);
  assert.match(html, /<td class="rank">💀<\/td>/);
  assert.match(html, /<td class="rank">🕷️<\/td>/);
});

test("applies a script-provided font stylesheet, title styling, and point labels", () => {
  const model = buildRenderModel({
    seasonName: "Fall 2026 Standings",
    rows: [["Bats", 1, 0, 0, 0, 3, 2, 1, 1]],
    visualConfig: {
      font: {
        stylesheet: "https://fonts.googleapis.com/css2?family=Creepster&family=Nunito:wght@600;700&display=swap",
        titleSize: 36,
        titleShadow: "none"
      },
      tableLabels: {
        wirPoints: "5",
        sowPoints: "3",
        solPoints: "1"
      }
    }
  });

  const html = buildStandingsHtml(model);

  assert.match(html, /family=Creepster&family=Nunito:wght@600;700/);
  assert.doesNotMatch(html, /family=New%20Rocker/);
  assert.match(html, /font-size: 36px;/);
  assert.match(html, /text-shadow: none;/);
  assert.match(html, /<td>5<\/td>\s*<td>3<\/td>\s*<td>1<\/td>/);

  const rejected = buildStandingsHtml(buildRenderModel({
    seasonName: "Fall 2026 Standings",
    rows: [["Bats", 1, 0, 0, 0, 3, 2, 1, 1]],
    visualConfig: {
      font: {
        stylesheet: "https://evil.example/css2?family=Creepster"
      }
    }
  }));

  assert.doesNotMatch(rejected, /evil\.example/);
  assert.match(rejected, /family=New%20Rocker/);
});

test("hash changes when visual config changes", () => {
  const first = buildRenderModel({
    seasonName: "Test Season",
    rows: [["Team", 1, 0, 0, 0, 3, 2, 1, 1]]
  });
  const second = buildRenderModel({
    seasonName: "Test Season",
    rows: [["Team", 1, 0, 0, 0, 3, 2, 1, 1]],
    visualConfig: {
      theme: {
        header: "#123456"
      }
    }
  });

  assert.notEqual(hashRenderModel(first), hashRenderModel(second));
});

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
  assert.equal(model.visualConfig.theme.bgTop, "#FFF6FB");
  assert.equal(model.visualConfig.tableLabels.team, "CLUB");
  assert.equal(model.visualConfig.unknown, undefined);

  const html = buildStandingsHtml(model);

  assert.match(html, /Custom &lt;Title&gt;/);
  assert.match(html, /--header: #123456;/);
  assert.match(html, /<th>CLUB<\/th>/);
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

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildSchema, flattenIssues, guessFormat, rowToValues, valuesToRow, type Section } from "@/lib/admin/fields";
import { RESOURCE_KEYS, RESOURCES } from "@/lib/admin/resources";
import { resourceSchema, resourceValues } from "@/lib/admin/schema";
import { doc, h, p, readingMinutes, richTextToPlain, ul } from "@/lib/rich-text";
import { slugify, whatsappLink } from "@/lib/utils";

describe("slugify", () => {
  it("lowercases, strips accents and joins with dashes", () => {
    assert.equal(slugify("Hello, World!"), "hello-world");
    assert.equal(slugify("Café Déjà Vu"), "cafe-deja-vu");
    assert.equal(slugify("  --Sketch -> Code--  "), "sketch-code");
  });

  it("spells out ampersands", () => {
    assert.equal(slugify("Research & Development"), "research-and-development");
  });

  it("caps length at 200", () => {
    assert.equal(slugify("a".repeat(500)).length, 200);
  });
});

describe("whatsappLink", () => {
  it("keeps only digits and encodes the message", () => {
    assert.equal(whatsappLink("+91 98765-43210"), "https://wa.me/919876543210");
    assert.equal(whatsappLink("447700900123", "Hi & hello"), "https://wa.me/447700900123?text=Hi%20%26%20hello");
  });
});

describe("rich text", () => {
  const sample = doc(h(2, "Title"), p("One two three."), ul(["four", "five"]));

  it("flattens to plain text", () => {
    assert.equal(richTextToPlain(sample), "Title\n\nOne two three.\n\nfour\nfive");
    assert.equal(richTextToPlain(null), "");
  });

  it("estimates reading time (min 1, ~220 wpm)", () => {
    assert.equal(readingMinutes(sample), 1);
    assert.equal(readingMinutes(doc(p(Array.from({ length: 1100 }, () => "word").join(" ")))), 5);
  });
});

describe("guessFormat", () => {
  it("reads the extension, ignoring query strings", () => {
    assert.equal(guessFormat("https://x.test/resume.PDF"), "pdf");
    assert.equal(guessFormat("https://x.test/file.docx?v=2"), "docx");
    assert.equal(guessFormat("https://x.test/no-extension"), null);
  });
});

describe("admin field engine", () => {
  const sections: Section[] = [
    {
      title: "Basics",
      fields: [
        { kind: "text", name: "title", label: "Title", required: true },
        { kind: "slug", name: "slug", label: "Slug", from: "title", prefix: "/x/" },
        { kind: "text", name: "tagline", label: "Tagline", nullable: true },
        { kind: "url", name: "link", label: "Link" },
        { kind: "date", name: "startDate", label: "Start" },
        { kind: "tags", name: "tags", label: "Tags" },
        { kind: "image", name: "cover", label: "Cover", folder: "projects", columns: { url: "coverUrl", publicId: "coverPublicId", alt: "coverAlt" } },
        { kind: "group", name: "extra", label: "Extra", nullable: true, fields: [{ kind: "text", name: "note", label: "Note" }] },
        { kind: "repeater", name: "links", label: "Links", itemLabel: "Link", fields: [{ kind: "text", name: "label", label: "Label", required: true }, { kind: "url", name: "href", label: "URL" }] },
        { kind: "relation", name: "skillIds", label: "Skills", source: "skills" },
      ],
    },
  ];
  const schema = buildSchema(sections);

  it("defaults a blank row into valid-shaped values", () => {
    const values = rowToValues(sections, null);
    assert.equal(values.title, "");
    assert.deepEqual(values.tags, []);
    assert.deepEqual(values.cover, { url: "", publicId: null, alt: "" });
    assert.deepEqual(values.links, []);
  });

  it("rejects bad slugs, unsafe URLs and images without alt text", () => {
    const values = { ...rowToValues(sections, null), title: "T", slug: "Bad Slug", link: "javascript:alert(1)", cover: { url: "https://res.cloudinary.com/x.png", publicId: null, alt: "" } };
    const r = schema.safeParse(values);
    assert.ok(!r.success);
    const errors = flattenIssues(r.error.issues);
    assert.ok(errors.slug);
    assert.ok(errors.link);
    assert.ok(errors["cover.alt"]);
  });

  it("maps values to DB columns and back", () => {
    const values = {
      ...rowToValues(sections, null),
      title: "Sketchbook",
      slug: "sketchbook",
      tagline: "",
      link: "https://example.com",
      startDate: "2025-06-01",
      tags: ["next", "design"],
      cover: { url: "https://res.cloudinary.com/demo/a.png", publicId: "portfolio/projects/a", alt: "A sketch" },
      links: [{ label: "Repo", href: "" }],
      skillIds: [crypto.randomUUID()],
    };
    const parsed = schema.parse(values) as Record<string, unknown>;
    const { row, relations } = valuesToRow(sections, parsed);

    assert.equal(row.tagline, null, "empty nullable text becomes null");
    assert.equal(row.coverUrl, "https://res.cloudinary.com/demo/a.png");
    assert.equal(row.coverPublicId, "portfolio/projects/a");
    assert.equal(row.coverAlt, "A sketch");
    assert.equal(row.extra, null, "empty nullable group becomes null");
    assert.deepEqual(row.links, [{ label: "Repo" }], "empty optional sub-fields are omitted");
    assert.deepEqual(relations.skillIds, values.skillIds);
    assert.equal("skillIds" in row, false);

    const back = rowToValues(sections, row);
    assert.equal(back.title, "Sketchbook");
    assert.deepEqual(back.cover, values.cover);
    assert.deepEqual(back.links, [{ label: "Repo", href: "" }]);
  });

  it("clears image columns when the image is removed", () => {
    const parsed = schema.parse({ ...rowToValues(sections, null), title: "T", slug: "t", cover: { url: "", publicId: "stale", alt: "stale" } }) as Record<string, unknown>;
    const { row } = valuesToRow(sections, parsed);
    assert.equal(row.coverUrl, null);
    assert.equal(row.coverPublicId, null);
    assert.equal(row.coverAlt, null);
  });
});

describe("resource registry", () => {
  for (const key of RESOURCE_KEYS) {
    it(`${key}: schema builds and blank values have the right shape`, () => {
      const config = RESOURCES[key];
      const schema = resourceSchema(config);
      const values = resourceValues(config, null);
      const r = schema.safeParse(values);
      // Blank values may fail "required" rules, but never with a type error (wrong shape).
      if (!r.success) {
        for (const issue of r.error.issues) assert.notEqual(issue.code, "invalid_type", `${key}.${issue.path.join(".")}: ${issue.message}`);
      }
    });
  }
});

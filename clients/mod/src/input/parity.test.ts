import { describe, expect, it } from "vitest";
import { FORGE_ACTIONS } from "./actions.js";
import { DEFAULT_BINDINGS, type ActionBindingMap } from "./bindings.js";
import { assertBindingParity, checkBindingParity } from "./parity.js";
import {
  CHAT_BOILERPLATE_PHRASES,
  cyclePhraseId,
  getPhraseById,
  listPhraseIds,
} from "./chat-phrases.js";

describe("input binding parity", () => {
  it("covers every ForgeAction for mkb, xbox, and playstation", () => {
    const report = checkBindingParity(DEFAULT_BINDINGS);
    expect(report.ok).toBe(true);
    expect(report.actionsChecked).toBe(FORGE_ACTIONS.length);
    expect(report.violations).toEqual([]);
  });

  it("assertBindingParity passes on defaults", () => {
    expect(() => assertBindingParity()).not.toThrow();
  });

  it("fails when an action lacks gamepad bindings (keyboard-only)", () => {
    const broken: ActionBindingMap = structuredClone(DEFAULT_BINDINGS);
    broken.chatOpen = {
      mkb: { primary: ["key:enter"] },
      xbox: { primary: [] },
      playstation: { primary: [] },
    };
    const report = checkBindingParity(broken);
    expect(report.ok).toBe(false);
    expect(
      report.violations.some(
        (v) =>
          v.action === "chatOpen" &&
          (v.device === "xbox" || v.device === "playstation"),
      ),
    ).toBe(true);
  });

  it("fails when an entire device family is missing", () => {
    const broken = structuredClone(DEFAULT_BINDINGS) as ActionBindingMap;
    // @ts-expect-error intentional parity break for test
    delete broken.jump.xbox;
    const report = checkBindingParity(broken);
    expect(report.ok).toBe(false);
  });
});

describe("controller chat boilerplate", () => {
  it("exposes stable phrase ids for social boilerplateId", () => {
    const ids = listPhraseIds();
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const phrase of CHAT_BOILERPLATE_PHRASES) {
      expect(phrase.body.length).toBeGreaterThan(0);
      expect(getPhraseById(phrase.id)?.id).toBe(phrase.id);
    }
  });

  it("cycles phrases for gamepad phrase wheel", () => {
    const first = listPhraseIds()[0]!;
    const second = cyclePhraseId(first, 1);
    expect(second).not.toBe(first);
    expect(cyclePhraseId(second, -1)).toBe(first);
  });
});

import { describe, expect, it } from "vitest";
import { Agent, isValidMap, randomMap } from "./game";
import {
  CODE_LENGTH,
  MAP_COUNT,
  decodeMap,
  encodeMap,
  formatCode,
  normalizeCode,
  rankMap,
  unrankMap,
} from "./mapCode";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

describe("map numbering", () => {
  it("counts every possible key card", () => {
    // 2 starting teams × 25 assassin spots × C(24, 9) × C(15, 8)
    expect(MAP_COUNT).toBe(420_689_412_000);
  });

  it("round-trips random maps", () => {
    for (let n = 0; n < 2000; n++) {
      const map = randomMap();
      const rank = rankMap(map);
      expect(rank).toBeGreaterThanOrEqual(0);
      expect(rank).toBeLessThan(MAP_COUNT);
      expect(unrankMap(rank)).toEqual(map);
    }
  });

  it("gives a valid map for the first and last numbers and random ones", () => {
    const ranks = [0, 1, MAP_COUNT - 1, MAP_COUNT - 2];
    for (let n = 0; n < 2000; n++) ranks.push(Math.floor(Math.random() * MAP_COUNT));
    for (const rank of ranks) {
      const map = unrankMap(rank);
      expect(isValidMap(map)).toBe(true);
      expect(rankMap(map)).toBe(rank);
    }
  });
});

describe("map codes", () => {
  it("round-trip random maps", () => {
    for (let n = 0; n < 2000; n++) {
      const map = randomMap();
      const code = encodeMap(map);
      expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{10}$/);
      expect(decodeMap(code)).toEqual(map);
    }
  });

  it("refuse to encode a map that breaks the rules", () => {
    const map = randomMap();
    map[map.indexOf(Agent.Neutral)] = Agent.Assassin;
    expect(() => encodeMap(map)).toThrow();
  });

  it("are formatted in two halves", () => {
    expect(formatCode("7KQ2MXD94F")).toBe("7KQ2M-XD94F");
  });

  it("forgive case, spaces, dashes and look-alike letters", () => {
    expect(normalizeCode(" 7kq2m-xd94f ")).toBe("7KQ2MXD94F");
    expect(normalizeCode("O1IL o i l")).toBe("0111011");
    for (let n = 0; n < 200; n++) {
      const map = randomMap();
      const code = encodeMap(map);
      const typed = formatCode(code).toLowerCase().replace(/0/g, "o").replace(/1/g, "l");
      expect(decodeMap(typed)).toEqual(map);
    }
  });

  it("reject wrong lengths and characters", () => {
    const code = encodeMap(randomMap());
    expect(decodeMap("")).toBeNull();
    expect(decodeMap(code.slice(1))).toBeNull();
    expect(decodeMap(code + "0")).toBeNull();
    expect(decodeMap(code.slice(1) + "U")).toBeNull();
    expect(decodeMap(code.slice(1) + "!")).toBeNull();
  });

  it("look unrelated for maps that differ by one swap", () => {
    const map = randomMap();
    const other = [...map];
    const a = other.indexOf(Agent.Neutral);
    const b = other.indexOf(Agent.Red);
    [other[a], other[b]] = [other[b], other[a]];
    const [x, y] = [encodeMap(map), encodeMap(other)];
    const same = [...x].filter((c, i) => c === y[i]).length;
    expect(same).toBeLessThan(5);
  });
});

describe("typos", () => {
  const codes = Array.from({ length: 300 }, () => encodeMap(randomMap()));

  it(`are almost always caught when one character is wrong`, () => {
    let tried = 0;
    let missed = 0;
    for (const code of codes) {
      for (let i = 0; i < CODE_LENGTH; i++) {
        for (const c of ALPHABET) {
          if (c === code[i]) continue;
          tried++;
          if (decodeMap(code.slice(0, i) + c + code.slice(i + 1))) missed++;
        }
      }
    }
    // Expected about 1 in 2,700 (2^-11 × 39 bits of 2^39 used); allow some luck.
    expect(missed / tried).toBeLessThan(1 / 1500);
  });

  it("are almost always caught when two neighbours are swapped", () => {
    let tried = 0;
    let missed = 0;
    for (const code of codes) {
      for (let i = 0; i < CODE_LENGTH - 1; i++) {
        if (code[i] === code[i + 1]) continue;
        tried++;
        const swapped = code.slice(0, i) + code[i + 1] + code[i] + code.slice(i + 2);
        if (decodeMap(swapped)) missed++;
      }
    }
    expect(missed / tried).toBeLessThan(1 / 500);
  });

  it("are caught for made-up codes", () => {
    let missed = 0;
    for (let n = 0; n < 50_000; n++) {
      const made = Array.from({ length: CODE_LENGTH }, () => ALPHABET[Math.floor(Math.random() * 32)]).join("");
      if (decodeMap(made)) missed++;
    }
    expect(missed / 50_000).toBeLessThan(1 / 1500);
  });
});

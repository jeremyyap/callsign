import { describe, expect, it } from "vitest";
import {
  Agent,
  BOARD_SIZE,
  decodeMap,
  encodeMap,
  isValidCode,
  randomMap,
  randomWords,
  startingTeam,
} from "./game";

// The 2016 jQuery decoder, kept nearly verbatim to prove old codes still decode the same.
const legacyChars = "DsAnm2hc6MQIELCvt5paX7OoHFeySNWqi04lURzZb8VkjfK9u_G-YJ1rgBxw3TdP";
function legacyDecode(code: string): number[] {
  const arr: number[] = [];
  for (let i = 0; i < 25; i++) arr[i] = 0;
  const rot = legacyChars.indexOf(code.charAt(0)) >> 2;
  for (let i = 0; i < 9; i++) {
    const value = legacyChars.indexOf(code.charAt(i));
    for (let j = 0; j < 3; j++) {
      const index = (i * 3 + j - 2 + rot) % 25;
      arr[index] = (value >> (4 - j * 2)) & 3;
    }
  }
  return arr.slice(0, 25);
}

// The 2016 jQuery encoder, with its random rotation made a parameter.
function legacyEncode(spies: number[], rot: number): string {
  let spymasterCode = "";
  let acc = rot;
  for (let i = 0; i < 25; i++) {
    const index = (i + rot) % 25;
    acc = acc << 2;
    acc += spies[index];
    if (i % 3 == 0) {
      spymasterCode += legacyChars.charAt(acc);
      acc = 0;
    }
  }
  return spymasterCode;
}

const count = (map: Agent[], agent: Agent) => map.filter((a) => a === agent).length;

describe("randomMap", () => {
  it("has 1 assassin, 7 neutrals and a 9/8 split", () => {
    for (let n = 0; n < 200; n++) {
      const map = randomMap();
      expect(map).toHaveLength(BOARD_SIZE);
      expect(count(map, Agent.Assassin)).toBe(1);
      expect(count(map, Agent.Neutral)).toBe(7);
      expect([count(map, Agent.Red), count(map, Agent.Blue)].sort()).toEqual([8, 9]);
    }
  });
});

describe("randomWords", () => {
  it("picks 25 different words", () => {
    const words = randomWords();
    expect(words).toHaveLength(BOARD_SIZE);
    expect(new Set(words).size).toBe(BOARD_SIZE);
  });
});

describe("startingTeam", () => {
  it("is the team with 9 agents", () => {
    const map = randomMap();
    const expected = count(map, Agent.Red) === 9 ? Agent.Red : Agent.Blue;
    expect(startingTeam(map)).toBe(expected);
  });
});

describe("map codes", () => {
  it("round-trip for every rotation", () => {
    for (let n = 0; n < 100; n++) {
      const map = randomMap();
      for (let rotation = 1; rotation <= 14; rotation++) {
        const code = encodeMap(map, rotation);
        expect(isValidCode(code)).toBe(true);
        expect(decodeMap(code)).toEqual(map);
      }
    }
  });

  it("decode the same as the 2016 version", () => {
    for (let n = 0; n < 500; n++) {
      const code = encodeMap(randomMap());
      expect(decodeMap(code)).toEqual(legacyDecode(code));
    }
  });

  it("encode the same as the 2016 version", () => {
    for (let n = 0; n < 100; n++) {
      const map = randomMap();
      for (let rotation = 1; rotation <= 14; rotation++) {
        expect(encodeMap(map, rotation)).toBe(legacyEncode(map, rotation));
      }
    }
  });

  it("reject wrong lengths and characters", () => {
    expect(decodeMap("")).toBeNull();
    expect(decodeMap("DsAnm2hc")).toBeNull();
    expect(decodeMap("DsAnm2hc6M")).toBeNull();
    expect(decodeMap("DsAnm2hc!")).toBeNull();
    expect(decodeMap("DsAnm2hc6")).not.toBeNull();
  });
});

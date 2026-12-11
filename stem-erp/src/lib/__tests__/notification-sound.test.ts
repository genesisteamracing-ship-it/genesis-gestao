import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import {
  playNotificationSound,
  resetNotificationSoundContextForTests,
} from "../notification-sound";

const originalWindow = globalThis.window;
const originalAudioContext = globalThis.AudioContext;

afterEach(() => {
  resetNotificationSoundContextForTests();
  if (originalWindow === undefined) {
    // @ts-expect-error restaurando ausência de window em ambiente Node
    delete globalThis.window;
  } else {
    globalThis.window = originalWindow;
  }
  if (originalAudioContext === undefined) {
    // @ts-expect-error restaurando ausência de AudioContext em ambiente Node
    delete globalThis.AudioContext;
  } else {
    globalThis.AudioContext = originalAudioContext;
  }
});

test("playNotificationSound retorna false de forma segura sem AudioContext", () => {
  // @ts-expect-error simulando SSR/Node sem window
  delete globalThis.window;
  // @ts-expect-error simulando ambiente sem AudioContext
  delete globalThis.AudioContext;

  assert.equal(playNotificationSound("poke"), false);
});

test("playNotificationSound agenda notas via Web Audio API e retoma contexto suspenso", () => {
  let resumed = 0;
  let oscillatorsCreated = 0;
  let startedCount = 0;
  let stoppedCount = 0;

  class FakeAudioContext {
    state = "suspended";
    currentTime = 1;
    destination = {};
    resume() {
      resumed += 1;
      this.state = "running";
      return Promise.resolve();
    }
    createOscillator() {
      oscillatorsCreated += 1;
      return {
        type: "sine",
        frequency: {
          setValueAtTime: () => {},
        },
        connect: () => {},
        start: () => {
          startedCount += 1;
        },
        stop: () => {
          stoppedCount += 1;
        },
      };
    }
    createGain() {
      return {
        gain: {
          setValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
      };
    }
  }

  // @ts-expect-error injetando mocks mínimos para teste de Web Audio API
  globalThis.window = {};
  // @ts-expect-error injetando AudioContext mockado
  globalThis.AudioContext = FakeAudioContext;

  const played = playNotificationSound("poke");
  assert.equal(played, true);
  assert.equal(resumed, 1);
  assert.equal(oscillatorsCreated, 2);
  assert.equal(startedCount, 2);
  assert.equal(stoppedCount, 2);
});

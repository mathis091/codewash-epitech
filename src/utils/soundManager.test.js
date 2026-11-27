// Characterization tests: they freeze the current behavior of soundManager before any refactoring (D13, D01).
// Audio is replaced by a fake that records what the game asks for; no sound is played.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

class FakeAudio {
  static instances = [];
  static playResult = () => Promise.resolve();

  constructor(src) {
    this.src = src;
    this.volume = 1;
    this.listeners = {};
    this.plays = 0;
    this.paused = false;
    FakeAudio.instances.push(this);
  }

  addEventListener(event, handler) {
    this.listeners[event] = handler;
  }

  play() {
    this.plays++;
    this.paused = false;
    return FakeAudio.playResult();
  }

  pause() {
    this.paused = true;
  }
}

// The module keeps a music player and the effects volume in module variables (D13):
// load a fresh copy for each test so that tests do not leak into each other.
let sound;
beforeEach(async () => {
  FakeAudio.instances = [];
  FakeAudio.playResult = () => Promise.resolve();
  vi.stubGlobal('Audio', FakeAudio);
  vi.resetModules();
  sound = await import('./soundManager');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const played = () => FakeAudio.instances.map((a) => `${a.src} @ ${a.volume}`);

// The UI and mob paths below are the ones the code asks for today. They do not match the files in
// public/ (sounds/ui/ui/ and sounds/mob/mob/), which is why no effect is heard (D01): the D01 fix
// updates these expectations.
describe('sound effects (characterization)', () => {
  it('each UI helper plays its file at the effects volume (default 0.5)', () => {
    [
      'playActionCardLeft',
      'playActionCardRight',
      'playClick',
      'playDeath',
      'playFail',
      'playLevelUp',
      'playNotification',
      'playSuccessfulHit',
      'playAchievement',
    ].forEach((name) => sound[name]());
    expect(played()).toMatchInlineSnapshot(`
      [
        "assets/sounds/ui/actioncard_left.wav @ 0.5",
        "assets/sounds/ui/actioncard_right.wav @ 0.5",
        "assets/sounds/ui/click.wav @ 0.5",
        "assets/sounds/ui/death.wav @ 0.5",
        "assets/sounds/ui/fail.wav @ 0.5",
        "assets/sounds/ui/levelup.wav @ 0.5",
        "assets/sounds/ui/notification.wav @ 0.5",
        "assets/sounds/ui/successful_hit.wav @ 0.5",
        "assets/sounds/ui/notification.wav @ 0.5",
      ]
    `);
    expect(FakeAudio.instances.every((a) => a.plays === 1)).toBe(true);
  });

  it('an unknown UI sound plays nothing', () => {
    sound.playUISound('nope');
    expect(FakeAudio.instances).toEqual([]);
  });

  it('setSfxVolume changes the volume of the next effects', () => {
    expect(sound.getSfxVolume()).toBe(0.5);
    sound.setSfxVolume(0.8);
    expect(sound.getSfxVolume()).toBe(0.8);
    sound.playClick();
    sound.playMobHurt('Zombie');
    expect(FakeAudio.instances.map((a) => a.volume)).toEqual([0.8, 0.8]);
  });

  it('mob sounds use the folder of the mob, and nothing for an unmapped mob', () => {
    sound.playMobHurt('Magma Cube');
    sound.playMobDeath('Enderman');
    sound.playMobSay('Bunny');
    sound.playMobHurt('Herobrine');
    sound.playMobDeath('Herobrine');
    sound.playMobSay('Herobrine');
    expect(played()).toMatchInlineSnapshot(`
      [
        "assets/sounds/mob/magmacube/hurt.wav @ 0.5",
        "assets/sounds/mob/endermen/death.wav @ 0.5",
        "assets/sounds/mob/rabbit/say.wav @ 0.5",
      ]
    `);
  });

  it('a sound that fails to play is ignored silently (D24)', async () => {
    FakeAudio.playResult = () => Promise.reject(new Error('not found'));
    expect(() => {
      sound.playClick();
      sound.playMobDeath('Zombie');
    }).not.toThrow();
    await Promise.resolve();
  });

  it('UI_SOUND_NAMES lists the UI sounds', () => {
    expect(sound.UI_SOUND_NAMES).toMatchInlineSnapshot(`
      [
        "actioncard_left",
        "actioncard_right",
        "click",
        "death",
        "fail",
        "levelup",
        "notification",
        "successful_hit",
      ]
    `);
  });
});

describe('background music (characterization)', () => {
  it('getBGMManager always returns the same player', () => {
    expect(sound.getBGMManager()).toBe(sound.getBGMManager());
  });

  it('play starts a random track at volume 0.3, and reuses the same Audio afterwards', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const bgm = sound.getBGMManager();
    bgm.play();
    bgm.play();
    expect(played()).toMatchInlineSnapshot(`
      [
        "assets/sounds/bgm/calm1.wav @ 0.3",
      ]
    `);
    expect(FakeAudio.instances[0].plays).toBe(2);
    expect(bgm.isPlaying).toBe(true);
  });

  it('when a track ends, a different random track starts on the same Audio', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    const bgm = sound.getBGMManager();
    bgm.play();
    const audio = FakeAudio.instances[0];
    const tracks = [audio.src];
    random.mockReturnValue(0.999999);
    audio.listeners.ended();
    tracks.push(audio.src);
    random.mockReturnValue(0);
    audio.listeners.ended();
    tracks.push(audio.src);
    expect(tracks).toMatchInlineSnapshot(`
      [
        "assets/sounds/bgm/calm1.wav",
        "assets/sounds/bgm/piano3.wav",
        "assets/sounds/bgm/calm1.wav",
      ]
    `);
    expect(FakeAudio.instances).toHaveLength(1);
  });

  it('setVolume applies to the current track and to the next ones', () => {
    const bgm = sound.getBGMManager();
    bgm.setVolume(0.1);
    bgm.play();
    expect(FakeAudio.instances[0].volume).toBe(0.1);
    bgm.setVolume(0.6);
    expect(FakeAudio.instances[0].volume).toBe(0.6);
    bgm.playNextTrack();
    expect(FakeAudio.instances[0].volume).toBe(0.6);
  });

  it('toggle pauses and resumes; pause and playNextTrack do nothing before the first play', () => {
    const bgm = sound.getBGMManager();
    bgm.pause();
    bgm.playNextTrack();
    expect(FakeAudio.instances).toEqual([]);
    expect(bgm.isPlaying).toBe(false);

    bgm.toggle();
    expect(bgm.isPlaying).toBe(true);
    bgm.toggle();
    expect([bgm.isPlaying, FakeAudio.instances[0].paused]).toEqual([false, true]);
    bgm.toggle();
    expect([bgm.isPlaying, FakeAudio.instances[0].paused]).toEqual([true, false]);
  });

  it('with a single track, the next track is the same one', () => {
    const bgm = sound.getBGMManager();
    bgm.tracks = ['only.wav'];
    bgm.play();
    bgm.playNextTrack();
    expect([bgm.currentTrackIndex, FakeAudio.instances[0].src]).toEqual([0, 'only.wav']);
  });
});

// Run with node --test scripts/jukebox.test.cjs. No network or audio.
const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")
const ts = require("typescript")

const source = fs.readFileSync(
  path.join(__dirname, "../components/madison/deck.ts"),
  "utf8",
)
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
  },
})
const track = (c) => "spotify:track:" + c.repeat(22)
const tick = () => new Promise(setImmediate)

function setup(request, ids = [], order = "order") {
  const frames = [],
    children = [],
    timers = new Map()
  const slot = {
    append: (el) => children.push(el),
    replaceChildren: () => {
      children.length = 0
    },
  }
  const exports = {},
    window = {}
  let script,
    ducked = false
  const modules = {
    "./count": { count() {} },
    "./Mixer": {
      duck: (value) => {
        ducked = value
      },
    },
    "../portfolio/data": {
      spotifyPlaylists: Array.from({ length: 9 }, (_, i) => ({
        label: "Tape " + i,
        description: "",
        src:
          "https://open.spotify.com/embed/playlist/" +
          (ids[i] ?? String(i).repeat(22)),
      })),
    },
  }
  vm.runInNewContext(outputText, {
    exports,
    require: (name) => modules[name],
    window,
    AbortController,
    document: {
      createElement: (tag) => ({ tag, remove() {} }),
      body: {
        append: (el) => {
          script = el
        },
      },
    },
    setTimeout: (fn, ms) => {
      timers.set(fn, ms)
      return fn
    },
    clearTimeout: (fn) => timers.delete(fn),
    fetch:
      request ??
      (async (url) => ({
        ok: true,
        json: async () => ({ song: url.slice(-1), by: "Artist", art: "" }),
      })),
  })
  const connect = () =>
    window.onSpotifyIframeApiReady({
      createController(el, opts, cb) {
        const handlers = {},
          actions = []
        const frame = {
          uri: opts.uri,
          actions,
          send(name, data = {}) {
            handlers[name]({ data })
          },
          play(c) {
            this.send("playback_update", {
              isPaused: false,
              playingURI: track(c),
              duration: 180000,
              position: 24000,
            })
          },
        }
        frames.push(frame)
        cb({
          addListener: (key, fn) => {
            handlers[key] = fn
          },
          play: () => actions.push("play"),
          pause: () => actions.push("pause"),
          resume: () => actions.push("resume"),
          destroy: () => actions.push("destroy"),
          seek: (seconds) => actions.push(seconds),
        })
      },
    })
  exports.setOrder(order)
  exports.plug(slot)
  return {
    ...exports,
    frames,
    children,
    connect,
    fail: () => script.onerror(),
    ducked: () => ducked,
    pick: (i) => exports.put(exports.tapes[i].uri, i),
    expire(ms) {
      for (const [fn, delay] of timers)
        if (ms === delay) {
          timers.delete(fn)
          fn()
        }
    },
  }
}
test("only the latest selection starts when Spotify loads late", () => {
  const x = setup()
  x.pick(0)
  x.pick(8)
  x.connect()
  assert.equal(x.frames.length, 1)
  const frame = x.frames[0]
  assert.equal(frame.uri, x.tapes[8].uri)
  assert.equal(frame.actions.length, 0)
  frame.send("ready")
  frame.send("ready")
  assert.deepEqual(frame.actions, ["play"])
  x.next(1)
  assert.equal(x.deck().tape, 0)
  x.next(-1)
  assert.equal(x.deck().tape, 8)
})
test("old readiness, track, timer and metadata events cannot cross tapes or eject", async () => {
  const x = setup()
  x.connect()
  x.pick(0)
  const stale = x.frames[0]
  x.pick(1)
  stale.send("ready")
  assert.deepEqual(stale.actions, ["destroy"])
  const current = x.frames[1]
  current.send("ready")
  current.play("a")
  x.pick(2)
  current.play("b")
  await tick()
  assert.equal(x.deck().song, "")
  assert.equal(x.deck().track, "")
  assert.equal(x.deck().at, 0)
  const last = x.frames[2]
  last.send("ready")
  last.play("c")
  x.stop()
  last.send("playback_started", { playingURI: track("d") })
  last.play("d")
  x.expire(12000)
  await tick()
  assert.equal(x.deck().uri, "")
  assert.equal(x.deck().song, "")
  assert.equal(x.deck().playing, false)
  assert.equal(x.ducked(), false)
  assert.equal(x.children.length, 0)
})
test("track changes, seek, pause and reopen preserve one controller", async () => {
  const x = setup()
  x.connect()
  x.pick(3)
  const frame = x.frames[0]
  frame.send("ready")
  frame.play("e")
  frame.play("f")
  await tick()
  assert.equal(x.deck().song, "f")
  assert.equal(x.deck().by, "Artist")
  x.seek(500)
  assert.equal(frame.actions.at(-1), 90)
  x.show(false)
  x.toggle()
  assert.equal(frame.actions.at(-1), "pause")
  frame.send("playback_update", { isPaused: true })
  x.show(true)
  assert.equal(x.deck().song, "f")
  x.toggle()
  assert.equal(frame.actions.at(-1), "resume")
  assert.equal(x.frames.length, 1)
})
test("blocked autoplay leaves the native controls usable and allows a second play", () => {
  const x = setup()
  x.connect()
  x.pick(4)
  const frame = x.frames[0]
  frame.send("ready")
  frame.send("playback_update", { isPaused: true, playingURI: track("g") })
  x.expire(3500)
  assert.equal(x.deck().waiting, false)
  assert.equal(x.deck().started, false)
  assert.equal(x.ducked(), false)
  x.toggle()
  assert.deepEqual(frame.actions, ["play", "play"])
  frame.play("g")
  assert.equal(x.deck().playing, true)
  assert.equal(x.ducked(), true)
})
test("script failure and readiness timeout fall back to the requested embed", () => {
  for (const condition of ["error", "timeout"]) {
    const x = setup()
    x.pick(5)
    if (condition === "error") x.fail()
    else {
      x.connect()
      x.expire(12000)
      x.frames[0].send("ready")
    }
    assert.equal(x.children.length, 1)
    assert.equal(x.children[0].tag, "iframe")
    assert.equal(
      x.children[0].src,
      "https://open.spotify.com/embed/playlist/" +
        "5".repeat(22) +
        "?utm_source=generator",
    )
    assert.equal(x.deck().failed, true)
    x.stop()
    assert.equal(x.children.length, 0)
  }
})

const rows = [
  { id: "a".repeat(22), song: "First title", by: "First artist", ms: 196040 },
  {
    id: "b".repeat(22),
    song: "Second title",
    by: "Artist B, Artist C",
    ms: 204060,
  },
]
const catalog = async () => ({ ok: true, json: async () => ({ tracks: rows }) })

test("playlist art stays the same while tracks and artists change", async () => {
  const x = setup(catalog)
  x.connect()
  x.pick(3)
  const frame = x.frames[0]
  frame.send("ready")
  const cover = x.artwork(x.deck())
  assert.equal(cover, "/api/spotify/playlist?id=" + "3".repeat(22) + "&cover=1")
  frame.send("playback_started", { playingURI: frame.uri })
  frame.send("playback_update", {
    isPaused: false,
    playingURI: frame.uri,
    position: 2000,
    duration: 30000,
  })
  await tick()
  assert.equal(x.deck().song, "First title")
  assert.equal(x.deck().by, "First artist")
  frame.send("playback_started", { playingURI: frame.uri, trackIndex: 1 })
  assert.equal(x.deck().song, "Second title")
  assert.equal(x.deck().by, "Artist B, Artist C")
  assert.equal(x.artwork(x.deck()), cover)
  x.show(false)
  x.pick(5)
  assert.notEqual(x.artwork(x.deck()), cover)
  assert.equal(x.deck().song, "")
})
test("a unique full duration resolves playlist-only events, not ambiguous or manual previews", async () => {
  const x = setup(catalog)
  x.connect()
  x.put(x.tapes[4].uri, 4, "", "", "", false)
  const frame = x.frames[0]
  frame.send("ready")
  await tick()
  frame.send("playback_update", {
    playingURI: frame.uri,
    duration: 30000,
    isPaused: false,
  })
  assert.equal(x.deck().song, "")
  frame.send("playback_update", {
    playingURI: frame.uri,
    duration: 204058,
    isPaused: false,
  })
  assert.equal(x.deck().by, "Artist B, Artist C")
  assert.equal(x.deck().song, "Second title")
  frame.send("playback_update", {
    playingURI: frame.uri,
    duration: 180000,
    isPaused: false,
  })
  assert.equal(x.deck().song, "")
})
test("track URLs, alternative ID fields and in-event names work", async () => {
  const x = setup(catalog)
  x.connect()
  x.pick(4)
  const frame = x.frames[0]
  frame.send("ready")
  await tick()
  frame.send("playback_started", {
    playingUri: "https://open.spotify.com/track/" + rows[1].id + "?si=example",
  })
  assert.equal(x.deck().by, "Artist B, Artist C")
  frame.send("playback_started", { playingURI: frame.uri, trackId: rows[0].id })
  assert.equal(x.deck().song, "First title")
  frame.send("playback_started", {
    track: { name: "Live title", artists: [{ name: "Artist D" }] },
  })
  assert.equal(x.deck().song, "Live title")
  assert.equal(x.deck().by, "Artist D")
})
test("transient errors retry and delayed playlist data cannot overwrite a switch", async () => {
  let calls = 0,
    finish
  const x = setup(async (url) => {
    if (url.includes("/playlist?")) {
      if (url.includes("0".repeat(22)))
        return new Promise((r) => {
          finish = r
        })
      return { ok: false }
    }
    calls++
    if (calls === 1) return { ok: false }
    return {
      ok: true,
      json: async () => ({ song: "Recovered", by: "Artist", art: "album" }),
    }
  })
  x.connect()
  x.pick(0)
  x.pick(2)
  const frame = x.frames[1]
  frame.send("ready")
  frame.play("a")
  await tick()
  x.expire(1200)
  await tick()
  finish(await catalog())
  await tick()
  assert.equal(x.deck().song, "Recovered")
  assert.equal(x.artwork(x.deck()), x.tapes[2].cover)
})

const longTapes = [
  "4moPgBwt9bJWz3UgFhJTd3",
  "48LiOY4hhigjbcIFvzOsPd",
  "1mVVns1bUDQBd14TnNOu1I",
]
test("original tapes load exact track IDs even without song events", async () => {
  for (const i of [0, 1, 2]) {
    const x = setup(catalog, longTapes)
    x.connect()
    x.pick(i)
    await tick()
    const frame = x.frames[0]
    assert.equal(frame.uri, track("a"))
    assert.equal(x.deck().song, rows[0].song)
    assert.equal(x.deck().by, rows[0].by)
    frame.send("ready")
    frame.send("playback_update", {
      isPaused: false,
      duration: 30000,
      position: 2200,
    })
    x.show(false)
    assert.equal(x.deck().by, rows[0].by)
    const artwork = x.artwork(x.deck())
    x.chooseSong(1)
    assert.equal(x.frames[1].uri, track("b"))
    assert.equal(x.deck().by, rows[1].by)
    assert.equal(x.deck().song, rows[1].song)
    frame.play("a")
    assert.equal(x.deck().song, rows[1].song)
    assert.equal(x.artwork(x.deck()), artwork)
    x.nativePlayer()
    assert.equal(x.deck().by, rows[1].by)
    assert.equal(
      x.children[0].src,
      "https://open.spotify.com/embed/track/" +
        rows[1].id +
        "?utm_source=generator",
    )
    x.stop()
    assert.equal(x.deck().queue, null)
  }
})
test("a delayed playlist response never replaces a later tape", async () => {
  let finish
  const x = setup(
    async (url) =>
      url.includes(longTapes[0])
        ? new Promise((r) => {
            finish = r
          })
        : catalog(),
    longTapes,
  )
  x.connect()
  x.pick(0)
  x.pick(1)
  await tick()
  finish(await catalog())
  await tick()
  assert.equal(x.deck().tape, 1)
  assert.equal(x.frames.length, 1)
  x.pick(4)
  await tick()
  assert.equal(x.deck().queue, null)
  assert.equal(x.frames[1].uri, x.tapes[4].uri)
})
test("an ordinary pause stays on the song, completion advances the queue", async () => {
  const x = setup(catalog, longTapes)
  x.connect()
  x.pick(1)
  await tick()
  const frame = x.frames[0]
  frame.send("ready")
  frame.send("playback_update", {
    isPaused: false,
    position: 500,
    duration: 30000,
  })
  frame.send("playback_update", {
    isPaused: true,
    position: 1000,
    duration: 30000,
  })
  assert.equal(x.frames.length, 1)
  frame.send("playback_update", {
    isPaused: false,
    position: 29200,
    duration: 30000,
  })
  frame.send("playback_update", {
    isPaused: true,
    position: 30000,
    duration: 30000,
  })
  assert.equal(x.frames.length, 2)
  assert.equal(x.deck().song, rows[1].song)
})
test("a catalog outage keeps the exact title paired with the fallback track", async () => {
  const x = setup(async () => ({ ok: false }), longTapes)
  x.connect()
  x.pick(2)
  await tick()
  assert.equal(x.frames[0].uri, "spotify:track:15hJmqqEtASVXl6sM7i4UF")
  assert.equal(x.deck().song, "trademark usa")
  assert.equal(x.deck().by, "Baby Keem")
  assert.equal(x.deck().queue.error, true)
})
test("playlist pagination appends tracks without restarting playback", async () => {
  const x = setup(
    async (url) => ({
      ok: true,
      json: async () =>
        url.includes("offset=50")
          ? { tracks: [rows[1]], next: null }
          : { tracks: [rows[0]], next: 50 },
    }),
    longTapes,
  )
  x.connect()
  x.pick(0)
  await tick()
  await x.moreSongs()
  assert.equal(x.deck().queue.rows.length, 2)
  assert.equal(x.frames.length, 1)
  assert.equal(x.deck().queue.next, null)
})

const many = async (url) => {
  const at = Number(url.match(/offset=(\d+)/)?.[1] ?? 0)
  return {
    ok: true,
    json: async () => ({
      tracks: Array.from({ length: 50 }, (_, i) => ({
        id: String(1000 + at + i).padStart(22, "0"),
        song: "Song " + String(at + i).padStart(3, "0"),
        by: "Artist " + ((at + i) % 7),
        ms: 1000,
      })),
      next: at < 100 ? at + 50 : null,
    }),
  }
}
const settle = async () => {
  for (let i = 0; i < 40; i++) await tick()
}
test("shuffle deals the whole tape, once each, and never repeats what is playing", async () => {
  const x = setup(many, longTapes, "shuffle")
  x.connect()
  x.pick(0)
  await settle()
  const q = x.deck().queue
  assert.equal(q.next, null)
  assert.equal(q.rows.length, 150)
  assert.equal(new Set(q.rows.map((r) => r.id)).size, 150)
  assert.equal(x.deck().song, q.rows[q.index].song)
  assert.notDeepEqual(
    q.rows.map((r) => r.id),
    q.source.map((r) => r.id),
  )
  assert.equal(x.frames.length, 1)
})
test("changing the order keeps the song and sorts the rest", async () => {
  const x = setup(many, longTapes, "shuffle")
  x.connect()
  x.pick(0)
  await settle()
  const song = x.deck().song
  for (const [order, first] of [
    ["order", "Song 000"],
    ["reverse", "Song 149"],
    ["artist", "Song 000"],
  ]) {
    x.setOrder(order)
    const q = x.deck().queue
    assert.equal(q.rows[0].song, first)
    assert.equal(q.rows[q.index].song, song)
    assert.equal(x.deck().song, song)
  }
  assert.equal(x.frames.length, 1)
})
test("a list of songs plays through and comes round again", async () => {
  const x = setup(catalog, longTapes)
  x.connect()
  x.putList(rows, 1, "Top songs")
  assert.equal(x.deck().tape, -1)
  assert.equal(x.deck().name, "Top songs")
  assert.equal(x.frames[0].uri, "spotify:track:" + rows[1].id)
  x.skip(1)
  assert.equal(x.deck().uri, "spotify:track:" + x.deck().queue.rows[x.deck().queue.index].id)
  x.skip(-1)
  assert.equal(x.deck().song, rows[1].song)
})

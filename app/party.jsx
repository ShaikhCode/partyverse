"use client";
import { useEffect, useRef, useState } from "react";
import { GAMES } from "../lib/catalog.mjs";
import { request, serverNow, subscribe, remember, tone } from "./session";
import { GamePanel, Lobby, Avatar, Field } from "./game";
import { Scores, Invite } from "./arcade";
import { Icon, Sticker, color } from "./visuals";
import { TableTools, DeviceMenu } from "./table";
import { Narrator } from "./guide";
import { lazy, Suspense } from "react";
const loadLocal = () => import("./local");
const Local = lazy(loadLocal);
function Logo() {
  return (
    <span className="brand">
      <span className="brand-mark">
        P<span>✳</span>
      </span>
      <span>
        party<span className="brand-tail">verse.</span>
      </span>
    </span>
  );
}
function Modal({ title, kicker, children, onClose }) {
  const panel = useRef(null);
  useEffect(() => {
    const old = document.activeElement;
    const el = panel.current;
    el?.querySelector("input,button,select")?.focus();
    function key(e) {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const a = [
          ...el.querySelectorAll(
            "button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]",
          ),
        ];
        if (!a.length) return;
        if (e.shiftKey && document.activeElement === a[0]) {
          e.preventDefault();
          a.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === a.at(-1)) {
          e.preventDefault();
          a[0].focus();
        }
      }
    }
    document.addEventListener("keydown", key);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = previous;
      if (old instanceof HTMLElement) old.focus();
    };
  }, []);
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="modal"
      >
        <button
          className="close icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
        <p className="eyebrow">{kicker}</p>
        <h2>{title}</h2>
        {children}
      </section>
    </div>
  );
}
function Rules({ game }) {
  return (
    <ol className="rules">
      {GAMES[game].rules.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ol>
  );
}
export default function Party() {
  const [screen, setScreen] = useState(false);
  const [stars, setStars] = useState([]);
  const [recent, setRecent] = useState([]);
  const [local, setLocal] = useState(""),
    [mode, setMode] = useState("online"),
    [filter, choose] = useState("all"),
    [sound, setSound] = useState(false),
    [retry, reload] = useState(0);
  const [modal, setModal] = useState(null),
    [nick, setNick] = useState(""),
    [inputCode, setInputCode] = useState(""),
    [roomCode, setRoomCode] = useState(""),
    [uid, setUid] = useState(""),
    [room, setRoom] = useState(null),
    [priv, setPriv] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [toast, setToast] = useState(""),
    [resume, setResume] = useState(""),
    [online, setOnline] = useState(true),
    [cached, setCached] = useState(false),
    [clock, setClock] = useState(Date.now());
  const pending = useRef(false),
    auto = useRef(""),
    toastTimer = useRef(null);
  useEffect(() => {
    setStars(
      (remember("pv.stars") || "")
        .split(",")
        .filter((x) => Object.hasOwn(GAMES, x)),
    );
    setRecent(
      (remember("pv.recent") || "")
        .split(",")
        .filter((x) => Object.hasOwn(GAMES, x)),
    );
    setSound(remember("pv.audio") === "yes");
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(async (reg) => {
          // Warm the local engine after first paint for future offline launches.
          await loadLocal();
          const assets = performance
            .getEntriesByType("resource")
            .map((x) => x.name)
            .filter((url) =>
              url.startsWith(location.origin + "/_next/static/"),
            );
          reg.active?.postMessage({ assets });
        })
        .catch(() => {});
    }
    const q = new URLSearchParams(location.search).get("room")?.toUpperCase();
    setNick(remember("pv.nick") || "");
    const saved = remember("pv.room") || "";
    setResume(saved);
    if (q && /^[A-HJ-NP-Z2-9]{6}$/.test(q)) {
      setInputCode(q);
      setModal({ type: "join" });
      if (saved === q && remember("pv.nick") && navigator.onLine)
        enter("resume", undefined, q, remember("pv.nick"));
    }
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      clearTimeout(toastTimer.current);
    };
  }, []);
  useEffect(() => {
    if (!roomCode || !uid) return;
    setRoom(null);
    setPriv(null);
    setCached(false);
    let stopped = false,
      stop;
    const timer = setTimeout(() => err(), 15000);
    const err = () => {
      clearTimeout(timer);
      if (stopped) return;
      stopped = true;
      stop?.();
      setRoom(null);
      setPriv(null);
      setError(
        "Connection ended. The room may have expired or your seat may have been removed.",
      );
    };
    subscribe(
      roomCode,
      uid,
      (data, fromCache) => {
        if (stopped) return;
        clearTimeout(timer);
        setCached(fromCache);
        setRoom(data);
      },
      (data) => {
        if (!stopped) setPriv(data);
      },
      err,
    )
      .then((unsub) => {
        stop = unsub;
        if (stopped) stop();
      })
      .catch(err);
    return () => {
      clearTimeout(timer);
      stopped = true;
      stop?.();
    };
  }, [roomCode, uid, retry]);
  useEffect(() => {
    if (!roomCode) return;
    const refresh = () => setClock(serverNow());
    refresh();
    const timer = setInterval(refresh, room?.deadline ? 1000 : 10000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [roomCode, room?.deadline]);
  const remaining = room?.deadline
    ? Math.max(0, Math.ceil((room.deadline - clock) / 1000))
    : 0;
  function notify(text) {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  }
  function closeModal() {
    if (!pending.current) {
      setModal(null);
      setError("");
    }
  }
  function openModal(value) {
    setError("");
    setModal(value);
  }
  function goHub(permanent = false) {
    setScreen(false);
    if (local) {
      if (confirm("End this local session and lose its scores?")) setLocal("");
      return;
    }
    if (
      roomCode &&
      room &&
      !permanent &&
      online &&
      serverNow() < room.expiresAt
    )
      request("away", roomCode, {}).catch(() => {});
    setRoomCode("");
    setRoom(null);
    setPriv(null);
    setError("");
    setModal(null);
    if (permanent) {
      remember("pv.room", null);
      setResume("");
    }
    history.replaceState({}, "", location.pathname);
  }
  async function enter(action, game, overrideCode, savedName) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const name = (savedName || nick).trim();
      if (!name && action === "create")
        throw new Error("Choose a nickname first.");
      const result = await request(action, overrideCode || inputCode, {
        name,
        game,
        mode,
      });
      setUid(result.uid);
      remember("pv.nick", name);
      remember("pv.room", result.code);
      setResume(result.code);
      setRoomCode(result.code);
      history.replaceState({}, "", `?room=${result.code}`);
      setModal(null);
      setClock(serverNow());
    } catch (e) {
      if (action === "resume" && [403, 404, 410].includes(e.status)) {
        remember("pv.room", null);
        setResume("");
      }
      setError(
        action === "resume" && e.status === 403
          ? "This browser no longer owns that seat. Join explicitly to request a new seat."
          : e?.message || "Could not join.",
      );
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }
  async function act(action, data = {}) {
    if (!room || pending.current || !online || cached) return false;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await request(action, roomCode, { seq: room.phaseSeq, ...data });
      setClock(serverNow());
      if (action === "leave" || action === "close") goHub(true);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }
  useEffect(() => {
    if (!room || !online || cached || !room.deadline || remaining || busy)
      return;
    const key = room.code + ":" + room.phaseSeq;
    if (auto.current === key) return;
    const delay = room.host === uid ? 0 : 2500 + room.order.indexOf(uid) * 900;
    const timer = setTimeout(
      async () => {
        auto.current = key;
        if (!(await act("advance"))) {
          setTimeout(() => {
            if (auto.current === key) auto.current = "";
          }, 5000);
        }
      },
      Math.max(0, room.deadline + delay - serverNow()),
    );
    return () => clearTimeout(timer);
  }, [
    room?.phaseSeq,
    room?.deadline,
    room?.host,
    remaining,
    uid,
    online,
    cached,
    busy,
    Math.floor(clock / 5000),
  ]);
  useEffect(() => {
    if (!roomCode || !online || !uid || room?.host !== uid || cached) return;
    const pulse = () => {
      if (
        document.visibilityState === "visible" &&
        serverNow() < room.expiresAt &&
        serverNow() - (room.hostSeen || 0) > 55000
      )
        request("pulse", roomCode, {}).catch(() => {});
    };
    const interval = setInterval(pulse, 75000);
    document.addEventListener("visibilitychange", pulse);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", pulse);
    };
  }, [roomCode, online, uid, room?.host, room?.hostSeen, cached]);
  useEffect(() => {
    if (room?.phaseSeq) tone(sound);
  }, [room?.phaseSeq]);
  async function copy(text, label) {
    try {
      if (!navigator.clipboard) throw new Error();
      await navigator.clipboard.writeText(text);
      notify(label);
    } catch {
      notify("Copy unavailable. Use the room code shown on screen.");
    }
  }
  const game = room ? GAMES[room.game] : null;
  const current = local || room?.game;
  useEffect(() => {
    if (current) {
      const next = [current, ...recent.filter((id) => id !== current)].slice(
        0,
        6,
      );
      setRecent(next);
      remember("pv.recent", next.join(","));
    }
  }, [current]);
  const orphaned = Boolean(
    room &&
    room.host !== uid &&
    clock - (room.hostSeen ?? room.updatedAt) > 150000 &&
    clock < room.expiresAt,
  );
  useEffect(() => {
    if (!orphaned || !online || cached) return;
    const rank = room.order.filter((x) => x !== room.host).indexOf(uid);
    const timer = setTimeout(() => act("claim"), 2000 + rank * 1800);
    return () => clearTimeout(timer);
  }, [orphaned, room?.host, room?.phaseSeq, online, cached, uid]);
  return (
    <div
      className="site"
      style={{ "--lime": GAMES[modal?.game]?.tint || color(modal?.game) }}
    >
      <header className="topbar">
        <a
          className="logo-link"
          href="/"
          onClick={(e) => {
            e.preventDefault();
            goHub();
          }}
          aria-label="PartyVerse home"
        >
          <Logo />
        </a>
        <div className="header-right">
          <DeviceMenu notify={notify} />
          <button
            className="text-button"
            aria-label="Sound"
            aria-pressed={sound}
            onClick={() => {
              remember("pv.audio", sound ? "no" : "yes");
              setSound(!sound);
              tone(!sound);
            }}
          >
            <Icon name={sound ? "sound" : "mute"} />
          </button>
          {!online && <small role="status">Offline</small>}
          {local ? null : roomCode ? (
            <button className="button ghost small" onClick={() => goHub()}>
              ← Hub
            </button>
          ) : (
            <button
              className="button ghost small"
              onClick={() => openModal({ type: "join" })}
            >
              <Icon name="join" />
              Join room
            </button>
          )}
        </div>
      </header>
      {local ? (
        <Suspense
          fallback={
            <p className="empty-state" role="status">
              Preparing your game…
            </p>
          }
        >
          <Local id={local} exit={() => goHub()} chime={() => tone(sound)} />
        </Suspense>
      ) : (
        <main
          className="shell"
          style={{ "--lime": game?.tint || color(room?.game) }}
        >
          {!roomCode ? (
            <>
              <div className="launch">
                <h1>
                  Pick a game<span>.</span>
                </h1>
                <button
                  className="button ghost small"
                  onClick={() => {
                    const ids = Object.keys(GAMES);
                    openModal({
                      type: "create",
                      game: ids[Math.floor(Math.random() * ids.length)],
                    });
                  }}
                >
                  ⚄ Surprise me
                </button>
              </div>
              {resume && (
                <div className="resume">
                  <div>
                    <b>Room {resume}</b>
                  </div>
                  <button
                    className="button ghost small"
                    disabled={busy}
                    onClick={() => {
                      setInputCode(resume);
                      if (nick && online) enter("resume", undefined, resume);
                      openModal({ type: "join" });
                    }}
                  >
                    Resume →
                  </button>
                </div>
              )}
              <section id="games" className="catalog">
                <div className="filters">
                  {Object.entries({
                    all: "All games",
                    social: "Deduction",
                    quick: "Brain games",
                    group: "Group picks",
                    duo: "For two",
                    ...(stars.length ? { stars: "Favorites" } : {}),
                    ...(recent.length ? { recent: "Recent" } : {}),
                  }).map(([key, label]) => (
                    <button
                      key={key}
                      aria-pressed={filter === key}
                      onClick={() => choose(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="game-grid">
                  {Object.entries(GAMES).map(
                    ([id, g], i) =>
                      (filter === "all" ||
                        (filter === "stars" && stars.includes(id)) ||
                        (filter === "recent" && recent.includes(id)) ||
                        (filter === "duo" && g.min === 2) ||
                        filter ===
                          (i < 4 ? "social" : i < 10 ? "quick" : "group")) && (
                        <article
                          className={
                            "tile " +
                            (["imposter", "mafia"].includes(id)
                              ? "featured"
                              : "")
                          }
                          key={id}
                          style={{ "--tint": g.tint || color(id) }}
                        >
                          <button
                            className="card-button"
                            aria-label={"Play " + g.name}
                            onClick={() =>
                              openModal({ type: "create", game: id })
                            }
                          >
                            <Sticker id={id} />
                            <span className="tile-copy">
                              <small>{g.tag}</small>
                              <strong>{g.name}</strong>
                              <span>
                                <Icon name="users" /> {g.min}–{g.max} <b>·</b>{" "}
                                {g.duration}
                              </span>
                            </span>
                            {["imposter", "mafia"].includes(id) && (
                              <span className="feature-play">
                                Play <Icon name="arrow" />
                              </span>
                            )}
                          </button>
                          <button
                            className="about"
                            aria-label={"How to play " + g.name}
                            onClick={() =>
                              openModal({ type: "rules", game: id })
                            }
                          >
                            <Icon name="info" />
                          </button>
                        </article>
                      ),
                  )}
                </div>
              </section>
            </>
          ) : !room ? (
            <section className="empty-state">
              {!error && (
                <div
                  className="spinner"
                  role="status"
                  aria-label="Connecting"
                />
              )}
              <h2>{error ? "Couldn’t connect" : "Connecting to your room…"}</h2>
              <p role="status">
                {error || "Waiting for a secure game session."}
              </p>
              {error && (
                <button
                  className="button primary"
                  onClick={() => {
                    setError("");
                    reload((x) => x + 1);
                  }}
                >
                  Retry
                </button>
              )}
              <button className="button ghost" onClick={() => goHub()}>
                Back to hub
              </button>
            </section>
          ) : (
            <>
              <div className="room-bar">
                <div>
                  <p className="eyebrow">
                    {room.mode === "party" ? "PARTY" : "ONLINE"} / {game.tag}
                  </p>
                  <h1>
                    {game.name}
                    <span>.</span>
                  </h1>
                </div>
                {room.phase === "lobby" && !screen ? (
                  <div className="room-code">
                    <span>INVITE CODE</span>
                    <button onClick={() => copy(room.code, "Room code copied")}>
                      {room.code} <small>▣</small>
                    </button>
                  </div>
                ) : (
                  <button
                    className="text-button"
                    onClick={() => setScreen(!screen)}
                  >
                    {screen ? "Return to my seat" : "Big screen"}
                  </button>
                )}
              </div>
              <div className="room-subbar">
                <span>
                  <i className={cached || !online ? "dot offline" : "dot"} />{" "}
                  {cached || !online ? "Reconnecting…" : "Synced"} ·{" "}
                  {room.order.length}/{room.options?.capacity || game.max}{" "}
                  players · Round {room.round || 1}
                </span>
                {room.phase === "lobby" && !screen && (
                  <>
                    <button
                      className="text-button"
                      onClick={() =>
                        copy(
                          `${location.origin}/?room=${room.code}`,
                          "Invite link copied",
                        )
                      }
                    >
                      Copy invite link ↗
                    </button>
                    <Invite code={roomCode} />
                    <button
                      className="text-button"
                      onClick={() => setScreen(true)}
                    >
                      Big screen
                    </button>
                  </>
                )}
                {room.game === "mafia" && <Narrator room={room} />}
              </div>
              {error && (
                <div role="alert" className="error-box">
                  {error}
                  <button
                    onClick={() => setError("")}
                    aria-label="Dismiss error"
                  >
                    ×
                  </button>
                </div>
              )}
              {orphaned && (
                <button
                  className="button primary"
                  disabled={busy || !online}
                  onClick={() => act("claim")}
                >
                  Host away · take over
                </button>
              )}
              {clock >= room.expiresAt ? (
                <section className="empty-state">
                  <h2>Room expired.</h2>
                  <p>This session ended. Create a room to keep playing.</p>
                  <button
                    className="button primary"
                    onClick={() => goHub(true)}
                  >
                    Back to hub
                  </button>
                </section>
              ) : (
                <div className="room-grid">
                  <div className="room-main">
                    {screen ? (
                      <section className="panel panel-content">
                        <p className="eyebrow">PUBLIC VIEW · {room.phase}</p>
                        <h2>{room.task?.title || room.notice}</h2>
                        <p>
                          {room.deadline ? remaining + "s left" : ""}{" "}
                          {room.turn && room.players[room.turn]?.name}
                        </p>
                        {room.task?.options?.map((x) => (
                          <p key={x}>{x}</p>
                        ))}
                        {room.feed.slice(-6).map((e, i) => (
                          <p key={i}>
                            {e.name} {e.text}
                          </p>
                        ))}
                        <Scores room={room} />
                      </section>
                    ) : (
                      <>
                        <TableTools
                          {...{ room, uid, act }}
                          busy={busy || cached || !online}
                        />
                        {room.paused ? (
                          <section className="panel panel-content">
                            Waiting for the host to resume…
                          </section>
                        ) : room.phase === "lobby" ? (
                          <Lobby
                            key={room.game + room.host}
                            room={room}
                            uid={uid}
                            game={game}
                            busy={busy || !online || cached}
                            act={act}
                          />
                        ) : (
                          <GamePanel
                            key={`${room.code}:${room.step ?? room.phaseSeq}`}
                            room={room}
                            priv={
                              online && !cached && priv?.round === room.round
                                ? priv
                                : null
                            }
                            uid={uid}
                            game={game}
                            busy={busy || !online || cached}
                            remaining={remaining}
                            act={act}
                          />
                        )}
                      </>
                    )}
                  </div>
                  <aside className="room-aside">
                    <section className="panel roster">
                      <div className="panel-heading">
                        <p className="eyebrow">THE CREW</p>
                        <span>
                          {room.order.length}/
                          {room.options?.capacity || game.max}
                        </span>
                      </div>
                      {room.order.map((id, i) => (
                        <div
                          className={`player ${room.players[id].alive ? "" : "eliminated"}`}
                          key={id}
                        >
                          <Avatar name={room.players[id].name} index={i} />
                          <div className="player-name">
                            <b>
                              {room.players[id].name}
                              {id === uid ? " (you)" : ""}
                              {room.phase === "lobby" && room.players[id].ready
                                ? " ✓"
                                : ""}
                            </b>
                            <span>
                              {room.players[id].watch
                                ? "Spectator"
                                : id === room.host
                                  ? "Host"
                                  : room.players[id].alive
                                    ? "Player"
                                    : "Eliminated"}{" "}
                              ·{" "}
                              {room.players[id].seen === 0
                                ? "Away"
                                : clock - (room.players[id].seen || 0) < 150000
                                  ? "Active recently"
                                  : "Idle"}
                            </span>
                          </div>
                          {room.voted.includes(id) && room.phase === "vote" && (
                            <span className="check">✓</span>
                          )}
                          {room.host === uid &&
                            id !== uid &&
                            ["lobby", "finished"].includes(room.phase) && (
                              <button
                                className="icon-button kick"
                                aria-label={`Remove ${room.players[id].name}`}
                                title="Remove player"
                                disabled={busy}
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Remove ${room.players[id].name}?`,
                                    )
                                  )
                                    act("kick", { target: id });
                                }}
                              >
                                ×
                              </button>
                            )}
                        </div>
                      ))}
                      {room.phase === "lobby" &&
                        Array.from(
                          {
                            length: Math.min(
                              2,
                              (room.options?.capacity || game.max) -
                                room.order.length,
                            ),
                          },
                          (_, i) => (
                            <div className="player empty-player" key={i}>
                              <span className="avatar">+</span>
                              <span>Open seat</span>
                            </div>
                          ),
                        )}
                    </section>
                    <Scores room={room} />
                    {room.host === uid && room.order.length > 1 && (
                      <details className="panel host-tools">
                        <summary>Manage players</summary>
                        {["lobby", "finished"].includes(room.phase) && (
                          <select
                            aria-label="Block player"
                            value=""
                            onChange={(e) => {
                              const target = e.target.value;
                              if (
                                target &&
                                confirm(
                                  "Remove and block this seat for this room?",
                                )
                              )
                                act("kick", { target, block: true });
                            }}
                          >
                            <option value="">Block seat…</option>
                            {room.order
                              .filter((x) => x !== uid)
                              .map((x) => (
                                <option key={x} value={x}>
                                  {room.players[x].name}
                                </option>
                              ))}
                          </select>
                        )}
                        <p>Pass hosting to another player if you're leaving.</p>
                        <select
                          aria-label="Transfer host to"
                          value=""
                          disabled={busy}
                          onChange={(e) => {
                            if (
                              e.target.value &&
                              window.confirm("Transfer host privileges?")
                            )
                              act("transfer", { target: e.target.value });
                          }}
                        >
                          <option value="">Choose a player</option>
                          {room.order
                            .filter((id) => id !== uid)
                            .map((id) => (
                              <option value={id} key={id}>
                                {room.players[id].name}
                              </option>
                            ))}
                        </select>
                      </details>
                    )}
                    <div className="exit-actions">
                      <button className="button ghost" onClick={() => goHub()}>
                        Exit to hub (rejoin later)
                      </button>
                      {["lobby", "finished"].includes(room.phase) && (
                        <button
                          className="text-button danger"
                          disabled={busy}
                          onClick={() => {
                            if (window.confirm("Leave this room permanently?"))
                              act("leave");
                          }}
                        >
                          Leave room permanently
                        </button>
                      )}
                    </div>
                  </aside>
                </div>
              )}
            </>
          )}
        </main>
      )}

      {modal && (
        <Modal
          title={
            modal.type === "rules"
              ? `How to play ${GAMES[modal.game].name}`
              : modal.type === "create"
                ? GAMES[modal.game].name
                : "Join the party."
          }
          kicker={
            modal.type === "rules"
              ? "THE RULEBOOK"
              : modal.type === "create"
                ? "CHOOSE HOW TO PLAY"
                : "ENTER ROOM CODE"
          }
          onClose={closeModal}
        >
          {modal.type === "rules" ? (
            <>
              <Rules game={modal.game} />
              <button className="button primary full" onClick={closeModal}>
                Understood
              </button>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                enter(modal.type, modal.game);
              }}
            >
              {modal.type === "create" && (
                <div className="mode-picker">
                  <button
                    type="button"
                    className="favorite"
                    aria-pressed={stars.includes(modal.game)}
                    onClick={() => {
                      const id = modal.game;
                      const next = stars.includes(id)
                        ? stars.filter((x) => x !== id)
                        : [...stars, id];
                      remember("pv.stars", next.join(","));
                      setStars(next);
                      if (!next.length && filter === "stars") choose("all");
                    }}
                  >
                    {stars.includes(modal.game) ? "★ Saved" : "☆ Favorite"}
                  </button>
                  <p className="summary">{GAMES[modal.game].description}</p>
                  <button
                    type="button"
                    className="button primary full"
                    onClick={() => {
                      setLocal(modal.game);
                      closeModal();
                      window.scrollTo(0, 0);
                    }}
                  >
                    Pass & Play · one device →
                  </button>
                  <div className="filters">
                    {["online", "party"].map((m) => (
                      <button
                        type="button"
                        key={m}
                        aria-pressed={mode === m}
                        onClick={() => setMode(m)}
                      >
                        {m === "party" ? "Party · in person" : "Online"}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="muted">
                {modal.type === "create"
                  ? mode === "party"
                    ? "Use separate screens and talk together in person."
                    : "Invite friends to play remotely with a room code."
                  : "Ask your friend for their six-character room code."}
              </p>
              {modal.type === "join" && (
                <Field label="Room code">
                  <input
                    className="code-input"
                    value={inputCode}
                    onChange={(e) =>
                      setInputCode(
                        e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z2-9]/g, "")
                          .slice(0, 6),
                      )
                    }
                    placeholder="ABC234"
                    required
                    pattern="[A-HJ-NP-Z2-9]{6}"
                    maxLength={6}
                    autoCapitalize="characters"
                    autoComplete="off"
                  />
                </Field>
              )}
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  setNick(
                    [
                      "Chai Ninja",
                      "Samosa Boss",
                      "Mango DJ",
                      "Sleepy Panda",
                      "Disco Dosa",
                      "Drama Koala",
                      "Captain Chutney",
                    ][Math.floor(Math.random() * 7)] +
                      Math.floor(Math.random() * 90 + 10),
                  )
                }
              >
                ⚄ Random nickname
              </button>
              <Field label="Your nickname">
                <input
                  value={nick}
                  onChange={(e) => setNick(e.target.value)}
                  placeholder="e.g. The suspicious one"
                  required
                  maxLength={20}
                  autoComplete="nickname"
                />
              </Field>
              {error && (
                <p role="alert" className="error-box">
                  {error}
                </p>
              )}
              <button
                className="button primary full"
                disabled={busy || !online}
              >
                {busy
                  ? "Connecting…"
                  : modal.type === "create"
                    ? "Create private room ↗"
                    : "Join room ↗"}
              </button>
              <p className="fine-print">This browser remembers your seat.</p>
            </form>
          )}
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          ✓ {toast}
        </div>
      )}
    </div>
  );
}

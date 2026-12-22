import React, { useEffect, useState } from "react";
import {
  Bot,
  Check,
  Clock3,
  Crown,
  Download,
  Lightbulb,
  MapPin,
  Users,
  Wifi
} from "lucide-react";
import { Logo } from "./Icons";
import SettingsModal from "./SettingsModal";
import {
  GAME_CONSTANTS,
  MATCH_LENGTH_OPTIONS,
  MISS_LIMIT_OPTIONS,
  formatLength,
  formatMisses
} from "../data/constants";
import { STATE_REGIONS } from "../data/stateBoardData";
import { TIPS_DATA } from "../data/tipsData";
import { playSound } from "../audio/soundEngine";

export default function RoomSetup({
  profile,
  onOpenLookCustomizer,
  onNameChange,
  onCreateRoom,
  onJoinRoom,
  onStartOffline,
  connectionStatus,
  connectionError,
  roomError,
  onClearRoomError,
  onOpenWhatsNew,
  lastRoom = null,
  onRejoinLastRoom = null
}) {
  const [selectedState, setSelectedState] = useState("maharashtra");
  const [aiBotCount, setAiBotCount] = useState(1);
  const [seats, setSeats] = useState(4);
  const [matchLength, setMatchLength] = useState(45);
  const [missLimit, setMissLimit] = useState(GAME_CONSTANTS.DEFAULT_MISS_LIMIT);
  const [roomCode, setRoomCode] = useState("");
  const [tipIndex, setTipIndex] = useState(0);
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [isPWAInstallable, setIsPWAInstallable] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % TIPS_DATA.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleBeforeInstall = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
      setIsPWAInstallable(true);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    setDeferredPrompt(null);
    setIsPWAInstallable(false);
  };

  const isNameValid = profile.name.trim().length > 0;
  const isJoinValid = isNameValid && /^[A-Z0-9]{6}$/.test(roomCode.trim().toUpperCase());
  const connectionLabel = connectionStatus === "connected"
    ? "Connected"
    : connectionStatus === "connecting"
      ? "Connecting"
      : "Ready to connect";

  const handleCreate = async () => {
    if (!isNameValid || isCreating) return;
    playSound("click");
    setIsCreating(true);
    try {
      await onCreateRoom({ seats, matchLength, missLimit, selectedState });
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoin = async () => {
    if (!isJoinValid || isJoining) return;
    playSound("click");
    onClearRoomError?.();
    setIsJoining(true);
    try {
      await onJoinRoom(roomCode.trim().toUpperCase());
    } finally {
      setIsJoining(false);
    }
  };

  const handleOffline = () => {
    playSound("click");
    onStartOffline({ selectedState, matchLength, missLimit, botCount: aiBotCount });
  };

  const initialLetter = (profile.name.trim()[0] || "?").toUpperCase();
  const connectionIsLive = connectionStatus === "connected";

  return (
    <div className="lobby-shell">
      <header className="lobby-header">
        <a className="lobby-brand" href="/" aria-label="Bahumat Taash home">
          <Logo className="lobby-logo" />
          <span className="lobby-brand-divider" aria-hidden="true" />
          <span className="lobby-brand-caption">A game of fortunes</span>
        </a>

        <div className="lobby-header-right">
          <div className="lobby-connection" role="status" aria-live="polite">
            <span className={`lobby-status-dot ${connectionIsLive ? "is-live" : ""}`} />
            <Wifi size={15} aria-hidden="true" />
            <span>{connectionLabel}</span>
          </div>
          <div className="lobby-profile">
            <button
              type="button"
              className="lobby-avatar-button"
              aria-label="Change your photo and playing piece"
              onClick={() => {
                playSound("click");
                onOpenLookCustomizer();
              }}
            >
              <span
                className={`av ${profile.photo ? "ph" : ""}`}
                style={{ "--c": "#C9A45C", "--ci": "#211a10" }}
              >
                {profile.photo ? <img src={profile.photo} alt="" draggable={false} /> : initialLetter}
              </span>
              <span className="lobby-edit-mark" aria-hidden="true">✦</span>
            </button>
            <label className="lobby-name-field">
              <span>PLAYER</span>
              <input
                type="text"
                aria-label="Your player name"
                placeholder="Your name"
                value={profile.name}
                maxLength={GAME_CONSTANTS.NAME_MAX}
                onChange={(event) => onNameChange(event.target.value.slice(0, GAME_CONSTANTS.NAME_MAX))}
              />
            </label>
            <span className="lobby-online-label">
              <span className="lobby-status-dot is-live" />
              Ready
            </span>
          </div>
          <div className="lobby-settings" aria-label="Game settings">
            <SettingsModal />
          </div>
        </div>
      </header>

      {lastRoom && (
        <div className="lobby-rejoin-banner">
          <span>
            {lastRoom.started
              ? `Your match in ${lastRoom.host}'s room is still on. Room ${lastRoom.code}.`
              : `You have a seat in ${lastRoom.host}'s room. Room ${lastRoom.code}.`}
          </span>
          <button
            type="button"
            className="lobby-text-button"
            onClick={() => onRejoinLastRoom && onRejoinLastRoom(lastRoom.code)}
          >
            {lastRoom.started ? "Rejoin match" : "Return to room"}
          </button>
        </div>
      )}

      <section className="lobby-intro" aria-labelledby="lobby-title">
        <div className="lobby-kicker"><span /> THE TABLE IS YOURS <span /></div>
        <h1 id="lobby-title">OWN EVERY CITY</h1>
        <p>Build your fortune, outplay the table, and write your name into the city lights.</p>
      </section>

      <div className="lobby-panels">
        <section className="lobby-panel settings-panel" aria-labelledby="settings-heading">
          <div className="lobby-panel-heading">
            <div>
              <span className="lobby-eyebrow">SET THE STAGE</span>
              <h2 id="settings-heading">Room Settings</h2>
            </div>
            <span className="lobby-heading-icon"><MapPin size={19} aria-hidden="true" /></span>
          </div>

          <label className="lobby-control-label" htmlFor="region-select">Region / state</label>
          <div className="lobby-select-wrap">
            <MapPin size={16} aria-hidden="true" />
            <select
              id="region-select"
              value={selectedState}
              onChange={(event) => {
                playSound("click");
                setSelectedState(event.target.value);
              }}
            >
              {Object.values(STATE_REGIONS).map((region) => (
                <option key={region.id} value={region.id}>{region.name}</option>
              ))}
            </select>
          </div>
          <p className="lobby-control-hint">{STATE_REGIONS[selectedState]?.description}</p>

          <div className="lobby-control-row">
            <div>
              <span className="lobby-control-label">Player seats</span>
              <span className="lobby-control-hint">Choose who joins the table</span>
            </div>
            <div className="lobby-stepper" aria-label={`${seats} player seats`}>
              <button
                type="button"
                aria-label="Remove one player seat"
                disabled={seats <= GAME_CONSTANTS.MIN_SEATS}
                onClick={() => {
                  playSound("click");
                  setSeats((count) => Math.max(GAME_CONSTANTS.MIN_SEATS, count - 1));
                }}
              >−</button>
              <span aria-live="polite">{seats}</span>
              <button
                type="button"
                aria-label="Add one player seat"
                disabled={seats >= GAME_CONSTANTS.MAX_SEATS}
                onClick={() => {
                  playSound("click");
                  setSeats((count) => Math.min(GAME_CONSTANTS.MAX_SEATS, count + 1));
                }}
              >+</button>
            </div>
          </div>

          <fieldset className="lobby-choice-group">
            <legend>Match length</legend>
            <div className="lobby-choice-row">
              {MATCH_LENGTH_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={matchLength === option}
                  className={matchLength === option ? "is-selected" : ""}
                  onClick={() => {
                    playSound("click");
                    setMatchLength(option);
                  }}
                >{formatLength(option)}</button>
              ))}
            </div>
          </fieldset>

          <fieldset className="lobby-choice-group">
            <legend>Missed turns before elimination</legend>
            <div className="lobby-choice-row lobby-choice-row-3">
              {MISS_LIMIT_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={missLimit === option}
                  className={missLimit === option ? "is-selected" : ""}
                  onClick={() => {
                    playSound("click");
                    setMissLimit(option);
                  }}
                >{formatMisses(option)}</button>
              ))}
            </div>
          </fieldset>

          <button
            type="button"
            className="lobby-primary-action"
            disabled={!isNameValid || isCreating}
            onClick={handleCreate}
          >
            <Crown size={18} aria-hidden="true" />
            {isCreating ? "Creating private room…" : "Create Private Room"}
          </button>
          {!isNameValid && <p className="lobby-inline-note" role="status">Enter your name to create a room.</p>}
        </section>

        <section className="lobby-panel your-lobby-panel" aria-labelledby="your-lobby-heading">
          <div className="lobby-panel-heading">
            <div>
              <span className="lobby-eyebrow">GATHER YOUR COMPANY</span>
              <h2 id="your-lobby-heading">Your Lobby</h2>
            </div>
            <span className="lobby-heading-icon"><Users size={19} aria-hidden="true" /></span>
          </div>

          <div className="lobby-invite-preview">
            <div className="lobby-invite-label">
              <span>PRIVATE ROOM CODE</span>
              <span className="lobby-lock-indicator">SECURE INVITE</span>
            </div>
            <div className="lobby-code-placeholder" aria-live="polite">••••••</div>
            <p>Your shareable code appears here once your private room is created.</p>
          </div>

          <div className="lobby-roster-heading">
            <span>SEAT PREVIEW</span>
            <span>{seats} seats</span>
          </div>
          <div className="lobby-preview-slots" aria-label="Lobby seat preview">
            {Array.from({ length: seats }, (_, index) => (
              <div className={`lobby-preview-slot ${index === 0 ? "is-you" : ""}`} key={index}>
                {index === 0 ? (
                  <>
                    <span className="lobby-preview-avatar">{initialLetter}</span>
                    <span className="lobby-preview-player">
                      <strong>{profile.name.trim() || "Your name"}</strong>
                      <small>You · {profile.token || "Pawn"}</small>
                    </span>
                    <span className="lobby-ready-tag"><Check size={12} /> You</span>
                  </>
                ) : (
                  <>
                    <span className="lobby-open-seat"><Users size={15} /></span>
                    <span className="lobby-preview-player">
                      <strong>Open seat</strong>
                      <small>Waiting for a player</small>
                    </span>
                    <span className="lobby-waiting-tag">Invite</span>
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="lobby-join">
            <label className="lobby-control-label" htmlFor="join-room-code">Have a room code?</label>
            <div className="lobby-join-row">
              <input
                id="join-room-code"
                type="text"
                maxLength={6}
                placeholder="ENTER CODE"
                autoCapitalize="characters"
                autoComplete="off"
                value={roomCode}
                onChange={(event) => setRoomCode(event.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase())}
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleJoin();
                }}
              />
              <button type="button" disabled={!isJoinValid || isJoining} onClick={handleJoin}>
                {isJoining ? "Joining…" : "Join"}
              </button>
            </div>
            {roomCode.length > 0 && !/^[A-Z0-9]{6}$/.test(roomCode) && (
              <p className="lobby-inline-note" role="status">Enter a valid 6-character room code.</p>
            )}
          </div>

          <div className="lobby-ai-section">
            <div className="lobby-ai-heading">
              <span><Bot size={16} aria-hidden="true" /> PLAY AGAINST AI</span>
              <span>Quick match</span>
            </div>
            <div className="lobby-ai-options" role="group" aria-label="AI match size">
              {[1, 2, 3].map((botCount) => (
                <button
                  key={botCount}
                  type="button"
                  aria-pressed={aiBotCount === botCount}
                  className={aiBotCount === botCount ? "is-selected" : ""}
                  onClick={() => {
                    playSound("click");
                    setAiBotCount(botCount);
                  }}
                >
                  <strong>1v{botCount}</strong>
                  <span>{botCount} {botCount === 1 ? "opponent" : "opponents"}</span>
                </button>
              ))}
            </div>
          </div>

          <button type="button" className="lobby-offline-action" onClick={handleOffline}>
            <span className="lobby-offline-icon"><Bot size={20} aria-hidden="true" /></span>
            <span><strong>Play Offline vs AI</strong><small>Start now · 1v{aiBotCount}</small></span>
            <span className="lobby-offline-arrow" aria-hidden="true">→</span>
          </button>
        </section>
      </div>

      {(roomError || connectionError) && (
        <p className="lobby-error" role={roomError ? "alert" : "status"}>
          {roomError || connectionError}
        </p>
      )}
      {connectionStatus === "connecting" && (
        <p className="lobby-sr-status" role="status">Connecting to the room service…</p>
      )}

      <footer className="lobby-footer">
        <p className="lobby-tip"><Lightbulb size={15} aria-hidden="true" />{TIPS_DATA[tipIndex]}</p>
        <div className="lobby-footer-links">
          {isPWAInstallable && (
            <button type="button" onClick={handleInstallClick}>
              <Download size={13} aria-hidden="true" /> Install app
            </button>
          )}
          <button type="button" onClick={() => {
            playSound("click");
            onOpenWhatsNew();
          }}>What’s new</button>
          <span><Clock3 size={12} aria-hidden="true" /> Take your place at the table</span>
        </div>
      </footer>
    </div>
  );
}

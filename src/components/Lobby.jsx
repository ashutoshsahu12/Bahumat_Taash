import React, { useState } from "react";
import {
  Bot,
  Check,
  Copy,
  Crown,
  Play,
  Share2,
  Shield,
  Users,
  Wifi
} from "lucide-react";
import PieceToken from "./PieceToken";
import { playSound } from "../audio/soundEngine";
import { showToast } from "./Toaster";
import { formatLength, formatMisses } from "../data/constants";
import { STATE_REGIONS } from "../data/stateBoardData";

export default function Lobby({
  room,
  mySeat,
  isHost,
  selectedState = "maharashtra",
  onChangeState = null,
  onStartMatch,
  onAddBot,
  onKickPlayer
}) {
  const [copying, setCopying] = useState(false);
  const filledCount = room.players.filter(Boolean).length;
  const canStart = filledCount >= 2;
  const currentStateData = STATE_REGIONS[selectedState] || STATE_REGIONS.maharashtra;

  const handleCopyCode = async () => {
    playSound("click");
    setCopying(true);
    try {
      await navigator.clipboard.writeText(room.code);
      showToast(`Room code ${room.code} copied to clipboard!`, "good");
    } catch (error) {
      showToast("Could not copy the room code. Please copy it manually.", "error");
    } finally {
      setCopying(false);
    }
  };

  const handleShare = async () => {
    playSound("click");
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join Bahumat Taash",
          text: `Join my Bahumat Taash room with code ${room.code}!`,
          url: window.location.href
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          showToast("Could not open sharing. Copy the room code to invite players.", "error");
        }
      }
      return;
    }
    await handleCopyCode();
  };

  return (
    <div className="lobby-room-shell">
      <section className="lobby-intro lobby-room-intro" aria-labelledby="room-lobby-title">
        <div className="lobby-kicker"><span /> PRIVATE TABLE <span /></div>
        <h1 id="room-lobby-title">Your table is set</h1>
        <p>Invite your friends, fill the seats, and take over the board.</p>
      </section>

      <div className="lobby-panels lobby-room-panels">
        <section className="lobby-panel settings-panel" aria-labelledby="room-settings-heading">
          <div className="lobby-panel-heading">
            <div>
              <span className="lobby-eyebrow">THE RULES OF THE TABLE</span>
              <h2 id="room-settings-heading">Room Settings</h2>
            </div>
            <span className="lobby-heading-icon"><Shield size={19} aria-hidden="true" /></span>
          </div>

          <div className="lobby-region-card">
            <span className="lobby-region-badge">{currentStateData.badge}</span>
            <div className="lobby-region-copy">
              <span>REGION BOARD</span>
              <strong>{currentStateData.name}</strong>
            </div>
            {isHost && onChangeState ? (
              <label className="lobby-visually-hidden" htmlFor="active-region">Change region</label>
            ) : null}
            {isHost && onChangeState ? (
              <select
                id="active-region"
                value={selectedState}
                onChange={(event) => {
                  playSound("click");
                  onChangeState(event.target.value);
                }}
              >
                {Object.values(STATE_REGIONS).map((region) => (
                  <option key={region.id} value={region.id}>{region.name}</option>
                ))}
              </select>
            ) : (
              <span className="lobby-selected-label">Selected</span>
            )}
          </div>
          <p className="lobby-control-hint">{currentStateData.description}</p>

          <dl className="lobby-match-facts">
            <div><dt>Player seats</dt><dd>{room.players.length}</dd></div>
            <div><dt>Match length</dt><dd>{formatLength(room.minutes)}</dd></div>
            <div><dt>Missed-turn limit</dt><dd>{formatMisses(room.missLimit)}</dd></div>
          </dl>

          <div className="lobby-room-status">
            <span className="lobby-status-dot is-live" />
            <span>
              <strong>{filledCount} of {room.players.length} seats filled</strong>
              <small>Room is open for invited players</small>
            </span>
          </div>

          {isHost ? (
            <button
              type="button"
              className="lobby-primary-action"
              disabled={!canStart}
              onClick={() => {
                playSound("start");
                onStartMatch();
              }}
            >
              <Play size={17} aria-hidden="true" />
              {canStart ? "Start Match" : "Waiting for another player"}
            </button>
          ) : (
            <div className="lobby-waiting-message" role="status">
              <span className="lobby-status-dot" />
              Waiting for the host to start the match…
            </div>
          )}
        </section>

        <section className="lobby-panel your-lobby-panel" aria-labelledby="your-lobby-heading">
          <div className="lobby-panel-heading">
            <div>
              <span className="lobby-eyebrow">INVITE YOUR RIVALS</span>
              <h2 id="your-lobby-heading">Your Lobby</h2>
            </div>
            <span className="lobby-heading-icon"><Users size={19} aria-hidden="true" /></span>
          </div>

          <div className="lobby-room-code-card">
            <div className="lobby-invite-label">
              <span>SHAREABLE ROOM CODE</span>
              <span className="lobby-lock-indicator">
                <Wifi size={12} aria-hidden="true" /> {room.offline ? "OFFLINE ROOM" : "LIVE ROOM"}
              </span>
            </div>
            <div className="lobby-room-code-actions">
              <span className="lobby-room-code">{room.code}</span>
              <button type="button" onClick={handleCopyCode} disabled={copying} aria-label="Copy room code">
                <Copy size={17} aria-hidden="true" />
              </button>
              <button type="button" onClick={handleShare} aria-label="Share room invite">
                <Share2 size={17} aria-hidden="true" />
              </button>
            </div>
            <p>Share this code with friends to join your private table.</p>
          </div>

          <div className="lobby-roster-heading">
            <span>PLAYERS</span>
            <span>{filledCount}/{room.players.length} seated</span>
          </div>
          <div className="lobby-live-slots">
            {room.players.map((player, index) => {
              if (!player) {
                return (
                  <div className="lobby-live-slot is-open" key={index}>
                    <span className="lobby-open-seat"><Users size={15} aria-hidden="true" /></span>
                    <span className="lobby-preview-player">
                      <strong>Open seat</strong>
                      <small>Waiting for a player</small>
                    </span>
                    {isHost && (
                      <button
                        type="button"
                        className="lobby-slot-action"
                        onClick={() => {
                          playSound("click");
                          onAddBot();
                        }}
                      >
                        <Bot size={14} aria-hidden="true" /> Add AI
                      </button>
                    )}
                  </div>
                );
              }

              const isMe = index === mySeat;
              const isPlayerHost = index === 0;
              return (
                <div className={`lobby-live-slot ${isMe ? "is-you" : ""}`} key={index}>
                  <span
                    className={`av sm ${player.photo ? "ph" : ""}`}
                    style={{ "--c": player.color, "--ci": "#211a10" }}
                  >
                    {player.photo
                      ? <img src={player.photo} alt="" draggable={false} />
                      : (player.name[0] || "?").toUpperCase()}
                  </span>
                  <span className="lobby-preview-player">
                    <strong>
                      {player.name}
                      {isMe && <span className="lobby-you-tag">YOU</span>}
                      {isPlayerHost && <Crown size={13} className="lobby-host-crown" aria-label="Host" />}
                    </strong>
                    <small>{player.isBot ? "AI opponent" : "Connected"} · {player.token}</small>
                  </span>
                  <span className={`lobby-ready-tag ${player.isBot ? "is-bot" : ""}`}>
                    {player.isBot ? <Bot size={12} aria-hidden="true" /> : <Check size={12} aria-hidden="true" />}
                    {player.isBot ? "AI" : "Here"}
                  </span>
                  {isHost && !isMe && (
                    <button
                      type="button"
                      className="lobby-remove-player"
                      aria-label={`Remove ${player.name} from the room`}
                      onClick={() => onKickPlayer(index)}
                    >×</button>
                  )}
                  <span className="lobby-token-preview" aria-hidden="true">
                    <PieceToken color={player.color} kind={player.token} />
                  </span>
                </div>
              );
            })}
          </div>
          {!canStart && (
            <p className="lobby-roster-note" role="status">Invite a player or add an AI opponent to begin.</p>
          )}
        </section>
      </div>
    </div>
  );
}

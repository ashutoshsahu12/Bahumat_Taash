import React, { useState } from "react";
import { Copy } from "lucide-react";
import PieceToken from "./PieceToken";
import { TOKEN_KINDS, TOKEN_NAMES } from "../data/constants";
import { playSound } from "../audio/soundEngine";
import { showToast } from "./Toaster";

export default function AvatarCustomizerModal({
  name = "",
  userId = "",
  initialPhoto = null,
  initialToken = "pawn",
  onSave,
  onClose
}) {
  const [selectedToken, setSelectedToken] = useState(initialToken);

  const handleSave = () => {
    playSound("click");
    onSave(initialPhoto, selectedToken);
    onClose();
  };

  const handleCopyUserId = async () => {
    try {
      await navigator.clipboard.writeText(userId);
      showToast("User ID copied to clipboard.", "good");
    } catch (error) {
      showToast("Could not copy the user ID. Please copy it manually.", "error");
    }
  };

  const initialLetter = (name.trim()[0] || "?").toUpperCase();

  return (
    <div className="pop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pop-card profile-card">
        <h3 className="profile-title">Profile</h3>

        <div className="profile-identity">
          <span className={`av lg ${initialPhoto ? "ph" : ""}`} style={{ "--c": "#C9A45C", "--ci": "#211a10" }}>
            {initialPhoto ? <img src={initialPhoto} alt="" draggable={false} /> : initialLetter}
          </span>
          <div className="profile-identity-details">
            <strong className="profile-game-name">{name.trim() || "Player"}</strong>
            <div className="profile-id-row">
              <span className="profile-meta-label">UID:</span>
              <code className="profile-user-id">{userId || "—"}</code>
              <button
                type="button"
                className="profile-copy-id"
                aria-label="Copy user ID"
                title="Copy user ID"
                disabled={!userId}
                onClick={handleCopyUserId}
              >
                <Copy size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <span className="small">Your piece on the board</span>

        <div className="pieces" role="radiogroup" aria-label="Your piece">
          {TOKEN_KINDS.map((kind) => {
            const isSelected = selectedToken === kind;
            return (
              <button
                key={kind}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`piece ${isSelected ? "on" : ""}`}
                onClick={() => {
                  playSound("click");
                  setSelectedToken(kind);
                }}
              >
                <PieceToken color="#FFC83D" label={initialLetter} kind={kind} />
                <span>{TOKEN_NAMES[kind]}</span>
              </button>
            );
          })}
        </div>

        <p className="small center">Your UID is permanent. Colours are dealt when the match starts.</p>

        <div className="btns profile-actions">
          <button
            type="button"
            className="gbtn profile-secondary"
            onClick={() => {
              playSound("click");
              onClose();
            }}
          >
            Close
          </button>
          <button
            type="button"
            className="gbtn gold"
            onClick={handleSave}
          >
            Save piece
          </button>
        </div>
      </div>
    </div>
  );
}


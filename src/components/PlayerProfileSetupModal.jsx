import React, { useState } from "react";
import { GAME_CONSTANTS } from "../data/constants";

export default function PlayerProfileSetupModal({ initialName, onSubmit }) {
  const [name, setName] = useState(String(initialName || "").slice(0, GAME_CONSTANTS.NAME_MAX));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError("");
    try {
      await onSubmit(name);
    } catch (submitError) {
      setError(submitError.message || "Could not save your player profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pop player-profile-backdrop">
      <section className="pop-card player-profile-card" role="dialog" aria-modal="true" aria-labelledby="player-profile-title">
        <span className="rib">Welcome to the table</span>
        <h2 id="player-profile-title">Choose your in-game name</h2>
        <p className="player-profile-description">
          Your name must be unique. We’ll also assign your permanent 10-digit player ID.
        </p>
        <form onSubmit={handleSubmit}>
          <label className="field">
            <span>IN-GAME NAME</span>
            <input
              autoFocus
              autoComplete="nickname"
              maxLength={GAME_CONSTANTS.NAME_MAX}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-describedby={error ? "player-profile-error" : undefined}
            />
          </label>
          {error && <p className="player-profile-error" id="player-profile-error" role="alert">{error}</p>}
          <button className="gbtn gold big w-full" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Continue"}
          </button>
        </form>
      </section>
    </div>
  );
}

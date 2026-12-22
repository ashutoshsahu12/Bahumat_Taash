import React, { useEffect, useState } from "react";
import { onAuthStateChanged } from "@firebase/auth";
import HeaderHUD from "./components/HeaderHUD";
import RoomSetup from "./components/RoomSetup";
import PlayerProfileSetupModal from "./components/PlayerProfileSetupModal";
import Lobby from "./components/Lobby";
import GameBoard from "./components/GameBoard";
import TurnDock from "./components/TurnDock";
import ActivityTicker from "./components/ActivityTicker";
import ActionModal from "./components/ActionModal";
import PropertyCardModal from "./components/PropertyCardModal";
import MarketModal from "./components/MarketModal";
import TradeModal from "./components/TradeModal";
import BuildModal from "./components/BuildModal";
import SellModal from "./components/SellModal";
import MineModal from "./components/MineModal";
import ChatDrawer from "./components/ChatDrawer";
import AvatarCustomizerModal from "./components/AvatarCustomizerModal";
import WhatsNewModal from "./components/WhatsNewModal";
import GameOverModal from "./components/GameOverModal";
import Toaster from "./components/Toaster";
import { formatRupee } from "./data/constants";
import { useGameState } from "./hooks/useGameState";
import { playSound } from "./audio/soundEngine";
import { getFirebaseAuth } from "./firebase";
import { getPlayerProfile, registerPlayerProfile } from "./playerProfiles";

export default function App() {
  const [isLookModalOpen, setIsLookModalOpen] = useState(false);
  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState(false);
  const [isBuildOpen, setIsBuildOpen] = useState(false);
  const [isSellOpen, setIsSellOpen] = useState(false);
  const [isMineOpen, setIsMineOpen] = useState(false);

  const {
    screen,
    setScreen,
    selectedState,
    setSelectedState,
    boardSpaces,
    registerTileCenterGetter,
    profile,
    updateProfile,
    room,
    setRoom,
    mySeat,
    connectionStatus,
    connectionError,
    roomError,
    setRoomError,
    turnSeat,
    turnPhase,
    extraRolls,
    isBotTurn,
    botStatus,
    dice,
    isRolling,
    isTurnResolving,
    isMoving,
    visualPositions,
    activeHopState,
    properties,
    round,
    timeRemaining,
    logs,
    messages,
    festivals,
    selectedTileId,
    setSelectedTileId,
    activeActionNotice,
    isActionModalActive,
    dismissActionNotice,
    queueActionNotice,
    addLog,
    isMarketOpen,
    setIsMarketOpen,
    isChatOpen,
    setIsChatOpen,
    isTradeOpen,
    setIsTradeOpen,
    isGameOver,
    setIsGameOver,
    createRoom,
    joinRoom,
    startOfflineGame,
    leaveRoom,
    addBot,
    kickPlayer,
    startMatch,
    rollDice,
    endTurn,
    buyProperty,
    buildHouse,
    mortgageProperty,
    unmortgageProperty,
    sellProperty,
    mineAction,
    mineLevel,
    payJailBail,
    applyChanceCard,
    sendMessage,
    proposeTrade,
    endGame
  } = useGameState();

  const [authState, setAuthState] = useState({
    isLoading: true,
    user: null,
    needsProfile: false,
    error: ""
  });

  useEffect(() => {
    let active = true;
    let unsubscribe;

    try {
      unsubscribe = onAuthStateChanged(getFirebaseAuth(), (user) => {
        if (!active) return;
        if (!user) {
          window.location.replace("/game.html");
          return;
        }

        setAuthState({ isLoading: true, user, needsProfile: false, error: "" });
        getPlayerProfile(user.uid).then((savedProfile) => {
          if (!active) return;

          const name = savedProfile?.name || user.displayName || user.email?.split("@")[0] || "";
          updateProfile({
            authUid: user.uid,
            name,
            playerId: savedProfile?.playerId || ""
          });
          setAuthState({
            isLoading: false,
            user,
            needsProfile: !savedProfile,
            error: ""
          });
        }).catch((error) => {
          if (!active) return;
          setAuthState({
            isLoading: false,
            user,
            needsProfile: false,
            error: `Could not load your player profile: ${error.message}`
          });
        });
      });
    } catch (error) {
      setAuthState({
        isLoading: false,
        user: null,
        needsProfile: false,
        error: error.message
      });
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [updateProfile]);

  if (authState.isLoading) {
    return (
      <div className="bb flex h-full w-full items-center justify-center">
        <Toaster />
        <p className="player-profile-status" role="status">Checking your account…</p>
      </div>
    );
  }

  if (authState.error) {
    return (
      <div className="bb flex h-full w-full items-center justify-center">
        <Toaster />
        <section className="player-profile-status" role="alert">
          <h1>Unable to load your player profile</h1>
          <p>{authState.error}</p>
          <p>Make sure Firestore is enabled and its rules are published from <code>firestore.rules</code>.</p>
          <a href="/game.html">Return to login</a>
        </section>
      </div>
    );
  }

  const myPlayer = room?.players[mySeat];
  const turnPlayer = room?.players[turnSeat];
  const isMyTurn = turnSeat === mySeat;

  // Format timer
  const formatTime = (seconds) => {
    if (seconds === null) return null;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const selectedSpace = selectedTileId !== null ? boardSpaces[selectedTileId] : null;
  const selectedPropState = selectedTileId !== null ? properties[selectedTileId] : null;
  const selectedOwner =
    selectedPropState?.owner !== undefined ? room?.players[selectedPropState.owner] : null;

  return (
    <div className="bb flex flex-col items-center justify-center h-full w-full relative">
      <Toaster />

      {authState.needsProfile && authState.user && (
        <PlayerProfileSetupModal
          initialName={profile.name}
          onSubmit={async (name) => {
            const savedProfile = await registerPlayerProfile(authState.user.uid, name);
            updateProfile({
              authUid: authState.user.uid,
              name: savedProfile.name,
              playerId: savedProfile.playerId
            });
            setAuthState((current) => ({ ...current, needsProfile: false }));
          }}
        />
      )}

      {(screen === "setup" || screen === "lobby") && (
        <video
          className="lobby-background-video"
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          tabIndex="-1"
        >
          <source src="/videos/monopoly-background.mp4" type="video/mp4" />
        </video>
      )}

      {/* 1. SETUP / LANDING SCREEN */}
      {screen === "setup" && (
        <main className="screen form lobby-screen">
          <RoomSetup
            profile={profile}
            onOpenLookCustomizer={() => setIsLookModalOpen(true)}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
            onStartOffline={startOfflineGame}
            connectionStatus={connectionStatus}
            connectionError={connectionError}
            roomError={roomError}
            onClearRoomError={() => setRoomError("")}
            onOpenWhatsNew={() => setIsWhatsNewOpen(true)}
          />
        </main>
      )}

      {/* 2. LOBBY / WAITING SCREEN */}
      {screen === "lobby" && room && (
        <main className="screen form waiting-screen">
          <HeaderHUD
            inGame={true}
            roomCode={room.code}
            onLeave={leaveRoom}
            profile={profile}
            connectionStatus={connectionStatus}
            offline={room.offline}
            lobbyHeader={true}
          />
          {(room.offline ? connectionError : connectionError || connectionStatus !== "connected") && (
            <p className="mx-auto mt-2 w-full max-w-[420px] rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-center text-xs text-amber-200" role="status">
              {connectionError || "Connecting to the room…"}
            </p>
          )}

          <Lobby
            room={room}
            mySeat={mySeat}
            isHost={mySeat === 0}
            selectedState={selectedState}
            onChangeState={(st) => setSelectedState(st)}
            onStartMatch={startMatch}
            onAddBot={addBot}
            onKickPlayer={kickPlayer}
          />
        </main>
      )}

      {/* 3. ACTIVE GAMEPLAY SCREEN */}
      {screen === "game" && room && (
        <main className={`screen game-screen ${isMyTurn ? "myturn" : ""}`}>
          {/* Top HUD */}
          <div className="hudwrap w-full">
            <HeaderHUD
              inGame={true}
              roomCode={room.code}
              round={round}
              timeLeft={formatTime(timeRemaining)}
              onLeave={leaveRoom}
              connectionStatus={connectionStatus}
              offline={room.offline}
            />
          </div>
          {(room.offline ? connectionError : connectionError || connectionStatus !== "connected") && (
            <p className="game-connection-banner w-full rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-center text-xs text-amber-200" role="status">
              {connectionError || "Connecting to the room…"}
            </p>
          )}

          {/* Center 48-tile Board Area */}
          <GameBoard
            boardSpaces={boardSpaces}
            registerTileCenterGetter={registerTileCenterGetter}
            players={room.players.filter(Boolean)}
            properties={properties}
            room={room}
            selectedTile={selectedTileId}
            isTurnResolving={isTurnResolving || isActionModalActive}
            isMoving={isMoving}
            renderedPositions={visualPositions}
            activeHopState={activeHopState}
            festivals={festivals}
            onSelectTile={(id) => setSelectedTileId(id)}
            onOpenMarket={() => setIsMarketOpen(true)}
            onOpenChat={() => setIsChatOpen(true)}
            onOpenChance={() => {
              const card = {
                title: "Village Festival",
                desc: "Own a whole village set (Brown, Sky, or Pink) and hold a festival for 3× rent on all of it!",
                type: "festival"
              };
              addLog("You opened the Village Festival card.", { isHighlight: true });
              queueActionNotice({
                type: "chance",
                title: card.title,
                message: "Festival rules reminder.",
                card,
                seat: mySeat,
                onDismiss: () => applyChanceCard(mySeat, card, { logEvent: false })
              });
            }}
          />

          {/* Turn Dock */}
          <TurnDock
            isMyTurn={isMyTurn}
            turnPlayer={turnPlayer}
            myPlayer={myPlayer}
            players={room.players.filter(Boolean)}
            gameState={{ turnPhase, extraRolls }}
            isBotTurn={isBotTurn}
            botStatus={botStatus}
            dice={dice}
            isRolling={isRolling}
            isTurnResolving={isTurnResolving}
            isActionModalActive={isActionModalActive}
            isMoving={isMoving}
            onRollDice={rollDice}
            onEndTurn={endTurn}
            onOpenTrade={() => setIsTradeOpen(true)}
            onOpenBuild={() => setIsBuildOpen(true)}
            onOpenSell={() => setIsSellOpen(true)}
            onOpenMine={() => setIsMineOpen(true)}
            onPayJailBail={payJailBail}
          />

          {/* Live Activity Feed and Chat */}
          <div className="game-activity-row flex w-full min-w-0 flex-row items-center gap-2">
            <ActivityTicker logs={logs} />
          </div>
        </main>
      )}

      {/* MODALS */}

      <ActionModal
        notice={activeActionNotice}
        onDismiss={dismissActionNotice}
      />

      {/* Build Structures Modal */}
      <BuildModal
        isOpen={isBuildOpen}
        onClose={() => setIsBuildOpen(false)}
        boardSpaces={boardSpaces}
        properties={properties}
        mySeat={mySeat}
        playerCash={myPlayer?.cash || 0}
        onBuildHouse={buildHouse}
      />

      {/* Sell / Mortgage Assets Modal */}
      <SellModal
        isOpen={isSellOpen}
        onClose={() => setIsSellOpen(false)}
        boardSpaces={boardSpaces}
        properties={properties}
        mySeat={mySeat}
        onMortgage={mortgageProperty}
        onUnmortgage={unmortgageProperty}
        onSellProperty={sellProperty}
      />

      {/* Resource Mine Minigame Modal */}
      <MineModal
        isOpen={isMineOpen}
        onClose={() => setIsMineOpen(false)}
        playerCash={myPlayer?.cash || 0}
        mineLevel={mineLevel}
        onMineAction={mineAction}
      />

      {/* Avatar & Piece Customizer Modal */}
      {isLookModalOpen && (
        <AvatarCustomizerModal
          name={profile.name}
          userId={profile.playerId}
          initialPhoto={profile.photo}
          initialToken={profile.token}
          onSave={(photo, token) => updateProfile({ photo, token })}
          onClose={() => setIsLookModalOpen(false)}
        />
      )}

      {/* What's New Release Notes Modal */}
      {isWhatsNewOpen && (
        <WhatsNewModal onClose={() => setIsWhatsNewOpen(false)} />
      )}

      {/* Title Deed Property Card Modal */}
      {selectedSpace && (
        <PropertyCardModal
          space={selectedSpace}
          propertyState={selectedPropState}
          ownerPlayer={selectedOwner}
          mySeat={mySeat}
          boardSpaces={boardSpaces}
          properties={properties}
          isMyTurn={isMyTurn}
          canBuyNow={
            isMyTurn &&
            selectedSpace.price !== undefined &&
            !selectedPropState &&
            myPlayer?.cash >= selectedSpace.price
          }
          onBuy={() => buyProperty(mySeat, selectedSpace.id)}
          onBuildHouse={buildHouse}
          onMortgage={mortgageProperty}
          onUnmortgage={unmortgageProperty}
          onClose={() => setSelectedTileId(null)}
        />
      )}

      {/* Market Speculation Minigame Modal */}
      {isMarketOpen && (
        <MarketModal
          playerCash={myPlayer?.cash || 2000}
          onResolve={(amount) => {
            if (myPlayer) {
              const marketSpace = boardSpaces[myPlayer.position];
              const message = amount > 0
                ? `You gained ${formatRupee(amount)} from the Market.`
                : amount < 0
                ? `You lost ${formatRupee(Math.abs(amount))} in the Market.`
                : "The Market was flat; your stake was returned.";
              addLog(`${myPlayer.name} ${message}`, { isGood: amount > 0, isBad: amount < 0 });
              setIsMarketOpen(false);
              queueActionNotice({
                type: "market",
                title: amount > 0 ? "Market gain" : amount < 0 ? "Market loss" : "Market unchanged",
                message,
                amount,
                space: marketSpace,
                seat: mySeat
              });
            }
            if (amount !== 0 && myPlayer) {
              setRoom((prev) => {
                if (!prev) return prev;
                const next = [...prev.players];
                next[mySeat] = {
                  ...myPlayer,
                  cash: Math.max(0, myPlayer.cash + amount)
                };
                return { ...prev, players: next };
              });
            }
          }}
          onClose={() => setIsMarketOpen(false)}
        />
      )}

      {/* Trade Modal */}
      {isTradeOpen && (
        <TradeModal
          boardSpaces={boardSpaces}
          players={room?.players.filter(Boolean)}
          mySeat={mySeat}
          properties={properties}
          onProposeTrade={proposeTrade}
          onClose={() => setIsTradeOpen(false)}
        />
      )}

      {/* Chat Drawer */}
      {isChatOpen && (
        <ChatDrawer
          players={room?.players.filter(Boolean)}
          mySeat={mySeat}
          messages={messages}
          onSendMessage={sendMessage}
          onClose={() => setIsChatOpen(false)}
        />
      )}

      {/* Game Over Leaderboard Modal */}
      {isGameOver && (
        <GameOverModal
          players={room?.players.filter(Boolean)}
          onPlayAgain={() => {
            setIsGameOver(false);
            startMatch();
          }}
          onBackHome={() => {
            setIsGameOver(false);
            leaveRoom();
          }}
        />
      )}    </div>
  );
}

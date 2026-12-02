import { useCallback, useEffect, useRef, useState } from "react";

type Pose =
  | "idle-a"
  | "idle-b"
  | "idle-c"
  | "idle-d"
  | "kick-1"
  | "kick-2"
  | "kick-3"
  | "block"
  | "advance";

type SpriteFrame = {
  width: number;
  height: number;
  imageWidth: number;
  imageHeight: number;
  left: number;
  top: number;
};

const SPRITES: Record<Pose, SpriteFrame> = {
  "idle-a": { width: 114, height: 119, imageWidth: 1260, imageHeight: 841, left: -178, top: -38 },
  "idle-b": { width: 121, height: 131, imageWidth: 1246, imageHeight: 837, left: -185, top: -36 },
  "idle-c": { width: 118, height: 121, imageWidth: 1183, imageHeight: 789, left: -167, top: -33 },
  "idle-d": { width: 106, height: 123, imageWidth: 1143, imageHeight: 762, left: -168, top: -35 },
  "kick-1": { width: 112, height: 114, imageWidth: 1159, imageHeight: 773, left: -171, top: -309 },
  "kick-2": { width: 127, height: 112, imageWidth: 1104, imageHeight: 736, left: -253, top: -288 },
  "kick-3": { width: 112, height: 127, imageWidth: 1304, imageHeight: 867, left: -863, top: -349 },
  block: { width: 117, height: 137, imageWidth: 1262, imageHeight: 841, left: -949, top: -334 },
  advance: { width: 144, height: 98, imageWidth: 1299, imageHeight: 868, left: -176, top: -654 },
};

const idleFrames: Pose[] = ["idle-a", "idle-b", "idle-c", "idle-d"];

function Fighter({ pose, facing }: { pose: Pose; facing: 1 | -1 }) {
  const frame = SPRITES[pose];

  return (
    <div
      className="sprite-crop"
      style={{
        width: `${(frame.width / 152) * 100}%`,
        height: `${(frame.height / 137) * 100}%`,
        transform: `translateX(-50%) scaleX(${facing})`,
      }}
      aria-hidden="true"
    >
      <img
        src="/assets/2678a.png"
        alt=""
        draggable={false}
        style={{
          width: `${(frame.imageWidth / frame.width) * 100}%`,
          height: `${(frame.imageHeight / frame.height) * 100}%`,
          left: `${(frame.left / frame.width) * 100}%`,
          top: `${(frame.top / frame.height) * 100}%`,
        }}
      />
    </div>
  );
}

export default function App() {
  const [x, setX] = useState(27);
  const [jumping, setJumping] = useState(false);
  const [pose, setPose] = useState<Pose>("idle-a");
  const [facing, setFacing] = useState<1 | -1>(1);
  const [combo, setCombo] = useState(0);
  const [active, setActive] = useState(false);
  const [showHelp, setShowHelp] = useState(true);
  const idleIndex = useRef(0);
  const attackIndex = useRef(0);
  const actionTimer = useRef<number | null>(null);
  const jumpTimer = useRef<number | null>(null);

  const clearAction = useCallback(() => {
    if (actionTimer.current) window.clearTimeout(actionTimer.current);
  }, []);

  const performAction = useCallback(
    (nextPose: Pose, duration = 380) => {
      clearAction();
      setActive(true);
      setPose(nextPose);
      if (nextPose.startsWith("kick")) setCombo((value) => value + 1);
      actionTimer.current = window.setTimeout(() => {
        setActive(false);
        setPose("idle-a");
      }, duration);
    },
    [clearAction],
  );

  const move = useCallback(
    (direction: -1 | 1) => {
      setFacing(direction);
      setX((value) => Math.min(82, Math.max(7, value + direction * 3.5)));
      if (!active) performAction("advance", 190);
    },
    [active, performAction],
  );

  const jump = useCallback(() => {
    if (jumping) return;
    if (jumpTimer.current) window.clearTimeout(jumpTimer.current);
    setJumping(true);
    jumpTimer.current = window.setTimeout(() => setJumping(false), 650);
  }, [jumping]);

  const strike = useCallback(() => {
    const attacks: Pose[] = ["kick-1", "kick-2", "kick-3"];
    const nextAttack = attacks[attackIndex.current];
    attackIndex.current = (attackIndex.current + 1) % attacks.length;
    performAction(nextAttack, nextAttack === "kick-3" ? 460 : 380);
  }, [performAction]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!active) {
        idleIndex.current = (idleIndex.current + 1) % idleFrames.length;
        setPose(idleFrames[idleIndex.current]);
      }
    }, 200);
    return () => window.clearInterval(interval);
  }, [active]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["a", "d", "w", "j", "k", "l", "s", "arrowleft", "arrowright", "arrowup"].includes(key)) {
        event.preventDefault();
        setShowHelp(false);
      }
      if (key === "a" || key === "arrowleft") move(-1);
      if (key === "d" || key === "arrowright") move(1);
      if (key === "w" || key === "arrowup" || key === " ") jump();
      if (key === "j") strike();
      if (key === "k") performAction("kick-2");
      if (key === "l") performAction("kick-3", 460);
      if (key === "s") performAction("block", 550);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [jump, move, performAction, strike]);

  useEffect(
    () => () => {
      clearAction();
      if (jumpTimer.current) window.clearTimeout(jumpTimer.current);
    },
    [clearAction],
  );

  const command = (callback: () => void) => {
    setShowHelp(false);
    callback();
  };

  return (
    <main className="game-shell">
      <section className="game-stage" aria-label="Arena de luta na selva">
        <img className="jungle-background" src="/assets/26b84.png" alt="" draggable={false} />

        <header className="hud">
          <div className="fighter-name">
            <span className="hud-kicker">MESTRE</span>
            <strong>SHEN LONG</strong>
          </div>
          <div className="score-card" aria-live="polite">
            <span>COMBO</span>
            <strong>{String(combo).padStart(2, "0")}</strong>
          </div>
        </header>

        {showHelp && (
          <div className="help-card">
            <span>TREINO LIVRE</span>
            <strong>A / D para mover · W para saltar · J ou GOLPE para atacar</strong>
            <button type="button" onClick={() => setShowHelp(false)}>
              COMEÇAR
            </button>
          </div>
        )}

        <div
          className={`fighter-position${jumping ? " is-jumping" : ""}`}
          style={{ left: `${x}%` }}
        >
          <Fighter pose={pose} facing={facing} />
        </div>

        <div className="ground-haze" />
        <span className="control-tip">BLOQUEIO: S</span>
      </section>

      <nav className="mobile-controls" aria-label="Controles do jogo">
        <div className="control-group movement-controls">
          <button
            type="button"
            aria-label="Mover para a esquerda"
            onPointerDown={() => command(() => move(-1))}
          >
            A
          </button>
          <button type="button" aria-label="Pular" onPointerDown={() => command(jump)}>
            W
          </button>
          <button
            type="button"
            aria-label="Mover para a direita"
            onPointerDown={() => command(() => move(1))}
          >
            D
          </button>
        </div>
        <div className="control-group attack-controls">
          <button
            className="strike-button"
            type="button"
            aria-label="Dar golpe"
            onClick={() => command(strike)}
          >
            <span>GOLPE</span>
            <small>J</small>
          </button>
          <button
            className="block-button"
            type="button"
            aria-label="Defender"
            onClick={() => command(() => performAction("block", 550))}
          >
            <span>DEFESA</span>
            <small>S</small>
          </button>
        </div>
      </nav>
    </main>
  );
}

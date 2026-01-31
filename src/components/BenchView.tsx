import { Player } from "@/types/fantasy";
import { calculatePlayerPoints } from "@/lib/scoring";
import styles from "./PitchView.module.css";
import Image from "next/image";

type Props = {
  players: Player[];
};

export default function BenchView({ players }: Props) {
  return (
    <div className={styles.bench}>
      <div className={styles.benchTitle}>Bench</div>

      <div className={styles.benchRow}>
        {Array.from({ length: 4 }).map((_, i) => {
          const player = players[i];

          if (!player) {
            return (
              <div key={i} className={styles.benchSlot}>
                <Image
                  src="/player-placeholder.svg"
                  alt=""
                  width={42}
                  height={42}
                  className={styles.placeholderFigure}
                />
              </div>
            );
          }

          return (
            <div key={player.id} className={styles.benchCard}>
              <div>{player.name}</div>
              <div style={{ fontSize: "0.7rem", marginTop: "4px" }}>
                {calculatePlayerPoints(player)} pts
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

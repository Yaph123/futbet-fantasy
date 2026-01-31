import Link from "next/link";
import Image from "next/image";
import { Player } from "@/types/fantasy";
import { calculatePlayerPoints } from "@/lib/scoring";
import styles from "./PitchView.module.css";

type Props = {
  players: Player[];
  slots: number;
  top: string;
};

export default function PitchSlot({ players, slots, top }: Props) {
  return (
    <div className={styles.line} style={{ top }}>
      {Array.from({ length: slots }).map((_, i) => {
        const player = players[i];

        if (!player) {
          return (
            <Link
              key={i}
              href="/store"
              className={styles.slot}
              aria-label="Open player store"
            >
              <Image
                src="/player-placeholder.svg"
                alt=""
                width={42}
                height={42}
                className={styles.placeholderFigure}
              />
            </Link>
          );
        }

        return (
          <div key={player.id} className={styles.playerCard}>
            <div className={styles.playerName}>{player.name}</div>
            <div className={styles.playerPoints}>
              {calculatePlayerPoints(player)} pts
            </div>
          </div>
        );
      })}
    </div>
  );
}

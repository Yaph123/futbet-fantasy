"use client";

import { Player } from "@/types/fantasy";
import PitchSlot from "./PitchSlot";
import styles from "./PitchView.module.css";

type Props = {
  team: Player[];
};

export default function PitchView({ team }: Props) {
  // Pitch ALWAYS renders 11 slots
  const gk = team.filter(p => p.position === "GK").slice(0, 1);
  const defs = team.filter(p => p.position === "DEF").slice(0, 4);
  const mids = team.filter(p => p.position === "MID").slice(0, 4);
  const fwds = team.filter(p => p.position === "FWD").slice(0, 2);

  return (
    <div className={styles.pitch}>
      {/* Forwards at the top, keeper at the bottom */}
      <PitchSlot players={fwds} slots={2} top="6%" />
      <PitchSlot players={mids} slots={4} top="26%" />
      <PitchSlot players={defs} slots={4} top="52%" />
      <PitchSlot players={gk} slots={1} top="78%" />
    </div>
  );
}

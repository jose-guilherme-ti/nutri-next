"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { useVisitStore } from "@/store/visitStore";

type VisitCounterProps = {
  /** Se true, incrementa 1 visita ao montar */
  track?: boolean;
  /** Variante visual */
  variant?: "default" | "footer";
};

export default function VisitCounter({
  track = true,
  variant = "default",
}: VisitCounterProps) {
  const pathname = usePathname();
  const { total, loading, error, recordVisit, fetchTotal } = useVisitStore();

  useEffect(() => {
    if (track) {
      void recordVisit(pathname || "/");
    } else {
      void fetchTotal();
    }
  }, [track, pathname, recordVisit, fetchTotal]);

  if (error && total === 0) {
    return null; // silencioso se DB não estiver configurado
  }

  if (loading && total === 0) {
    console.log("VisitCounter loading...");
    return (
      <Skeleton
        variant="rounded"
        width={120}
        height={28}
        sx={{ borderRadius: 4 , bgcolor: '#cbdfd91c' }}
      />
    );
  }

  const label =
    total === 1 ? "1 acesso" : `${total.toLocaleString("pt-BR")} acessos`;

  if (variant === "footer") {
    return (
      <Chip
        icon={<VisibilityIcon />}
        label={label}
        size="small"
        sx={{
          bgcolor: "rgba(255,255,255,0.12)",
          color: "inherit",
          "& .MuiChip-icon": { color: "inherit" },
        }}
      />
    );
  }

  return (
    <Chip
      icon={<VisibilityIcon />}
      label={label}
      color="primary"
      variant="outlined"
      size="small"
    />
  );
}

import { create } from "zustand";

type VisitState = {
  total: number;
  loading: boolean;
  error: string | null;
  recorded: boolean;
  fetchTotal: () => Promise<void>;
  recordVisit: (path?: string) => Promise<void>;
};

export const useVisitStore = create<VisitState>((set, get) => ({
  total: 0,
  loading: false,
  error: null,
  recorded: false,

  fetchTotal: async () => {
    set({ loading: true, error: null });
    try {
      const res = await fetch("/api/visits", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao carregar visitas");
      set({ total: Number(data.total) || 0, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Erro desconhecido",
      });
    }
  },

  recordVisit: async (path = "/") => {
    // Evita contar 2x no mesmo carregamento (React Strict Mode / remount)
    if (get().recorded) return;
    set({ recorded: true, loading: true, error: null });

    try {
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao registrar visita");
      set({ total: Number(data.total) || 0, loading: false });
    } catch (err) {
      set({
        loading: false,
        recorded: false, // permite tentar de novo
        error: err instanceof Error ? err.message : "Erro desconhecido",
      });
    }
  },
}));

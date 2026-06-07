import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ScaleOption {
  label: string;   // e.g. "1:50"
  value: number;   // denominator — 1 drawing unit = value paper units
}

export const SCALE_OPTIONS: ScaleOption[] = [
  { label: "1:1",    value: 1    },
  { label: "1:5",    value: 5    },
  { label: "1:10",   value: 10   },
  { label: "1:20",   value: 20   },
  { label: "1:50",   value: 50   },
  { label: "1:100",  value: 100  },
  { label: "1:200",  value: 200  },
  { label: "1:500",  value: 500  },
  { label: "1:1000", value: 1000 },
];

interface SettingsState {
  scale: ScaleOption;
  setScale: (scale: ScaleOption) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      scale: SCALE_OPTIONS[0],
      setScale: (scale) => set({ scale }),
    }),
    { name: "drawcad:settings" }
  )
);

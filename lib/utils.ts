import { createCn } from "cn/config"

// The design's named radii and shadows (globals.css), so `rounded-composer` replaces a component's `rounded-lg` instead of losing to it.
export const cn = createCn({
  extend: {
    theme: {
      radius: ["canvas", "label", "bubble", "send", "composer"],
      shadow: ["border", "composer", "float", "hang", "label"],
    },
  },
})

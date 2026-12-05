---
"@quartz-community/obsidian-plugin-excalidraw": minor
---

`enableInteraction: false` works (#2), for embedded drawings and popover previews: they're shown as still images, without zoom buttons, and dragging, the mouse wheel and touch gestures no longer move them (touches scroll the page instead). Embedded notes and links stay in place and can be clicked. A drawing page can always be panned and zoomed, as it is the drawing. One embed can differ from the option with a word after `|`: `![[drawing.excalidraw|static]]` or `![[drawing.excalidraw|interactive]]`. Opening the drawing page's sidebar no longer pushes part of the drawing off the screen, and embedded notes and links follow the drawing when its size changes.

# Skeleton

The loading state, drawn in the exact layout of the content it stands in for.

**Provide:** nothing but the layout: compose blocks to match the real component's sizes and radii.

- Blocks are `surfaceLight` with a slow 1.2 s shimmer in `border`. With reduce motion, they are static.
- Keep the real containers (hero border, tile grid, list group), so nothing jumps when data arrives.
- No full-screen spinners. Buttons use their own inline spinner.

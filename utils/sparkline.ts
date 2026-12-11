export interface Point {
  x: number;
  y: number;
}

export interface SparklineGeometry {
  /** SVG path of the smoothed line. */
  line: string;
  /** The same line closed down to the baseline, for the gradient fill. */
  area: string;
  /** Last point of the line, where the end dot sits. */
  end: Point;
  /** True when there was no usable series: a flat placeholder, not data. */
  flat: boolean;
}

/** Fritsch-Carlson tangents: a monotone cubic never overshoots between samples, so a spike cannot invent a fake peak. O(n). */
function monotoneTangents(points: readonly Point[]): number[] {
  const n = points.length;
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const dx = points[i + 1].x - points[i].x;
    slopes.push(dx === 0 ? 0 : (points[i + 1].y - points[i].y) / dx);
  }
  const tangents: number[] = new Array<number>(n).fill(0);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i += 1) {
    tangents[i] = slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2;
  }
  for (let i = 0; i < n - 1; i += 1) {
    if (slopes[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const a = tangents[i] / slopes[i];
    const b = tangents[i + 1] / slopes[i];
    const magnitude = Math.hypot(a, b);
    if (magnitude > 3) {
      const scale = 3 / magnitude;
      tangents[i] = scale * a * slopes[i];
      tangents[i + 1] = scale * b * slopes[i];
    }
  }
  return tangents;
}

const fmt = (value: number): string => value.toFixed(2);

/**
 * Lays a series out in a width x height box. Fewer than two finite samples is no data: it lays out a flat line
 * low in the box and flags it, so the caller can draw it as a placeholder rather than as a chart.
 */
export function buildSparkline(
  series: readonly number[],
  width: number,
  height: number,
  padX = 2,
  padY = 3,
): SparklineGeometry {
  const clean = series.filter(Number.isFinite);
  const noData = clean.length < 2;
  const values = noData ? [0, 0] : clean;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min;
  const innerW = Math.max(width - padX * 2, 1);
  const innerH = Math.max(height - padY * 2, 1);

  const points: Point[] = values.map((value, i) => ({
    x: padX + (i / (values.length - 1)) * innerW,
    y: range === 0 ? (noData ? height * 0.7 : height / 2) : padY + innerH - ((value - min) / range) * innerH,
  }));

  const tangents = monotoneTangents(points);
  let line = `M${fmt(points[0].x)},${fmt(points[0].y)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const dx = (points[i + 1].x - points[i].x) / 3;
    line += ` C${fmt(points[i].x + dx)},${fmt(points[i].y + tangents[i] * dx)} ${fmt(points[i + 1].x - dx)},${fmt(
      points[i + 1].y - tangents[i + 1] * dx,
    )} ${fmt(points[i + 1].x)},${fmt(points[i + 1].y)}`;
  }

  const first = points[0];
  const end = points[points.length - 1];
  return {
    line,
    area: `${line} L${fmt(end.x)},${fmt(height)} L${fmt(first.x)},${fmt(height)} Z`,
    end,
    flat: noData,
  };
}

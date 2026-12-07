import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';

interface MiniChartProps {
  change24h?: number;
  data?: number[];
  seed?: string | number;
  width?: number;
  height?: number;
  color?: string;
  isPositive?: boolean;
}

export default React.memo(function MiniChart({
  change24h = 0,
  data,
  seed = 'COIN',
  width = 56,
  height = 24,
  color,
  isPositive,
}: MiniChartProps) {
  const up = isPositive !== undefined ? isPositive : change24h >= 0;
  const strokeColor = color || (up ? '#10B981' : '#EF4444');

  // Stable deterministic gradient ID
  const gradientId = useMemo(() => {
    const cleanSeed = String(seed).replace(/[^a-zA-Z0-9]/g, '');
    return `chart_grad_${cleanSeed}_${up ? 'up' : 'down'}`;
  }, [seed, up]);

  const points = useMemo(() => {
    if (data && data.length >= 2) return data;
    let seedNum = 0;
    const str = String(seed);
    for (let i = 0; i < str.length; i++) {
      seedNum += str.charCodeAt(i) * (i + 1);
    }
    const count = 7;
    const result: number[] = [];
    const base = 50;
    const trendStep = (up ? 20 : -20) / (count - 1);

    for (let i = 0; i < count; i++) {
      const wave = Math.sin(i * 1.5 + seedNum * 0.1) * 7 + Math.cos(i * 0.8 + seedNum * 0.2) * 3;
      result.push(base + trendStep * i + wave);
    }
    return result;
  }, [data, seed, up]);

  const { pathD, areaD } = useMemo(() => {
    if (points.length < 2) return { pathD: '', areaD: '' };
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;
    const padY = 3;
    const padX = 2;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    const coords = points.map((val, i) => ({
      x: padX + (i / (points.length - 1)) * innerW,
      y: padY + innerH - ((val - min) / range) * innerH,
    }));

    let p = `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const curr = coords[i];
      const midX = (prev.x + curr.x) / 2;
      const midY = (prev.y + curr.y) / 2;
      p += ` Q ${prev.x.toFixed(1)},${prev.y.toFixed(1)} ${midX.toFixed(1)},${midY.toFixed(1)}`;
    }
    const last = coords[coords.length - 1];
    p += ` L ${last.x.toFixed(1)},${last.y.toFixed(1)}`;

    const a = `${p} L ${last.x.toFixed(1)},${height} L ${coords[0].x.toFixed(1)},${height} Z`;

    return { pathD: p, areaD: a };
  }, [points, width, height]);

  return (
    <View style={[styles.container, { width, height }]}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={strokeColor} stopOpacity="0.28" />
            <Stop offset="1" stopColor={strokeColor} stopOpacity="0.0" />
          </LinearGradient>
        </Defs>
        {Boolean(areaD) && <Path d={areaD} fill={`url(#${gradientId})`} />}
        {Boolean(pathD) && (
          <Path
            d={pathD}
            fill="none"
            stroke={strokeColor}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});

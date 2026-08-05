import React from 'react';

export default function MohrsCircleSVG({ principal, inputs, unitLabel }) {
  if (!principal || !inputs) return null;

  const { C = 0, R = 0, sigma_1 = 0, sigma_2 = 0 } = principal;
  const { sx = 0, sy = 0, txy = 0 } = inputs;

  // Determine bounds including the origin (0,0)
  // We want to make sure the circle and the origin are visible.
  const padding = R * 0.4 || 10; // Add 40% of R as padding, or 10 if R is 0
  
  const minSigma = Math.min(0, sigma_2) - padding;
  const maxSigma = Math.max(0, sigma_1) + padding;
  const maxTau = R + padding;
  const minTau = -R - padding;

  const width = maxSigma - minSigma;
  const height = maxTau - minTau;

  // SVG uses Y-down coordinates. 
  // We map data to SVG by using viewBox directly, but we must invert Y for text or use a <g transform="scale(1, -1)">
  // Easiest is to manually map Y data to SVG Y: y_svg = -y_data
  const viewBoxMinX = isNaN(minSigma) ? -10 : minSigma;
  const viewBoxMinY = isNaN(-maxTau) ? -10 : -maxTau;
  const viewBoxWidth = isNaN(width) || width === 0 ? 20 : width;
  const viewBoxHeight = isNaN(height) || height === 0 ? 20 : height;

  // Helper to get Y coordinate
  const getY = (tau) => -tau;

  return (
    <svg 
      width="100%" 
      height="100%" 
      viewBox={`${viewBoxMinX} ${viewBoxMinY} ${viewBoxWidth} ${viewBoxHeight}`}
      preserveAspectRatio="xMidYMid meet"
      className="overflow-visible"
    >
      {/* Axes */}
      <line x1={viewBoxMinX} y1={0} x2={viewBoxMinX + viewBoxWidth} y2={0} stroke="#475569" strokeWidth={width * 0.005} />
      <line x1={0} y1={viewBoxMinY} x2={0} y2={viewBoxMinY + viewBoxHeight} stroke="#475569" strokeWidth={width * 0.005} />

      {/* Axis Labels (approximate positioning, scaled to viewBox) */}
      <text x={maxSigma - padding*0.5} y={-height * 0.02} fill="#94a3b8" fontSize={height * 0.04} textAnchor="end">σ</text>
      <text x={width * 0.02} y={-maxTau + padding*0.5} fill="#94a3b8" fontSize={height * 0.04} textAnchor="start">τ</text>

      {/* Origin */}
      <circle cx={0} cy={0} r={width * 0.01} fill="#94a3b8" />

      {/* Mohr's Circle */}
      {R > 0 && (
        <circle 
          cx={C} 
          cy={0} 
          r={R} 
          fill="rgba(52, 211, 153, 0.1)" 
          stroke="#34d399" 
          strokeWidth={width * 0.005} 
        />
      )}

      {/* Center C */}
      <circle cx={C} cy={0} r={width * 0.01} fill="#34d399" />
      <text x={C} y={height * 0.05} fill="#34d399" fontSize={height * 0.035} textAnchor="middle">
        C ({C.toFixed(1)})
      </text>

      {/* Principal Stresses (sigma_1, sigma_2) */}
      <circle cx={sigma_1} cy={0} r={width * 0.01} fill="#3b82f6" />
      <text x={sigma_1} y={height * 0.05} fill="#3b82f6" fontSize={height * 0.035} textAnchor="middle">
        σ1
      </text>
      
      <circle cx={sigma_2} cy={0} r={width * 0.01} fill="#3b82f6" />
      <text x={sigma_2} y={height * 0.05} fill="#3b82f6" fontSize={height * 0.035} textAnchor="middle">
        σ2
      </text>

      {/* In-Plane Max Shear (Top and Bottom of circle) */}
      <circle cx={C} cy={getY(R)} r={width * 0.01} fill="#f59e0b" />
      <text x={C} y={getY(R) - height * 0.02} fill="#f59e0b" fontSize={height * 0.035} textAnchor="middle">
        R ({R.toFixed(1)})
      </text>

      {/* Original Stress State (sx, txy) and (sy, -txy) */}
      {/* 
        In standard Mohr's circle for a 2D state, the points are (sigma_x, -tau_xy) and (sigma_y, tau_xy)
        Wait, convention: plotting tau clockwise down vs up. Let's just plot (sx, txy) and (sy, -txy).
      */}
      <line x1={sx} y1={getY(txy)} x2={sy} y2={getY(-txy)} stroke="#94a3b8" strokeWidth={width * 0.003} strokeDasharray={`${width*0.01},${width*0.01}`} />
      
      <circle cx={sx} cy={getY(txy)} r={width * 0.008} fill="#f87171" />
      <text x={sx} y={getY(txy) - height * 0.02} fill="#f87171" fontSize={height * 0.03} textAnchor="middle">
        (σx, τxy)
      </text>

      <circle cx={sy} cy={getY(-txy)} r={width * 0.008} fill="#f87171" />
      <text x={sy} y={getY(-txy) + height * 0.04} fill="#f87171" fontSize={height * 0.03} textAnchor="middle">
        (σy, -τxy)
      </text>

    </svg>
  );
}

'use client'

import type { BodyPlace, BodyRegion, BodySegment, BodyView } from '@/lib/ink-data'

type Props = {
  view: BodyView
  regions: BodyRegion[]
  selected: BodyRegion
  onSelect: (place: BodyPlace) => void
}

type Limb = { segment: BodySegment; x1: number; y1: number; x2: number; y2: number; width: number }

const limbs: Limb[] = [
  { segment: 'upperArmL', x1: 60, y1: 90, x2: 46, y2: 164, width: 16 },
  { segment: 'upperArmR', x1: 140, y1: 90, x2: 154, y2: 164, width: 16 },
  { segment: 'forearmL', x1: 46, y1: 176, x2: 37, y2: 244, width: 14 },
  { segment: 'forearmR', x1: 154, y1: 176, x2: 163, y2: 244, width: 14 },
  { segment: 'thighL', x1: 86, y1: 250, x2: 82, y2: 324, width: 24 },
  { segment: 'thighR', x1: 114, y1: 250, x2: 118, y2: 324, width: 24 },
  { segment: 'shinL', x1: 82, y1: 346, x2: 80, y2: 420, width: 17 },
  { segment: 'shinR', x1: 118, y1: 346, x2: 120, y2: 420, width: 17 },
]

const joints: { segment: BodySegment; cx: number; cy: number; r: number }[] = [
  { segment: 'shoulderL', cx: 60, cy: 86, r: 13 },
  { segment: 'shoulderR', cx: 140, cy: 86, r: 13 },
  { segment: 'elbowL', cx: 46, cy: 170, r: 9 },
  { segment: 'elbowR', cx: 154, cy: 170, r: 9 },
  { segment: 'kneeL', cx: 82, cy: 335, r: 12 },
  { segment: 'kneeR', cx: 118, cy: 335, r: 12 },
]

const ellipses: { segment: BodySegment; cx: number; cy: number; rx: number; ry: number }[] = [
  { segment: 'head', cx: 100, cy: 36, rx: 20, ry: 25 },
  { segment: 'handL', cx: 35, cy: 262, rx: 9, ry: 14 },
  { segment: 'handR', cx: 165, cy: 262, rx: 9, ry: 14 },
  { segment: 'footL', cx: 76, cy: 433, rx: 13, ry: 7 },
  { segment: 'footR', cx: 124, cy: 433, rx: 13, ry: 7 },
]

const blocks: { segment: BodySegment; x: number; y: number; width: number; height: number; rx: number }[] = [
  { segment: 'neck', x: 92, y: 58, width: 16, height: 18, rx: 5 },
  { segment: 'chest', x: 68, y: 76, width: 64, height: 86, rx: 18 },
  { segment: 'abdomen', x: 74, y: 160, width: 52, height: 56, rx: 12 },
  { segment: 'pelvis', x: 72, y: 214, width: 56, height: 36, rx: 14 },
]

export function BodyMap({ view, regions, selected, onSelect }: Props) {
  const visible = regions.filter((region) => region.view === view)
  const activeSegment = selected.view === view ? selected.segment : undefined

  const selectSegment = (segment: BodySegment) => {
    const region = visible.find((item) => item.segment === segment)
    if (region) onSelect(region.label)
  }

  const tone = (segment: BodySegment) =>
    segment === activeSegment ? 'fill-primary-fixed stroke-primary' : 'fill-surface-container-high stroke-outline-variant'

  const sideLeft = view === 'frente' ? 'D' : 'E'
  const sideRight = view === 'frente' ? 'E' : 'D'

  return (
    <div className="relative mx-auto aspect-[200/460] w-full max-w-60">
      <svg viewBox="0 0 200 460" className="size-full" aria-hidden="true">
        {view === 'costas' && <line x1="100" y1="80" x2="100" y2="212" className="stroke-outline-variant" strokeWidth="1.5" strokeDasharray="3 4" />}
        {limbs.map((limb) => (
          <g key={limb.segment} onClick={() => selectSegment(limb.segment)} className="cursor-pointer">
            <line
              x1={limb.x1}
              y1={limb.y1}
              x2={limb.x2}
              y2={limb.y2}
              strokeWidth={limb.width + 3}
              strokeLinecap="round"
              className={limb.segment === activeSegment ? 'stroke-primary' : 'stroke-outline-variant'}
            />
            <line
              x1={limb.x1}
              y1={limb.y1}
              x2={limb.x2}
              y2={limb.y2}
              strokeWidth={limb.width}
              strokeLinecap="round"
              className={limb.segment === activeSegment ? 'stroke-primary-fixed' : 'stroke-surface-container-high'}
            />
          </g>
        ))}
        {blocks.map((block) => (
          <rect
            key={block.segment}
            {...block}
            ry={block.rx}
            strokeWidth="1.5"
            onClick={() => selectSegment(block.segment)}
            className={`cursor-pointer transition-colors ${tone(block.segment)}`}
          />
        ))}
        {ellipses.map((shape) => (
          <ellipse
            key={shape.segment}
            {...shape}
            strokeWidth="1.5"
            onClick={() => selectSegment(shape.segment)}
            className={`cursor-pointer transition-colors ${tone(shape.segment)}`}
          />
        ))}
        {joints.map((joint) => (
          <circle
            key={joint.segment}
            {...joint}
            strokeWidth="1.5"
            onClick={() => selectSegment(joint.segment)}
            className={`cursor-pointer transition-colors ${tone(joint.segment)}`}
          />
        ))}
        {view === 'frente' && <path d="M92 40 Q100 46 108 40" fill="none" strokeWidth="1.5" className="stroke-outline" />}
        <text x="8" y="452" className="fill-outline font-mono text-xs">{sideLeft}</text>
        <text x="184" y="452" className="fill-outline font-mono text-xs">{sideRight}</text>
      </svg>

      {visible.map((region) => {
        const isActive = region.label === selected.label
        return (
          <button
            key={region.label}
            type="button"
            onClick={() => onSelect(region.label)}
            aria-label={region.label}
            aria-pressed={isActive}
            title={region.label}
            style={{ left: `${(region.x / 200) * 100}%`, top: `${(region.y / 460) * 100}%` }}
            className="group absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-primary"
          >
            {isActive && <span className="absolute inset-0 animate-ping rounded-full bg-primary-container/40" aria-hidden="true" />}
            <span
              className={`relative rounded-full border-2 transition-all ${
                isActive
                  ? 'size-4 border-surface-container-lowest bg-primary-container shadow-md ring-2 ring-primary'
                  : 'size-3 border-outline bg-surface-container-lowest group-hover:size-3.5 group-hover:border-primary'
              }`}
              aria-hidden="true"
            />
          </button>
        )
      })}
    </div>
  )
}

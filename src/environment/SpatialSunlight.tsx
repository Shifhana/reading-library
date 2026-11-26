import type { TimeName } from './atmosphere'

// Generated with the existing solar geometry and foliage sampling. Keeping these
// masks as assets avoids millions of synchronous ray tests during React render.
const masks = import.meta.glob<string>('../assets/sunlight/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
})

export function SpatialSunlight({ time }: { time: TimeName }) {
  if (time === 'night') return null
  return <g mask="url(#sun-receivers)">
    <defs><filter id="solar-sampling-softness"><feGaussianBlur stdDeviation={time === 'evening' ? 1.4 : .65} /></filter><clipPath id="sun-ledge"><path d="M1345 417 L1382 378 L2019 636 V678Z" /></clipPath></defs>
    {(['wall', 'floor', 'ledge'] as const).flatMap(surface => [false, true].map(shadow =>
      <image filter="url(#solar-sampling-softness)" style={{ mixBlendMode: shadow ? 'multiply' : 'screen' }}
        key={surface + '-' + shadow} href={masks['../assets/sunlight/' + time + '-' + surface + '-' + shadow + '.png']}
        width="2019" height="848" preserveAspectRatio="none" clipPath={'url(#sun-' + surface + ')'} />
    ))}
  </g>
}

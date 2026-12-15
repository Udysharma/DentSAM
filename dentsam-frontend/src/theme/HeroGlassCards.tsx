/**
 * Decorative sample UI read-outs that sit beside the hero text.
 * Purely illustrative preview telemetry (aria-hidden, non-clinical).
 */
export default function HeroGlassCards() {
  return (
    <div className="hero-glass-wrap" aria-hidden="true" data-decorative="sample-ui">
      <div className="hero-glass hero-glass--a">
        <em className="hero-glass__sample">Sample UI</em>
        <span>Detection</span>
        <strong>Cavity Found</strong>
        <i><b style={{ width: '97%' }} /></i>
      </div>
      <div className="hero-glass hero-glass--b">
        <em className="hero-glass__sample">Sample UI</em>
        <span>Confidence</span>
        <strong>97.4%</strong>
        <i><b style={{ width: '97%' }} /></i>
      </div>
      <div className="hero-glass hero-glass--c">
        <em className="hero-glass__sample">Sample UI</em>
        <span>Scan time</span>
        <strong>&lt; 5 sec</strong>
      </div>
    </div>
  );
}

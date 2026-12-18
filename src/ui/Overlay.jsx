import { useState } from 'react'
import { useValley } from '../store'
import { setAmbience } from '../audio/ambience'

const Icon = {
  soundOn: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" /></svg>,
  soundOff: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M17 9.5l5 5M22 9.5l-5 5" fill="none" /></svg>,
  full: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" /></svg>,
  bouquet: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c-2.4-2-2-5.4 0-5.4s2.4 3.4 0 5.4zm0 0c-.4-3.1 2.3-5.1 3.8-4s.4 4-3.8 4zm0 0c2.5-1.8 5.5-.2 5 1.7s-3.7 2-5-1.7zm0 0c2.3 2.1 1.4 5.4-.6 5.2s-2.1-3.6.6-5.2zm0 0c-2.7 1.6-5.5-.3-4.8-2.1s3.8-1.7 4.8 2.1z" /><circle cx="12" cy="12" r="1.1" /><path d="M12 16v5m0-2c-1.1-1.5-2.5-1.8-3.5-1.7m3.5.2c1.1-1.5 2.5-1.8 3.5-1.7" fill="none" /></svg>,
  teaParty: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" fill="none" /><circle cx="12" cy="12" r="1.5" /></svg>,
}

export default function Overlay() {
  const {
    started, scrolled, focus, sound, collected, collectedIds, teasBrewed,
    pickFlower, brewTea, set,
    atTeaParty, drankTeaAtParty, attendTeaParty, drinkTeaAtParty
  } = useValley()
  const [bouquetOpen, setBouquetOpen] = useState(false)
  const alreadyPicked = focus && collectedIds.has(focus.id)
  const toggleSound = () => { setAmbience(!sound); set({ sound: !sound }) }
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())

  // Show "Attend Tea Party" when 2+ teas brewed and not yet at party
  const canAttendTeaParty = teasBrewed >= 2 && !atTeaParty && !drankTeaAtParty

  return (
    <div className="ui">
      <header className="bar">
        <span className="brand">Where flowers dream<small>Step into a world that blooms with life</small></span>
        <nav>
          <button className="pill bouquet-toggle" onClick={() => setBouquetOpen((open) => !open)} aria-pressed={bouquetOpen} aria-label={`Your bouquet: ${collected.length} flowers`} title="Your bouquet">
            {Icon.bouquet}<span className="bouquet-count">{collected.length}</span>
          </button>
          <button className="pill" onClick={toggleSound} aria-pressed={sound} title="Nature sounds">
            {sound ? Icon.soundOn : Icon.soundOff}<span>{sound ? 'Sound on' : 'Sound off'}</span>
          </button>
          <button className="pill icon" onClick={toggleFull} aria-label="Fullscreen" title="Fullscreen">{Icon.full}</button>
        </nav>
      </header>

      {bouquetOpen && (
        <section className="bouquet-card" aria-label="Your gathered flowers">
          <div className="bouquet-heading">
            <strong>Your gathered blooms</strong>
            <button className="bouquet-close" onClick={() => setBouquetOpen(false)} aria-label="Close bouquet">×</button>
          </div>
          <p>{collected.length} bloom{collected.length === 1 ? '' : 's'} in your basket</p>
          {collected.length > 0 ? (
            <ul>{collected.map((flower) => <li key={flower.id}>{flower.name}</li>)}</ul>
          ) : <p className="bouquet-empty">Find a flower on the path and pick it to begin.</p>}
          <button className="pill brew-button" onClick={brewTea} disabled={collected.length < 3}>
            {collected.length >= 3 ? 'Brew wildflower tea' : `Gather ${3 - collected.length} more`}
          </button>
          {teasBrewed > 0 && <p className="tea-status" role="status">You brewed {teasBrewed} little cup{teasBrewed === 1 ? '' : 's'} of garden tea.</p>}

          {/* Attend Tea Party button */}
          {canAttendTeaParty && (
            <button className="pill tea-party-button" onClick={attendTeaParty} style={{ marginTop: '12px', background: 'linear-gradient(135deg, #3a2a4a 0%, #2a1a3a 100%)', borderColor: '#8a6a9a' }}>
              {Icon.teaParty}<span>Attend Tea Party</span>
            </button>
          )}

          {atTeaParty && !drankTeaAtParty && (
            <p className="tea-party-status" style={{ marginTop: '12px', color: '#d8c8e8', fontStyle: 'italic' }}>
              You are at Havva's tea party. Click the tea cup to drink.
            </p>
          )}

          {drankTeaAtParty && (
            <p className="space-transition-status" style={{ marginTop: '12px', color: '#a8c8e8', fontStyle: 'italic' }}>
              The stars are calling... ✨
            </p>
          )}
        </section>
      )}

      {/* Floating "Attend Tea Party" button when bouquet is closed but available */}
      {canAttendTeaParty && !bouquetOpen && (
        <div className="floating-tea-party-btn" onClick={attendTeaParty} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && attendTeaParty()}>
          {Icon.teaParty}<span>Attend Tea Party</span>
        </div>
      )}

      <div className={`scroll-hint ${started && scrolled < 0.02 && !focus ? 'on' : ''}`}>
        <span className="track"><span className="dot" /></span>
        <span>Scroll to wander · tap a flower</span>
      </div>

      <div className="journey" aria-hidden="true"><span style={{ transform: `scaleY(${scrolled})` }} /></div>

      <div className={`focus-card ${focus ? 'on' : ''}`}>
        {focus && (
          <>
            <strong>{focus.name}</strong>
            <em>{focus.latin}</em>
            <div className="focus-actions">
              <button className="pill" onClick={() => pickFlower(focus)} disabled={alreadyPicked}>
                {alreadyPicked ? 'Already gathered' : 'Pick this flower'}
              </button>
              <button className="pill" onClick={() => set({ focus: null })}>Return to the path</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

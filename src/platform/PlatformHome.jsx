import './platform.css';

export default function PlatformHome() {
  return (
    <main className="platform">
      <header className="platform-header">
        <a className="platform-brand" href="/">
          <img src="/images/platform-icon.png" alt="" width="36" height="36" />
          Fire Flipper
        </a>
        <nav aria-label="Games">
          <a href="/city">City</a>
          <a href="/journey">Journey</a>
        </nav>
      </header>
      <section className="platform-hero" aria-labelledby="city-title">
        <img src="/images/platform-city.webp" alt="Sunset on the road to Beacon Gate in Fire Flipper City"
          width="1200" height="686" fetchPriority="high" />
        <div className="platform-hero-content">
          <h1 id="city-title">Fire Flipper<br />City</h1>
          <p>Explore the streets below the Celestial City. Take the wheel, cruise through Lantern Market, or run a courier delivery from Ember Garage.</p>
          <a className="platform-play" href="/city">Play Fire Flipper City <span aria-hidden="true">→</span></a>
        </div>
      </section>
      <section className="platform-journey" aria-labelledby="journey-title">
        <img src="/images/platform-journey.webp" alt="" width="320" height="150" loading="lazy" />
        <div>
          <h2 id="journey-title">Journey to the Celestial City</h2>
          <p>Fly or run through five worlds, chase your best score, or watch Auto play.</p>
        </div>
        <a className="platform-play platform-play--quiet" href="/journey">Play Journey <span aria-hidden="true">→</span></a>
      </section>
    </main>
  );
}

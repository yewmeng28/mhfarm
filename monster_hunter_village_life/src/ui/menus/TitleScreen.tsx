import { useState } from 'react';
import logo from '../../assets/sprites/logo.png';
import { SUBTITLE, TITLE } from '../../content/branding';
import { pickGuests } from './guests';

export function TitleHeading() {
  return (
    <h1>
      <img src={logo} alt={TITLE} />
      <span className="subtitle">{SUBTITLE}</span>
    </h1>
  );
}

/** Decoration only: different visitors each time the menu opens. */
export function TitleGuests() {
  const [guests] = useState(() => pickGuests(Math.random));
  return (
    <div className="guests" aria-hidden="true">
      {guests.map((guest) => (
        <span key={guest.name} className="guest" style={{ backgroundImage: `url(${guest.sheet})` }} />
      ))}
    </div>
  );
}

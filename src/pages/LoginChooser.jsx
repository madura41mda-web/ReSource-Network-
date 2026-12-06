import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../ui';

export default function LoginChooser() {
  return (
    <div className="max-w-3xl mx-auto px-4 pt-28 pb-16">
      <h1 className="font-display text-4xl mb-6">Log in</h1>
      <div className="grid sm:grid-cols-3 gap-5">
        <Link to="/login/giver"><Card className="p-6 h-full"><div className="font-display text-2xl text-pop">I give surplus</div><p className="text-sm text-bone-muted mt-2">Restaurants and caterers.</p></Card></Link>
        <Link to="/login/org"><Card className="p-6 h-full"><div className="font-display text-2xl text-sky">I receive surplus</div><p className="text-sm text-bone-muted mt-2">Shelters, orphanages and donation centres.</p></Card></Link>
        <Link to="/login/collector"><Card className="p-6 h-full"><div className="font-display text-2xl text-coral">I deliver surplus</div><p className="text-sm text-bone-muted mt-2">Collectors, drivers and volunteers.</p></Card></Link>
      </div>
    </div>
  );
}

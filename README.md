# Catch or Crash
Falling-object reaction arcade. React Native (Expo, TypeScript), offline, no backend.
Drag to slide the basket; catch coins and gems, dodge bombs, grab shields. 3 lives, combo multiplier (up to x5), bonus waves with no bombs, daily seeded challenge.

    npm install && npm test && npx tsc --noEmit && npx expo start --android

Fairness (tested): every row has a good item and never all bombs; rows are spaced >= the time needed to cross the screen; bonus waves have no bombs; a rule-following bot survives 90s without losing a life.
`design/` holds icons and Play Store assets. Release checklist: EAS AAB build, verify current Play policies/target API, privacy policy + Data safety, real device screenshots, internal testing first.

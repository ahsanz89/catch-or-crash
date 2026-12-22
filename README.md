# Blue Plate Drop

Gus the walrus runs a diner where the food drops from the awning. Slide his plate, catch what the ticket asks for in order, and a real dish piles up in front of you. Catch a rubber duck and you can flick it off, or serve a Quacking cheeseburger and make the whole diner laugh. For all ages, offline, with no ads or account.

Game 3 of 20; the original brief calls it "Catch or Crash". Built with React Native (Expo SDK 58) and TypeScript.

## What makes it different
- **Order matters.** The ticket is a recipe, read left to right. A top bun is wrong until the burger is ready for it, so you read ahead while you catch.
- **You build the dish.** Every catch stays on the plate where you can see it. Gus sinks behind the counter as it grows.
- **Mistakes can be undone, or enjoyed.** Tap to toss the top mistake off. Leave it on and the plate goes out silly, which costs a giggle but earns a page in the cookbook: 12 dishes and 96 silly versions.
- **Always possible.** Every shift tested can be cleared at about half the plate's top speed.

## Rules
| | |
|---|---|
| Input | Slide a finger anywhere to move the plate; a quick tap tosses off a mistake (right food just does a flip) |
| Scoring | 10 per right catch, 5 more if dead centre, times a streak multiplier (one step every 5 catches, up to ×5); 100 for a perfect plate, 50 for a tidy one, up to 60 for speed, 20 for a silly one |
| Stars | 1 served as ordered, 2 nothing wrong and nothing missed, 3 also with 45% of the bell left |
| Bell | The bar on the ticket. When it runs out the plate goes as it is |
| Giggles | One for each silly plate. Three end the shift. Three perfect plates in a row settle one |
| Lid | Blocks the next mistake |
| Cherry shower | Every fourth plate: nothing wrong falls, and each cherry is money for new plates |
| End | Three giggles, or 50 plates |
| Easy | Six orders, always finishes; slower, no bell, at most one odd thing per row, the next item glows; up to 2 stars |

States: `ready → playing ⇄ paused → over | done`; inside `playing`, `cook → serve → (wave) → cook`.

## Run it
```bash
npm install
npm run check          # types, lint and tests
npx expo run:android   # needs Android Studio, or use a development build
```

## Structure
- `src/engine` – pure rules: `menu` (food, dishes, silly names), `config` (tuning and difficulty), `game`, `meta` (goals, plates, cookbook, payouts)
- `src/game/GameView.tsx` – draws and runs the kitchen on the UI thread
- `src/ui/art.json` – every drawing as plain shapes, shared by the app and the icon script
- `src/app` – screens (Expo Router); `src/ui`, `src/state`, `src/storage`, `src/audio` – design kit, app state, saving, sound
- `scripts` – generate every sound and icon in the project

Engine functions are worklets: helpers must be defined above the functions that call them.

**Adding a dish:** add it to `DISHES` in `src/engine/menu.ts`. New ingredients also need a drawing in `art.json`, a name and a thickness. The tests check the rest.

## Android release
```bash
npx eas-cli@latest build -p android --profile preview      # APK to install and try
npx eas-cli@latest build -p android --profile production   # signed AAB for Google Play
```
EAS keeps the signing key; never commit a keystore. See `docs/RELEASE.md`.

## Licences
Code: no licence chosen yet; that is the owner's decision. Art, music and sounds are original to this project. Fonts: Shrikhand and Figtree (SIL Open Font License).

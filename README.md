# The Trust Protocol

An interactive cybersecurity-awareness game about AI voice scams, deepfakes and digital trust, inspired by [Neural Defend](https://neuraldefend.com/).

Designed and built by **Vansh**. A concept project, not an official Neural Defend product.

## Game modes
- **Call Rush (arcade):** run around a pixel town (WASD/arrows), take ringing calls (Space), block scams (J/K), dodge voice-clone ghosts, grab NeuroCall shields.
- **Banking Trust Simulator:** a branching bank-impersonation call, plus a *Replay with NeuroCall* protected run.
- **Trust Arena:** 11 story calls (family emergency, CEO fraud, digital arrest, fake KBC lottery, celebrity clones…), a 30-second test, a daily challenge, and Replay & Learn.
- **Voice Reality:** a real human recording vs an AI voice, blind A/B test.
- **Voice Studio:** record or upload your own voice for any caller line.
- **Digital Forensics, Visual Reality, Reality Observatory, Neuro Power-ups, Dashboard, Leaderboard, Finale.**

## Run locally
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # single-file build in dist/index.html
```

## Play without building
Open `docs/index.html` in a browser. To host it free: **GitHub → Settings → Pages → Deploy from branch → `main` / `/docs`**.

## Tech
React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide, Web Audio API, Canvas 2D. Builds to one HTML file via `vite-plugin-singlefile`.

## Credits and licences
- Human voice clips: [LJ Speech Dataset](https://keithito.com/LJ-Speech-Dataset/), public domain (LibriVox readings by Linda Johnson).
- AI caller voices: generated with [Kokoro-82M](https://github.com/hexgrad/kokoro) (Apache-2.0).
- Statistics: FBI IC3 2024 Internet Crime Report; McAfee "Beware the Artificial Impostor" (2023).
- Neural Defend product information is summarised from neuraldefend.com (Dec 2026).
- All scenarios, people, banks and case files are fictional. Simulated detections are labelled in-game.

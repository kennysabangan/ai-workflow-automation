# FlowZap: AI Workflow Automation

A Zapier-style automation app where a business owner can build a Zap, press **Test Zap** and watch every step run in plain English.

**Live demo: [kenneth-ai-workflow.vercel.app](https://kenneth-ai-workflow.vercel.app)**

![The Zap Editor after a finished test](docs/screenshot-desktop.jpg)

## Features

- **Home:** your Zaps, tasks automated, time saved, and one-click templates.
- **Zap Editor:** a vertical stack of steps on a dotted canvas. Add, duplicate, turn off or delete any step.
- **Setup, Configure and Test:** every step has the same three tabs. Values from earlier steps drop into messages as small pills.
- **Test Zap:** steps run top to bottom, each with a one-line result. Change the sample lead and every result changes with it.
- **Four ready-made Zaps:** lead follow-up, invoice to accounting, support replies and client onboarding, plus four more templates.
- **Zap runs:** a searchable history with one sentence per step.
- **Share links:** the link carries the whole Zap, so anyone who opens it gets their own copy.
- **Works on phones:** the step panel becomes a bottom sheet you can drag closed.
- **Accessible:** keyboard support throughout, and animations respect the reduced motion setting.

| Home | Step settings |
| --- | --- |
| ![Home](docs/screenshot-home.jpg) | ![A Slack step being configured](docs/screenshot-editor.jpg) |

<p align="center">
  <img src="docs/screenshot-mobile.jpg" alt="The Zap Editor on a phone" width="300">
</p>

## What is real

The editor, the data passed between steps, the results and the run history all work, and run in your browser. The connected apps do not: no email, bill or message is ever sent. The AI steps use fixed rules, so the same sample always gives the same answer. Changes reset when you reload the page. All people and companies are fictional.

## Screen map

Every screen and state, with desktop and mobile screenshots, is in [docs/SCREEN_MAP.md](docs/SCREEN_MAP.md).

## Tech stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Motion, Lucide icons and Inter.

```
lib/zaps/apps.ts       App catalogue: every trigger, action, field and result
lib/zaps/engine.ts     Runs a Zap, passes data between steps, builds share links
lib/zaps/seed.ts       Templates, sample Zaps and run history
components/editor/     Canvas, step panel, app picker and message field
components/views/      Home, Zaps, Zap runs, Templates and Apps
```

The API routes in `app/api` are from an earlier version of this project. The app does not use them.

## Run it locally

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. No keys are needed.

## Credits

Built by [Kenneth Sabangan](https://github.com/kennysabangan), ScaleSolving LLC. Contact: [hello@scalesolving.com](mailto:hello@scalesolving.com)

This is an independent portfolio project. It is not affiliated with Zapier. App logos belong to their owners; most glyphs come from [Simple Icons](https://simpleicons.org).

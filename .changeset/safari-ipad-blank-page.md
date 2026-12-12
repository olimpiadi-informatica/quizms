---
"@olinfo/quizms": patch
---

Fix blank-page crash on iPadOS/Safari caused by `Buffer` usage in `hash()`, lower minimum supported Safari version to 16.4, handle iOS/iPadOS WebKit third-party browsers in `BrowserCheck`, disable fullscreen enforcement on iOS/iPadOS devices (including desktop-mode touch iPads) and when `document.fullscreenEnabled` is `false`, and wrap startup in a top-level `ErrorBoundary`.

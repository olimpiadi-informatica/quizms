---
"@olinfo/quizms": patch
---

Fix blank-page crash on iPadOS/Safari caused by `Buffer` usage in `hash()`, lower minimum supported Safari version to 16.4, handle iOS/iPadOS WebKit third-party browsers in `BrowserCheck`, and wrap startup in a top-level `ErrorBoundary`.

---
title: "Passerby – Random Video Chat in Rust"
link: "https://saklani.dev/passerby.mp4"
tech: ["Rust", "mio", "WebRTC", "WebSockets", "Axum", "coturn", "Docker", "Caddy"]
image: "./passerby.png"
imageLight: "./passerby-light.png"
imageAlt: "Two discs made of dots, one cream and one red, crossing paths"
---

Omegle-style one-to-one video and text chat: one click, one stranger, no account. The server is a single Rust binary with no database, using one event loop per core, my own WebSocket framing, and a matchmaker indexed by interest. In laptop load tests with simulated text chats, two CPU cores held 300,000 people at once with nobody dropped, a typical match under 1 ms, and about 130 MB of server memory. Video goes directly between browsers over WebRTC, with a relay for strict networks.

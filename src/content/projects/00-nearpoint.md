---
title: "Nearpoint – Vector Database in Rust"
link: "https://github.com/devang47/Nearpoint-DB"
tech: ["Rust", "HNSW", "IVF-PQ", "SIMD-NEON", "WAL", "Roaring-Bitmaps", "Axum"]
image: "./nearpoint.png"
imageLight: "./nearpoint-light.png"
imageAlt: "A search path hopping through rings of dots to the nearest point"
---

A vector database built from scratch in Rust. Searches 100M vectors at 0.977 recall in 93 ms p99, on under 10 GB of RAM. Survived 1,000 crash tests without losing a write.

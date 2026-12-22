---
title: "Nearpoint – Vector Database in Rust"
link: "https://github.com/devang47/Nearpoint-DB"
tech: ["Rust", "HNSW", "IVF-PQ", "SIMD-NEON", "WAL", "Roaring-Bitmaps", "Axum"]
image: "./nearpoint.png"
imageLight: "./nearpoint-light.png"
imageAlt: "A search path hopping through rings of dots to the nearest point"
---

Single-node vector database built from scratch in Rust, with no vector-search crates. I wrote HNSW, IVF-PQ, k-means, and NEON SIMD distance kernels (4.4× faster than scalar), reaching 0.977 recall@10 at 93 ms p99 on 100M vectors in under 10 GB of RAM. A compressed "billion mode" serves 1B BIGANN vectors at 87 ms p99 in 0.17 GB of RAM. It has a group-commit WAL, roaring-bitmap metadata filtering, an axum HTTP API, parallel segment fan-out, and background compaction, and lost zero writes across 1,000 SIGKILL crash cycles.

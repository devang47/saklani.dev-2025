import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// Entries are ordered by filename (01-…, 02-…). The page intro/about lives in src/content/home.md.
const md = (dir: string) => glob({ pattern: "*.md", base: `./src/content/${dir}` });

export const collections = {
  experience: defineCollection({
    loader: md("experience"),
    schema: z.object({
      title: z.string(),
      role: z.string(),
      period: z.string(),
      link: z.url(),
      tech: z.array(z.string()),
    }),
  }),
  projects: defineCollection({
    loader: md("projects"),
    schema: ({ image }) =>
      z.object({
        title: z.string(),
        link: z.url(),
        tech: z.array(z.string()),
        image: image(),
        imageAlt: z.string(),
        imageLight: image().optional(), // separate artwork for the light theme
        invertInLight: z.boolean().optional(), // black/white logo plates read better inverted on the light theme
      }),
  }),
  writing: defineCollection({
    loader: md("writing"),
    schema: ({ image }) =>
      z.object({
        title: z.string(),
        year: z.string(),
        link: z.url(),
        image: image(),
        imageAlt: z.string(),
      }),
  }),
};

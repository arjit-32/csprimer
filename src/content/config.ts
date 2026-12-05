import { defineCollection, z } from 'astro:content';

// Status enums - separate for courses and articles
const courseStatusEnum = z.enum(['planned', 'in-progress', 're-visiting']).optional();
const articleStatusEnum = z.enum(['planned', 'in-progress', 're-visiting']).optional();

// Blog collection schema
const blogCollection = defineCollection({
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),         
    meta_title: z.string().optional(),         
    description: z.string().optional(),        
    image: z.string().optional(),
    author: z.union([z.string(), z.array(z.string())]).optional(),
    authors: z.array(z.string()).optional(),
    series: z.string().optional(),
    categories: z.array(z.string()).default(["others"]),
    draft: z.boolean().optional(),
    year: z.number().optional(), // Represents Year Updated
    featured: z.boolean().optional(),
    status: articleStatusEnum,
    project: z.boolean().optional(),
    part: z.number().optional(),
    difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Easy', 'Medium', 'Hard']).optional(),
    problem_code: z.union([z.number(), z.string()]).optional(),
    leetcode_url: z.string().optional(),
    github_url: z.string().optional(),
    live_url: z.string().optional(),
  }),
});

// Pages collection schema
const pagesCollection = defineCollection({
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
  }),
});

// Series collection schema
const seriesCollection = defineCollection({
  type: 'data', // JSON/YAML based
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    description: z.string(),
    image: z.string().optional(),
    category: z.string().default('Course'),
    type: z.enum(['course', 'project']).default('course').optional(),
    featured: z.boolean().optional(),
    ongoing: z.union([z.boolean(), z.string()]).optional(),
    status: courseStatusEnum,
    time: z.string().optional(),
    weight: z.number().default(100),
    navbar: z.array(z.object({
      subheading: z.string(),
      link: z.array(z.object({
        type: z.enum(['articles', 'external']),
        url: z.string(),
        title: z.string(),
        status: articleStatusEnum,
        difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
      })),
    })),
    resources: z.array(z.object({
      title: z.string(),
      url: z.string(),
      description: z.string().optional(),
    })).optional(),
  }),
});

// Interview Questions collection schema
const interviewQuestionsCollection = defineCollection({
  type: 'data', // YAML based
  schema: z.object({
    questions: z.array(z.object({
      id: z.union([z.string(), z.number()]),
      question: z.string(),
      answer: z.array(z.string()), // Array of strings (paragraphs/bullets)
      code: z.string().optional(),
      tags: z.array(z.string()).default([]),
      date: z.date().optional(),
      related_images: z.array(z.string()).optional(),
    }))
  }),
});

// Shorts collection schema
const shortsCollection = defineCollection({
  schema: z.object({
    title: z.string(),
    youtubeId: z.string(),
    series: z.string(),
    seriesName: z.string(),
    order: z.number().default(0),
  }),
});



// Authors & Contributors collection schema
const authorsCollection = defineCollection({
  schema: z.object({
    name: z.string(),
    role: z.string().default('Community Contributor'),
    bio: z.string().default(''),
    avatar: z.string().optional(),
    github_username: z.string().optional(),
    social: z.object({
      github: z.string().optional(),
      discord: z.string().optional(),
      twitter: z.string().optional(),
      linkedin: z.string().optional(),
      website: z.string().optional(),
      email: z.string().optional(),
    }).optional(),
  }),
});

// Export collections
export const collections = {
  articles: blogCollection,
  authors: authorsCollection,
  pages: pagesCollection,
  series: seriesCollection,
  'interview-questions': interviewQuestionsCollection,
  shorts: shortsCollection,
};


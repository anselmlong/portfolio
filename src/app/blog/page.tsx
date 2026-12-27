import type { Metadata } from "next";
import { getAllBlogPosts } from "~/lib/blog";
import BlogIndex from "./_components/BlogIndex";

// Served from the CDN and refreshed hourly. Posts are read straight from disk:
// api.blog.list() reads request headers and the view-count store, neither of
// which the index uses.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "blog",
  description:
    "Writing on machine learning, side projects, and software engineering by Anselm Long.",
  openGraph: {
    title: "blog — anselm long",
    description:
      "Writing on machine learning, side projects, and software engineering by Anselm Long.",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Anselm Long" }],
  },
};

/** The post pinned above the list. */
const featuredSlug = "almost-anselm";

export default function BlogPage() {
  const posts = getAllBlogPosts();
  const featured = posts.find((p) => p.slug === featuredSlug) ?? posts[0];

  return <BlogIndex posts={posts} featured={featured ?? null} />;
}

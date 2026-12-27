import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogViewBeacon } from "~/app/blog/_components/BlogViewBeacon";
import { PostReader } from "~/app/blog/_components/PostReader";
import { getAllBlogPosts, getAllBlogSlugs, getBlogPost } from "~/lib/blog";
import { getBlogViewCount } from "~/server/blog-views";
import styles from "../blog.module.css";

// Served from the CDN and refreshed hourly. Reading posts straight from disk
// avoids request headers and auth lookups, while BlogViewBeacon still records
// and updates the live view count on visit.
export const revalidate = 3600;

const VALID_SLUG = /^[a-z0-9-]+$/;

async function loadPost(slug: string) {
  if (!VALID_SLUG.test(slug)) return null;
  return getBlogPost(slug);
}

export async function generateStaticParams() {
  const slugs = getAllBlogSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await loadPost(slug);

  if (!post) return {};

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      publishedTime: post.date,
      authors: post.author ? [post.author] : undefined,
      tags: post.tags,
      images: [
        post.image
          ? { url: post.image, width: 1200, height: 630, alt: post.title }
          : { url: "/og.png", width: 1200, height: 630, alt: "Anselm Long" },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [post.image ?? "/og.png"],
    },
  };
}

/** Section headings, as rendered with ids by renderPostMarkdown. */
function contents(html: string) {
  return [...html.matchAll(/<h([23]) id="([^"]+)">([\s\S]*?)<\/h\1>/g)].map(
    ([, level, id, inner]) => ({
      id: id!,
      level: Number(level),
      text: inner!
        .replace(/<[^>]*>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&quot;/g, '"'),
    }),
  );
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) notFound();

  const viewCount = await getBlogViewCount(post.slug);
  const all = getAllBlogPosts();
  const index = all.findIndex((p) => p.slug === post.slug);
  const next = all[index + 1] ?? all[0];
  const toc = contents(post.content);
  const date = new Date(`${post.date}T00:00:00`).toLocaleDateString("en-SG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <main>
      <PostReader />
      <div className={styles.wrap}>
        <header className={styles.head}>
          <Link className={`${styles.mono} ${styles.backLink}`} href="/blog">
            ← all writing
          </Link>
          <h1>{post.title}</h1>
          {post.excerpt && <p className={styles.dek}>{post.excerpt}</p>}
          <div className={`${styles.metaRow} ${styles.mono}`}>
            <time dateTime={post.date}>{date}</time>
            <span>{post.readingTime}</span>
            <BlogViewBeacon slug={post.slug} initialViewCount={viewCount} />
            {(post.tags ?? []).map((t) => (
              <Link
                key={t}
                className={styles.hash}
                href={`/blog?topic=${encodeURIComponent(t.toLowerCase())}`}
                aria-label={`More posts on ${t}`}
              >
                {t}
              </Link>
            ))}
          </div>
        </header>
        {post.image && (
          <div className={styles.cover}>
            <Image
              src={post.image}
              alt=""
              fill
              priority
              sizes="(min-width: 1280px) 1240px, 100vw"
              style={{ objectFit: "cover" }}
              data-cover
            />
          </div>
        )}

        <div className={styles.layout}>
          {toc.length > 1 ? (
            <nav className={styles.toc} aria-label="On this page" data-toc>
              <span className={styles.mono}>on this page</span>
              {toc.map((h) => (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  className={h.level === 3 ? styles.sub : ""}
                >
                  <i />
                  {h.text}
                </a>
              ))}
            </nav>
          ) : (
            <div />
          )}
          <div>
            {toc.length > 1 && (
              <details className={styles.tocPhone} data-toc-phone>
                <summary>
                  <span className={styles.mono}>on this page</span>
                  <b data-toc-now>{toc[0]!.text}</b>
                </summary>
                <nav
                  className={styles.tocList}
                  aria-label="On this page"
                  data-toc
                >
                  {toc.map((h) => (
                    <a
                      key={h.id}
                      href={`#${h.id}`}
                      className={h.level === 3 ? styles.sub : ""}
                    >
                      <i />
                      {h.text}
                    </a>
                  ))}
                </nav>
              </details>
            )}
            <article
              className={styles.article}
              data-article
              dangerouslySetInnerHTML={{ __html: post.content }}
            />
            {next && next.slug !== post.slug && (
              <Link
                className={styles.next}
                href={`/blog/${next.slug}`}
                data-next
              >
                <div>
                  <span className={styles.mono}>next up</span>
                  <b>{next.title}</b>
                </div>
                <span className={styles.arrow} aria-hidden="true">
                  →
                </span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

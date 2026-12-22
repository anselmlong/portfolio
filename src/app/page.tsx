import { getAllBlogPosts } from "~/lib/blog";
import { getGithubActivity } from "~/server/github";
import { viewfinderFonts } from "./_home/fonts";
import HomeExperience from "./_home/HomeExperience";

// Served from the CDN and refreshed hourly, like the GitHub data. Posts are read straight from disk: api.blog.list()
// reads the request headers and the view-count database, which would make every visit wait for a server render.
export const revalidate = 3600;

export default async function Home() {
  const posts = getAllBlogPosts();
  const github = await getGithubActivity().catch(() => null);

  return (
    <div className={viewfinderFonts}>
      <HomeExperience
        totalPosts={posts.length}
        github={github}
        posts={posts.slice(0, 5).map(({ slug, title, date }) => ({ slug, title, date }))}
      />
    </div>
  );
}

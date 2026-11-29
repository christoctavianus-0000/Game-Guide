import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/AuthForm';
import { SiteHeader } from '@/components/SiteHeader';
import { getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getServerSession();
  const params = await searchParams;
  const nextPath = params.next && params.next.startsWith('/') ? params.next : '/bd2';

  if (session?.user) {
    redirect(nextPath);
  }

  const hasGithub = Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
  const hasGoogle = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

  return (
    <>
      <SiteHeader active="home" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <div className="hero-kicker">Portable Self-Hosted Account</div>
          <h1 className="hero-title">Sign In to Game Guide</h1>
          <p className="hero-lead">
            Sync your Bravely Default II bookmarks and quest completion across devices, publish 4-character party builds, and join discussions.
          </p>
        </section>

        <AuthForm hasGithub={hasGithub} hasGoogle={hasGoogle} nextPath={nextPath} />
      </main>
    </>
  );
}

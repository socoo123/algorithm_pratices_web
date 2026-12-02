import { useLayoutEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, useNavigationType } from 'react-router-dom';
import { countEssaysReady, getEssayIndex, getEssays } from '../lib/essays';
import './library.css';

export function EssaysIndexPage() {
  const index = getEssayIndex();
  const articles = getEssays();
  const { ready, total } = countEssaysReady();
  const navigation = useNavigationType();

  useLayoutEffect(() => {
    if (navigation === 'PUSH') window.scrollTo(0, 0);
  }, [navigation]);

  return (
    <main className="library-page">
      <header className="library-mast">
        <div className="library-shell library-directory-intro">
          <h1>{index.title}</h1>
          <p>{index.subtitle}</p>
        </div>
      </header>
      <section className="library-shell library-articles" aria-labelledby="articles-title">
        <div className="library-section-heading">
          <h2 id="articles-title">文章目录</h2>
          <p>已收录 {ready}/{total} 篇</p>
        </div>
        <ul className="library-list">
          {articles.map((article) => {
            const contents = (
              <>
                <div className="library-row-title">
                  <h3>{article.title}</h3>
                  {article.hint && <p>{article.hint}</p>}
                </div>
                {article.hasContent
                  ? <ChevronRight className="library-chevron" size={20} aria-hidden="true" />
                  : <span className="library-status">待写</span>}
              </>
            );
            return (
              <li key={article.slug}>
                {article.hasContent ? (
                  <Link to={`/essays/${article.slug}`} className="library-item">{contents}</Link>
                ) : <div className="library-item">{contents}</div>}
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
